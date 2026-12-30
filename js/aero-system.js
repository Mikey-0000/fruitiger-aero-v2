/* ========================================
   AERO OS - SYSTEM LAYER (v2.5)
   - File uploads by drag and drop, desktop drop target
   - UAC-style permission prompt
   - Startup programs and boot log
   - Wallpaper per virtual desktop
   - Screenshot tool
   - Theme editor look, performance mode, install flow
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");

    if (!desktop || typeof applications !== "object") return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const FS_KEY = "aeroFileSystemV1";
    const DESK_WALLS_KEY = "aeroDeskWallsV1";

    const readJSON = (key, fallback) => {

        try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
        catch { return fallback; }

    };

    const writeJSON = (key, value) => {

        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }

    };

    const settings = () => readJSON(SETTINGS_KEY, {}) || {};

    const notify = (title, text) => window.aeroNotify?.(title, text);

    const pad = n => String(n).padStart(2, "0");

    /* ====================================
       UAC-STYLE PERMISSION PROMPT
       ==================================== */

    function ask({ title = "User Account Control", program = "AERO OS", text = "Do you want to allow this to make changes to your computer?", yes = "Yes", no = "No" } = {}) {

        return new Promise(resolve => {

            const veil = document.createElement("div");

            veil.className = "uac-veil";

            veil.innerHTML = `
                <div class="uac" role="alertdialog" aria-modal="true" aria-label="${title}">
                    <div class="uac-head"><span class="uac-shield">🛡️</span><strong></strong></div>
                    <div class="uac-body"><h3></h3><p></p></div>
                    <div class="uac-buttons"><button class="uac-yes"></button><button class="uac-no"></button></div>
                </div>`;

            veil.querySelector(".uac-head strong").textContent = title;
            veil.querySelector("h3").textContent = program;
            veil.querySelector("p").textContent = text;
            veil.querySelector(".uac-yes").textContent = yes;
            veil.querySelector(".uac-no").textContent = no;

            document.body.appendChild(veil);

            window.aeroSound?.play?.("notify");

            const done = answer => {

                document.removeEventListener("keydown", key, true);

                veil.classList.add("leaving");

                setTimeout(() => veil.remove(), 200);

                resolve(answer);

            };

            const key = event => {

                if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); done(false); }

                if (event.key === "Enter" && document.activeElement?.classList.contains("uac-yes")) { event.stopPropagation(); }

            };

            document.addEventListener("keydown", key, true);

            veil.querySelector(".uac-yes").addEventListener("click", () => done(true));
            veil.querySelector(".uac-no").addEventListener("click", () => done(false));

            setTimeout(() => veil.querySelector(".uac-no").focus(), 40);

        });

    }

    window.aeroUAC = { ask };

    /* ====================================
       FILE UPLOADS (drag from the real computer)
       ==================================== */

    const MAX_BYTES = 3 * 1024 * 1024;

    const readAs = (file, mode) => new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);

        mode === "text" ? reader.readAsText(file) : reader.readAsDataURL(file);

    });

    function kindOf(file) {

        const name = file.name.toLowerCase();

        if (file.type.startsWith("image/") && /\.(png|jpe?g|gif|webp|bmp|avif)$/.test(name)) return { type: "image", folder: "pictures" };
        if (file.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|oga|flac|webm)$/.test(name)) return file.type.startsWith("video/") ? null : { type: "audio", folder: "music" };
        if (file.type.startsWith("text/") || /\.(txt|md|csv|json|log|js|css|html|xml)$/.test(name)) return { type: "text", folder: "documents" };

        return null;

    }

    async function importFiles(list, target) {

        const incoming = [...list];

        if (!incoming.length) return;

        await window.aeroApps?.ensureFS?.();

        const files = readJSON(FS_KEY, []);

        let added = 0;

        const skipped = [];

        for (const file of incoming.slice(0, 12)) {

            const kind = kindOf(file);

            if (!kind) { skipped.push(`${file.name} (unsupported)`); continue; }

            if (file.size > (kind.type === "text" ? 400 * 1024 : MAX_BYTES)) { skipped.push(`${file.name} (too large)`); continue; }

            let parent = kind.folder;

            // Dropping into a specific Explorer folder keeps it there

            if (target && target !== "desktop" && files.some(entry => entry.id === target && (entry.type === "folder"))) parent = target;

            let name = file.name;

            let n = 2;

            while (files.some(entry => entry.parent === parent && entry.name.toLowerCase() === name.toLowerCase())) {

                const dot = file.name.lastIndexOf(".");

                name = dot > 0 ? `${file.name.slice(0, dot)} (${n++})${file.name.slice(dot)}` : `${file.name} (${n++})`;

            }

            try {

                const content = await readAs(file, kind.type === "text" ? "text" : "url");

                files.push({ id: "up" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, type: kind.type, parent, content });

                added++;

            } catch { skipped.push(`${file.name} (could not read)`); }

        }

        if (added && !writeJSON(FS_KEY, files)) {

            notify("Upload", "Not enough browser storage to keep those files.");

            return;

        }

        if (added) {

            window.aeroApps?.refreshExplorer();

            window.aeroDesk?.sync();

            window.aeroSound?.play?.("tink");

            notify("Files added", `${added} file${added > 1 ? "s" : ""} added${incoming.length === 1 && added ? ` to ${incoming[0].type?.startsWith("image/") ? "Pictures" : "your folders"}` : ""}.${skipped.length ? ` Skipped: ${skipped.join(", ")}.` : ""}`);

        } else if (skipped.length) {

            notify("Upload", `Nothing added: ${skipped.join(", ")}.`);

        }

    }

    window.aeroSystem2 = { importFiles };

    /* ---------- The desktop is a drop target ---------- */

    const drop = document.createElement("div");

    drop.id = "drop-hint";

    drop.hidden = true;

    drop.innerHTML = "<div><span>⬇</span><b>Drop to add to your files</b><small>Pictures, music and text files</small></div>";

    desktop.appendChild(drop);

    let dragDepth = 0;

    const hasFiles = event => [...(event.dataTransfer?.types || [])].includes("Files");

    const hasAero = event => [...(event.dataTransfer?.types || [])].includes("application/x-aero-file");

    document.addEventListener("dragenter", event => { if (hasFiles(event) && !desktop.inert) { dragDepth++; drop.hidden = false; } });
    document.addEventListener("dragleave", event => { if (hasFiles(event)) { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) drop.hidden = true; } });

    document.addEventListener("dragover", event => {

        if (hasFiles(event) || hasAero(event)) event.preventDefault();

    });

    document.addEventListener("drop", event => {

        dragDepth = 0;

        drop.hidden = true;

        if (desktop.inert) return;

        // Explorer items dropped on the bare desktop move to the Desktop folder

        if (hasAero(event)) {

            event.preventDefault();

            if (event.target.closest?.(".app-window")) return;

            const id = event.dataTransfer.getData("application/x-aero-file");

            const files = readJSON(FS_KEY, []);

            const file = files.find(entry => entry.id === id);

            if (!file || file.parent === "desktop") return;

            if (files.some(entry => entry.parent === "desktop" && entry.name.toLowerCase() === file.name.toLowerCase())) { notify("Move", `"${file.name}" already exists on the desktop.`); return; }

            file.parent = "desktop";

            writeJSON(FS_KEY, files);

            window.aeroApps?.refreshExplorer();

            window.aeroDesk?.sync();

            return;

        }

        if (hasFiles(event)) {

            event.preventDefault();

            // Over the Explorer? Its own handler deals with it

            if (event.target.closest?.("#explorer-window")) return;

            importFiles(event.dataTransfer.files, "desktop");

        }

    });

    /* ====================================
       STARTUP PROGRAMS + BOOT LOG
       ==================================== */

    const bootScreen = document.getElementById("boot-screen");

    const BOOT_LINES = [
        "AERO BIOS v2.5  (C) AERO Systems",
        "CPU: Frutiger Core @ 3.40 GHz ........ OK",
        "Memory test: 16384 MB ................ OK",
        "Detecting drives: Local Disk (C:) .... OK",
        "Glass compositor ..................... loaded",
        "Bubble physics ....................... loaded",
        "Sound engine ......................... loaded",
        "Mounting virtual file system ......... done",
        "Starting services: Aero Net, Media, Mail",
        "Starting shell ....................... done"
    ];

    let bootBox = null;

    function showBootLog() {

        if (!settings().bootLog || !bootScreen) return;

        bootBox ||= (() => {

            const pre = document.createElement("pre");

            pre.id = "boot-log";

            pre.setAttribute("aria-hidden", "true");

            bootScreen.appendChild(pre);

            return pre;

        })();

        bootBox.textContent = "";

        BOOT_LINES.forEach((line, i) => setTimeout(() => { if (bootScreen.offsetParent !== null || !bootScreen.hidden) bootBox.textContent += `${line}\n`; }, 120 + i * 240));

    }

    if (bootScreen) {

        let wasVisible = !bootScreen.hidden && getComputedStyle(bootScreen).display !== "none";

        new MutationObserver(() => {

            const visible = !bootScreen.hidden && getComputedStyle(bootScreen).display !== "none" && !bootScreen.classList.contains("screen-exit");

            if (visible && !wasVisible) showBootLog();

            wasVisible = visible;

        }).observe(bootScreen, { attributes: true, attributeFilter: ["hidden", "class", "style"] });

        if (wasVisible) showBootLog();

    }

    let startupDone = false;

    function runStartup() {

        if (startupDone) return;

        startupDone = true;

        const list = settings().startupApps;

        if (!Array.isArray(list)) return;

        list.filter(id => applications[id] && !applications[id].isOpen).forEach((id, i) => setTimeout(() => (window.aeroApps?.open(id) || openApplication(id)), 700 + i * 450));

    }

    // The desktop becomes interactive when the lock (inert) comes off after login

    new MutationObserver(() => { if (!desktop.inert && !startupDone) setTimeout(runStartup, 300); }).observe(desktop, { attributes: true, attributeFilter: ["inert"] });

    /* ====================================
       WALLPAPER PER VIRTUAL DESKTOP
       ==================================== */

    const WALLS = [
        "assets/wallpapers/default.webp", "assets/wallpapers/american-aqua.webp", "assets/wallpapers/green-grass.webp",
        "assets/wallpapers/fish-family.webp", "assets/wallpapers/sunset-meadow.webp", "assets/wallpapers/night-bay.webp",
        "assets/wallpapers/sakura-sky.webp", "assets/wallpapers/winter-glass.webp", "assets/wallpapers/deep-aqua.webp",
        "assets/wallpapers/cyberpunk.webp", "assets/wallpapers/vaporwave.webp"
    ];

    function deskWalls() { return readJSON(DESK_WALLS_KEY, {}) || {}; }

    function applyDeskWallpaper(index) {

        const path = index === 0 ? settings().wallpaper : deskWalls()[index];

        if (path) window.aeroAtmosphere?.crossFadeTo(path);
        else if (index === 0 && !path) window.aeroAtmosphere?.crossFadeTo(WALLS[0]);

    }

    window.addEventListener("aero:desktop-switch", event => applyDeskWallpaper(event.detail));

    function nextDeskWallpaper() {

        const index = window.aeroDesktops?.current() ?? 0;

        if (index === 0) { document.querySelector('#desktop-menu [data-act="wallpaper"]')?.click(); return; }

        const walls = deskWalls();

        const at = WALLS.indexOf(walls[index] ?? settings().wallpaper);

        walls[index] = WALLS[(at + 1) % WALLS.length];

        writeJSON(DESK_WALLS_KEY, walls);

        window.aeroAtmosphere?.crossFadeTo(walls[index]);

        notify("Desktop " + (index + 1), "Wallpaper changed for this desktop only.");

    }

    /* ====================================
       SCREENSHOT TOOL
       ==================================== */

    function flash() {

        const el = document.createElement("div");

        el.className = "snip-flash";

        document.body.appendChild(el);

        el.addEventListener("animationend", () => el.remove(), { once: true });

        window.aeroSound?.play?.("shutter");

    }

    function loadImage(src) {

        return new Promise(resolve => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = src; });

    }

    function roundRect(g, x, y, w, h, r) {

        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath();

    }

    async function composeDesktop() {

        const width = Math.min(1280, innerWidth);

        const k = width / innerWidth;

        const canvas = document.createElement("canvas");

        canvas.width = width;
        canvas.height = Math.round(innerHeight * k);

        const g = canvas.getContext("2d");

        g.scale(k, k);

        const layer = document.getElementById("wallpaper-layer");

        const url = (layer?.style.backgroundImage || `url("${WALLS[0]}")`).match(/url\(["']?(.*?)["']?\)/)?.[1];

        const wall = url ? await loadImage(url) : null;

        if (wall) {

            const scale = Math.max(innerWidth / wall.width, innerHeight / wall.height);

            g.drawImage(wall, (innerWidth - wall.width * scale) / 2, (innerHeight - wall.height * scale) / 2, wall.width * scale, wall.height * scale);

        } else {

            g.fillStyle = "#4aa8e0";
            g.fillRect(0, 0, innerWidth, innerHeight);

        }

        // Desktop icons

        for (const img of document.querySelectorAll("#desktop-icons .desktop-icon img")) {

            const r = img.getBoundingClientRect();

            if (r.width) { try { g.drawImage(img, r.left, r.top, r.width, r.height); } catch { /* skip */ } }

            const label = img.parentElement.querySelector("span:last-child, .di-label");

            if (label) {

                g.font = "12px Segoe UI, sans-serif";
                g.textAlign = "center";
                g.fillStyle = "#fff";
                g.shadowColor = "rgba(0,0,0,0.8)";
                g.shadowBlur = 4;
                g.fillText(label.textContent.trim(), r.left + r.width / 2, r.bottom + 16);
                g.shadowBlur = 0;

            }

        }

        // Open windows as glass panes with their title and a snapshot of any app emoji

        const wins = Object.values(applications).filter(app => app.isOpen && app.window.style.display === "flex" && !app.window.classList.contains("vd-hidden"))
            .sort((a, b) => (Number(a.window.style.zIndex) || 0) - (Number(b.window.style.zIndex) || 0));

        for (const app of wins) {

            const r = app.window.getBoundingClientRect();

            g.save();

            g.shadowColor = "rgba(0, 40, 90, 0.45)";
            g.shadowBlur = 24;
            g.shadowOffsetY = 8;

            roundRect(g, r.left, r.top, r.width, r.height, 10);

            const fill = g.createLinearGradient(0, r.top, 0, r.bottom);

            fill.addColorStop(0, "rgba(190, 228, 250, 0.9)");
            fill.addColorStop(1, "rgba(120, 190, 232, 0.9)");

            g.fillStyle = fill;
            g.fill();

            g.restore();

            g.fillStyle = "#12304a";
            g.font = "13px Segoe UI, sans-serif";
            g.textAlign = "left";
            g.fillText(app.window.querySelector(".window-titlebar > span")?.textContent.trim() || app.id, r.left + 14, r.top + 22);

            roundRect(g, r.left + 8, r.top + 32, r.width - 16, r.height - 40, 6);

            g.fillStyle = "rgba(246, 252, 255, 0.95)";
            g.fill();

            g.font = `${Math.min(64, r.height / 4)}px sans-serif`;
            g.textAlign = "center";
            g.fillStyle = "#000";
            g.fillText(app.task?.querySelector("span, img") instanceof HTMLElement ? (app.task.querySelector("span")?.textContent.trim().slice(0, 2) || "▫") : "▫", r.left + r.width / 2, r.top + r.height / 2 + 14);

        }

        // Taskbar

        const bar = document.getElementById("taskbar")?.getBoundingClientRect();

        if (bar) {

            const fill = g.createLinearGradient(0, bar.top, 0, bar.bottom);

            fill.addColorStop(0, "rgba(200, 232, 250, 0.9)");
            fill.addColorStop(1, "rgba(70, 140, 190, 0.95)");

            g.fillStyle = fill;
            g.fillRect(0, bar.top, innerWidth, bar.height);

            g.beginPath();
            g.arc(40, bar.top + bar.height / 2, 22, 0, Math.PI * 2);
            g.fillStyle = "#3fa84a";
            g.fill();

            g.fillStyle = "#fff";
            g.font = "bold 22px Segoe UI, sans-serif";
            g.textAlign = "center";
            g.fillText("A", 40, bar.top + bar.height / 2 + 8);

            g.font = "13px Segoe UI, sans-serif";
            g.fillStyle = "#12304a";
            g.fillText(document.getElementById("clock")?.textContent || "", innerWidth - 90, bar.top + bar.height / 2 + 4);

        }

        return canvas.toDataURL("image/webp", 0.82);

    }

    async function realCapture() {

        let stream = null;

        try {

            stream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: "browser" }, preferCurrentTab: true, selfBrowserSurface: "include", audio: false });

            const video = document.createElement("video");

            video.srcObject = stream;
            video.muted = true;

            await video.play();

            await new Promise(resolve => setTimeout(resolve, 350));

            const width = Math.min(1280, video.videoWidth);

            const canvas = document.createElement("canvas");

            canvas.width = width;
            canvas.height = Math.round(video.videoHeight * width / video.videoWidth);

            canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

            return canvas.toDataURL("image/webp", 0.82);

        } catch { return null; }
        finally { stream?.getTracks().forEach(track => track.stop()); }

    }

    let snipBusy = false;

    async function snip() {

        if (snipBusy || desktop.inert) return;

        snipBusy = true;

        try {

            let data = null;

            if (settings().snipReal && navigator.mediaDevices?.getDisplayMedia) data = await realCapture();

            flash();

            data ||= await composeDesktop();

            await window.aeroApps?.ensureFS?.();

            const files = readJSON(FS_KEY, []);

            const d = new Date();

            let name = `Screenshot ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}.${pad(d.getMinutes())}.${pad(d.getSeconds())}.webp`;

            if (files.some(file => file.parent === "pictures" && file.name === name)) name = name.replace(".webp", ` (${Date.now() % 1000}).webp`);

            const id = "shot" + Date.now().toString(36);

            files.push({ id, name, type: "image", parent: "pictures", content: data });

            if (!writeJSON(FS_KEY, files)) { notify("Screenshot", "Not enough browser storage to save it."); return; }

            window.aeroApps?.refreshExplorer();

            notify("Screenshot saved", `${name} is in Pictures.`);

            window.aeroSnip.last = id;

        } finally { snipBusy = false; }

    }

    window.aeroSnip = { take: snip, last: null };

    document.addEventListener("keydown", event => {

        if (event.ctrlKey && event.altKey && event.key.toLowerCase() === "s") { event.preventDefault(); snip(); }

    });

    // Tray button

    const tray = document.getElementById("system-tray");

    if (tray) {

        const shot = document.createElement("button");

        shot.id = "snip-button";

        shot.title = "Take a screenshot (Ctrl+Alt+S)";

        shot.setAttribute("aria-label", "Take a screenshot");

        shot.textContent = "📸";

        shot.addEventListener("click", snip);

        tray.parentElement.insertBefore(shot, document.getElementById("bell-button") || tray);

    }

    // Desktop menu entries

    const desktopMenu = document.getElementById("desktop-menu");

    if (desktopMenu) {

        const extra = document.createElement("div");

        extra.innerHTML = `
            <button role="menuitem" data-act4="deskwall">🖼 Wallpaper for this desktop</button>
            <button role="menuitem" data-act4="snip">📸 Take a screenshot</button>`;

        desktopMenu.prepend(...extra.children);

        desktopMenu.addEventListener("click", event => {

            const act = event.target.closest("[data-act4]")?.dataset.act4;

            if (act === "deskwall") nextDeskWallpaper();

            if (act === "snip") setTimeout(snip, 250);

        });

    }

    /* ====================================
       LOOK: window corner radius + saved themes
       ==================================== */

    function applyLook() {

        const r = Number(settings().windowRadius);

        if (Number.isFinite(r)) root.style.setProperty("--win-radius", `${Math.max(0, Math.min(28, r))}px`);

    }

    applyLook();

    window.addEventListener("storage", event => { if (event.key === SETTINGS_KEY) { applyLook(); applyPerf(); } });

    /* ====================================
       PERFORMANCE MODE
       ==================================== */

    let autoPerf = false;

    function applyPerf() {

        const mode = settings().perfMode || "auto";

        const on = mode === "on" || (mode === "auto" && autoPerf);

        root.dataset.perf = on ? "on" : "off";

        if (on) window.aeroFX?.setQuality?.("low");

    }

    function measureFrames() {

        if ((settings().perfMode || "auto") !== "auto") return;

        let frames = 0;

        let start = 0;

        const tick = now => {

            if (document.hidden) { start = 0; frames = 0; requestAnimationFrame(tick); return; }

            if (!start) start = now;

            frames++;

            if (now - start < 3500) { requestAnimationFrame(tick); return; }

            const fps = frames / ((now - start) / 1000);

            if (fps < 20 && !autoPerf) {

                autoPerf = true;

                applyPerf();

                notify("Performance mode", "This device looked slow, so AERO trimmed blur and effects. Change it in Settings.");

            }

        };

        requestAnimationFrame(tick);

    }

    applyPerf();

    new MutationObserver(() => { if (!desktop.inert && !measureFrames.ran) { measureFrames.ran = true; setTimeout(measureFrames, 3000); } }).observe(desktop, { attributes: true, attributeFilter: ["inert"] });

    /* ====================================
       INSTALL AERO OS
       ==================================== */

    let installEvent = null;

    window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); installEvent = event; window.aeroInstallEvent = event; });

    const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    const standalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;

    const PRECACHE = [
        "index.html", "style.css", "script.js", "manifest.webmanifest",
        "css/desktop.css", "css/windows.css", "css/startup.css", "css/gadgets.css", "css/flip3d.css", "css/v2.css", "css/glam.css", "css/os.css", "css/os2.css", "css/glass2.css", "css/glass-app.css", "css/mind.css", "css/space.css", "apps/aeroweb/index.html", "apps/wxstudio/index.html", "apps/photobooth/index.html", "apps/paintplus/index.html", "apps/calcplus/index.html", "apps/flashcards/index.html", "apps/sysmon/index.html", "apps/aquagames/index.html", "apps/boardgames/index.html", "apps/garden/index.html", "apps/wallmaker/index.html", "apps/backup/index.html", "apps/trophies/index.html", "apps/chimelab/index.html", "css/v3.css", "css/gov.css", "css/mobile.css", "css/pod.css", "css/lumen.css", "css/welcome.css", "css/intro.css", "css/fxlab.css", "css/banner.css", "css/app-light.css", "css/app-mobile.css", "js/aero-mobile.js", "js/aero-pod.js", "js/pod-shell.js", "js/pod-store.js", "pod.webmanifest", "js/aero-lumen.js", "js/aero-welcome.js", "js/aero-intro.js", "js/aero-motion.js", "js/aero-fxlab.js", "js/aero-banner.js", "js/aero-v3.js", "js/aero-governor.js", "js/aero-open.js", "js/aero-glass.js", "js/aero-mind.js", "js/aero-space.js", "css/controls.css",
        "js/aero-sound.js", "js/windowManager.js", "js/main.js", "js/settingsManager.js", "js/startup.js", "js/gadgets-fx.js", "js/gadgets.js", "js/flip3d.js", "js/aero-fx.js",
        "js/aero-shell.js", "js/aero-atmosphere.js", "js/aero-screensaver.js", "js/aero-glam.js", "js/aero-os.js", "js/aero-weather.js", "js/aero-fun.js",
        "js/aero-apps.js", "js/aero-desktop.js", "js/aero-tray.js", "js/aero-live.js", "js/aero-system.js", "js/i18n.js", "js/app-base.js", "js/profile.js", "js/aero-extras.js", "js/aero-palette.js", "js/aero-gamepad.js", "js/aero-world.js", "js/aero-shell2.js", "js/aero-wow.js", "apps/terrarium/index.html", "apps/pixel/index.html", "apps/draw/index.html", "apps/codelab/index.html", "apps/mindmap/index.html", "apps/maps/index.html", "apps/focus/index.html", "apps/vault/index.html", "apps/studio/index.html", "apps/beats/index.html", "apps/notesplus/index.html", "apps/planner/index.html", "apps/peers/index.html", "apps/ide/index.html", "apps/playground/index.html", "apps/arcade2/index.html", "apps/widgets/index.html", "apps/themes/index.html",
        "apps/explorer/index.html", "apps/explorer/script.js", "apps/explorer/extras.js", "apps/explorer/style.css",
        "apps/media-player/index.html", "apps/media-player/script.js", "apps/media-player/style.css", "apps/media-player/viz.js",
        "apps/notepad/index.html", "apps/notepad/script.js", "apps/notepad/style.css",
        "apps/settings/index.html", "apps/settings/script.js", "apps/settings/style.css",
        "apps/terminal/index.html", "apps/taskmgr/index.html", "apps/photos/index.html", "apps/paint/index.html", "apps/games/index.html", "apps/clock/index.html",
        "apps/mail/index.html", "apps/calc/index.html", "apps/todo/index.html", "apps/recorder/index.html", "apps/chat/index.html",
        "apps/tube/index.html", "apps/radio/index.html", "apps/calendar/index.html", "apps/contacts/index.html", "apps/notes/index.html", "apps/viewer/index.html", "apps/weather/index.html", "apps/synth/index.html", "apps/blocks/index.html", "apps/photolab/index.html", "js/aero-physics.js", "js/aero-alive.js",
        ...WALLS
    ];

    async function installFlow() {

        const veil = document.createElement("div");

        veil.className = "aero-dialog-veil";

        veil.innerHTML = `<div class="aero-dialog install-box"><h3>Install AERO OS</h3><p class="ad-hint">Saving the desktop to this device so it works offline.</p><div class="inst-bar"><i></i></div><div class="inst-msg">Preparing...</div><div class="ad-buttons"><button class="ad-ok" disabled>Done</button></div></div>`;

        document.body.appendChild(veil);

        const bar = veil.querySelector(".inst-bar i");
        const msg = veil.querySelector(".inst-msg");
        const ok = veil.querySelector(".ad-ok");

        const close = () => { veil.style.transition = "opacity .25s"; veil.style.opacity = "0"; setTimeout(() => veil.remove(), 260); document.removeEventListener("keydown", esc, true); window.removeEventListener("appinstalled", close); };
        const esc = e => { if (e.key === "Escape" || e.key === "Enter") close(); };
        ok.addEventListener("click", close);
        document.addEventListener("keydown", esc, true); window.addEventListener("appinstalled", close);
        veil.addEventListener("pointerdown", e => { if (e.target === veil && !ok.disabled) close(); });

        let cache = null;

        try { cache = "caches" in window ? await caches.open("aero-v4.7.1") : null; } catch { cache = null; }

        let done = 0;

        let failed = 0;

        for (const path of PRECACHE) {

            try {

                if (cache) { const response = await fetch(path, { cache: "no-cache" }); if (response.ok) await cache.put(path, response); else failed++; }
                else { await fetch(path); }

            } catch { failed++; }

            done++;

            bar.style.width = `${Math.round(done / PRECACHE.length * 100)}%`;

            msg.textContent = `${done} of ${PRECACHE.length} files`;

        }

        window.aeroSound?.play?.("chime");

        const hint = isIOS() ? " On iPhone/iPad: tap Share, then Add to Home Screen." : " To add it to your device, use your browser's menu: Install app (Chrome/Edge) or Add to Home Screen.";
        let extra = "";

        if (installEvent && !standalone()) {

            /* Chrome only accepts prompt() straight from a click, so the install gets its own button. */
            const go = document.createElement("button"); go.className = "ad-ok"; go.textContent = "Install app";
            go.addEventListener("click", async () => {
                const ev = installEvent || window.aeroInstallEvent; if (!ev) { msg.textContent = "The browser has no install prompt right now." + hint; go.remove(); return; }
                try { ev.prompt(); const r = await ev.userChoice; msg.textContent = r && r.outcome === "accepted" ? "Installing AERO OS..." : "Install cancelled. You can try again from the Start menu."; } catch { msg.textContent = "The browser would not show its install prompt." + hint; }
                installEvent = null; window.aeroInstallEvent = null; go.remove(); setTimeout(close, 1400);
            });
            veil.querySelector(".ad-buttons").prepend(go);
            extra = " Press Install app to add it to your device.";

        } else if (!standalone()) {

            extra = hint;

        }

        msg.textContent = cache ? (failed ? `Saved with ${failed} missing file${failed > 1 ? "s" : ""}.` : "Everything is saved for offline use.") + extra : "Offline saving needs https. The app still works online." + extra;

        ok.disabled = false;

        ok.focus();

        if (!installEvent || standalone()) setTimeout(close, standalone() ? 1500 : 4500);

    }

    const rightColumn = document.querySelector("#start-menu .sm-right");

    if (rightColumn && !standalone()) {

        const link = document.createElement("button");

        link.className = "sm-link";

        link.id = "install-os";

        link.textContent = "⬇ Install AERO OS";

        link.addEventListener("click", () => { document.getElementById("start-menu").style.display = "none"; setTimeout(installFlow, 120); });

        rightColumn.insertBefore(link, rightColumn.querySelector(".start-power-controls"));

    }

    window.addEventListener("appinstalled", () => { document.getElementById("install-os")?.remove(); notify("Installed", "AERO OS is now an app on this device."); });

    window.aeroInstall = { start: installFlow };

})();
