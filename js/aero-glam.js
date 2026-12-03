/* ========================================
   AERO OS - GLAM LAYER (v2.2)
   - Wallpaper stage with slow drift
   - Running-app glow, launch bursts, 3D tilt
   - Click flash, rain on glass
   - Caustics + live clouds (one shared low-fps loop)
   - Start menu search, desktop right-click menu
   - Animated aurora behind boot / login screens
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function settings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    /* ====================================
       WALLPAPER STAGE
       The desktop's own background is hidden by CSS and
       mirrored onto a layer that can drift and cross-fade
       on the compositor.
       ==================================== */

    const stage = document.createElement("div");

    stage.id = "wallpaper-stage";

    stage.setAttribute("aria-hidden", "true");

    const layer = document.createElement("div");

    layer.id = "wallpaper-layer";

    stage.appendChild(layer);

    const fade = document.getElementById("wallpaper-fade");

    if (fade) stage.appendChild(fade);

    desktop.prepend(stage);

    function mirrorWallpaper() {

        const image = desktop.style.backgroundImage || 'url("assets/wallpapers/default.webp")';

        if (layer.style.backgroundImage !== image) layer.style.backgroundImage = image;

        layer.style.backgroundSize = desktop.style.backgroundSize || "cover";

        layer.style.backgroundPosition = desktop.style.backgroundPosition || "center";

    }

    new MutationObserver(mirrorWallpaper).observe(desktop, {
        attributes: true,
        attributeFilter: ["style"]
    });

    mirrorWallpaper();

    /* ====================================
       AURORA BEHIND SYSTEM SCREENS
       ==================================== */

    ["boot-screen", "login-screen", "shutdown-screen", "welcome-screen"].forEach(id => {

        const screen = document.getElementById(id);

        if (!screen) return;

        const aurora = document.createElement("div");

        aurora.className = "aurora";

        aurora.setAttribute("aria-hidden", "true");

        aurora.innerHTML = "<i></i><i></i><i></i><i></i>";

        screen.prepend(aurora);

    });

    /* ====================================
       RUNNING-APP GLOW
       ==================================== */

    function syncRunning() {

        if (typeof applications !== "object") return;

        document.querySelectorAll(".pinned-app[data-app]").forEach(button => {

            const app = applications[button.dataset.app];

            button.classList.toggle("is-open", !!(app && app.isOpen));

        });

    }

    ["aero:window-open", "aero:window-close", "aero:window-minimise"].forEach(type => {

        window.addEventListener(type, () => {

            setTimeout(syncRunning, 30);

            setTimeout(syncRunning, 420);

        });

    });

    syncRunning();

    /* ====================================
       LAUNCH BOUNCE + BUBBLE BURST
       ==================================== */

    function launchEffect(element) {

        if (!element) return;

        const rect = element.getBoundingClientRect();

        const target = element.querySelector("img") || element;

        target.classList.remove("launching");

        void target.offsetWidth;

        target.classList.add("launching");

        setTimeout(() => target.classList.remove("launching"), 800);

        window.aeroFX?.burst?.(rect.left + rect.width / 2, rect.top + rect.height / 2);

    }

    document.addEventListener("dblclick", event => {

        launchEffect(event.target.closest?.(".desktop-icon"));

    });

    document.addEventListener("click", event => {

        const button = event.target.closest?.(".pinned-app, #start-menu .sm-left > button[id$='-launch'], .sm-link");

        if (button) launchEffect(button);

    });

    /* ====================================
       3D TILT + MOVING GLOSS
       ==================================== */

    let tiltTarget = null;

    function resetTilt(element) {

        if (!element) return;

        element.style.removeProperty("--rx");
        element.style.removeProperty("--ry");

        element.classList.remove("is-tilting");

    }

    document.addEventListener("pointermove", event => {

        if (reduced.matches || event.pointerType === "touch") return;

        const element = event.target.closest?.(".aero-gadget, .desktop-icon");

        if (element !== tiltTarget) {

            resetTilt(tiltTarget);

            tiltTarget = element || null;

        }

        if (!element) return;

        // Skip tilt while a gadget is being dragged

        if (event.buttons) return;

        let gloss = element.querySelector(":scope > .tilt-gloss");

        if (!gloss) {

            gloss = document.createElement("i");

            gloss.className = "tilt-gloss";

            gloss.setAttribute("aria-hidden", "true");

            element.appendChild(gloss);

        }

        const rect = element.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const max = element.classList.contains("desktop-icon") ? 12 : 7;

        element.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`);
        element.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
        element.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        element.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);

        element.classList.add("is-tilting");

    }, { passive: true });

    document.addEventListener("pointerleave", () => resetTilt(tiltTarget));

    /* ====================================
       CLICK FLASH
       ==================================== */

    document.addEventListener("pointerdown", event => {

        if (reduced.matches || root.dataset.cursor === "off") return;

        const ring = document.createElement("span");

        ring.className = "click-flash";

        ring.style.left = `${event.clientX}px`;
        ring.style.top = `${event.clientY}px`;

        document.body.appendChild(ring);

        ring.addEventListener("animationend", () => ring.remove(), { once: true });

        setTimeout(() => ring.remove(), 700);

    }, true);

    /* ====================================
       RAIN ON THE GLASS
       ==================================== */

    let rainBuilt = false;

    function buildRain() {

        if (rainBuilt) return;

        rainBuilt = true;

        const hosts = [...document.querySelectorAll(".app-window"), document.getElementById("taskbar")];

        hosts.forEach(host => {

            if (!host) return;

            const glass = document.createElement("div");

            glass.className = "rain-glass";

            glass.setAttribute("aria-hidden", "true");

            const count = host.id === "taskbar" ? 26 : 16;

            for (let i = 0; i < count; i++) {

                const drop = document.createElement("i");

                const size = 3 + Math.random() * 5;

                drop.style.cssText =
                    `left:${(Math.random() * 100).toFixed(1)}%;` +
                    `--s:${size.toFixed(1)}px;` +
                    `--d:${(3 + Math.random() * 5).toFixed(1)}s;` +
                    `--delay:${(-Math.random() * 8).toFixed(1)}s;` +
                    `--len:${Math.round(20 + Math.random() * 40)}px;`;

                glass.appendChild(drop);

            }

            host.appendChild(glass);

        });

    }

    /* ====================================
       CAUSTICS + LIVE CLOUDS (shared loop, ~24 fps)
       ==================================== */

    const causticsCanvas = document.createElement("canvas");

    causticsCanvas.id = "caustics";

    causticsCanvas.width = 176;
    causticsCanvas.height = 56;

    causticsCanvas.setAttribute("aria-hidden", "true");

    desktop.appendChild(causticsCanvas);

    const cctx = causticsCanvas.getContext("2d");

    const causticsImage = cctx.createImageData(causticsCanvas.width, causticsCanvas.height);

    const cloudCanvas = document.createElement("canvas");

    cloudCanvas.id = "live-clouds";

    cloudCanvas.setAttribute("aria-hidden", "true");

    desktop.appendChild(cloudCanvas);

    const lctx = cloudCanvas.getContext("2d");

    let cloudW = 0;
    let cloudH = 0;

    function sizeClouds() {

        cloudW = cloudCanvas.width = Math.round(desktop.clientWidth / 2);
        cloudH = cloudCanvas.height = Math.round(desktop.clientHeight * 0.42 / 2);

    }

    new ResizeObserver(sizeClouds).observe(desktop);

    // One soft cloud sprite

    function makeCloud() {

        const c = document.createElement("canvas");

        c.width = 260;
        c.height = 110;

        const g = c.getContext("2d");

        const puffs = [[60, 62, 44], [110, 46, 52], [160, 58, 46], [205, 66, 36], [92, 72, 40], [140, 74, 44]];

        puffs.forEach(([x, y, r]) => {

            const grad = g.createRadialGradient(x, y, 0, x, y, r);

            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.55, "rgba(255,255,255,0.55)");
            grad.addColorStop(1, "rgba(255,255,255,0)");

            g.fillStyle = grad;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();

        });

        return c;

    }

    const cloudSprite = makeCloud();

    const clouds = Array.from({ length: 5 }, (_, i) => ({
        x: i * 200 + Math.random() * 80,
        y: 10 + Math.random() * 120,
        s: 0.7 + Math.random() * 0.9,
        v: 4 + Math.random() * 7,
        a: 0.35 + Math.random() * 0.3
    }));

    let causticsOn = true;
    let cloudsOn = false;
    let glamFrame = 0;
    let glamLast = 0;

    function drawCaustics(t) {

        const w = causticsCanvas.width;
        const h = causticsCanvas.height;

        const data = causticsImage.data;

        let i = 0;

        for (let y = 0; y < h; y++) {

            const fadeY = Math.min(1, (y / h) * 1.4);

            for (let x = 0; x < w; x++) {

                const u = x * 0.11;
                const v = y * 0.2;

                const sum =
                    Math.sin(u + t * 1.1) +
                    Math.sin(v * 1.6 - t * 1.3) +
                    Math.sin((u + v) * 0.75 + t * 0.8) +
                    Math.sin(Math.hypot(u - 9, v - 3) * 0.9 - t * 1.5);

                const line = Math.max(0, 1 - Math.abs(sum) * 0.55);

                const intensity = line * line * line;

                data[i++] = 205;
                data[i++] = 248;
                data[i++] = 255;
                data[i++] = Math.round(intensity * 220 * fadeY);

            }

        }

        cctx.putImageData(causticsImage, 0, 0);

    }

    function drawClouds(dt) {

        lctx.clearRect(0, 0, cloudW, cloudH);

        for (const c of clouds) {

            c.x += c.v * dt * 0.5;

            if (c.x > cloudW + 60) c.x = -260 * c.s;

            lctx.globalAlpha = c.a;

            lctx.drawImage(cloudSprite, c.x, c.y * 0.5, 260 * c.s * 0.5, 110 * c.s * 0.5);

        }

        lctx.globalAlpha = 1;

    }

    function glamLoop(now) {

        glamFrame = 0;

        if (document.hidden) return;

        const covered = desktop.inert || desktop.classList.contains("flip3d-active");

        const low = root.dataset.quality === "low";

        if (!covered && now - glamLast > 41) {

            const dt = glamLast ? Math.min(0.2, (now - glamLast) / 1000) : 0.04;

            glamLast = now;

            if (causticsOn && !low) drawCaustics(now / 1000);

            if (cloudsOn) drawClouds(dt);

        }

        if (causticsOn || cloudsOn) glamFrame = requestAnimationFrame(glamLoop);

    }

    function startGlam() {

        if (!glamFrame && (causticsOn || cloudsOn) && !reduced.matches) {

            glamFrame = requestAnimationFrame(glamLoop);

        }

    }

    document.addEventListener("visibilitychange", () => { if (!document.hidden) startGlam(); });

    /* ====================================
       DESKTOP RIGHT-CLICK MENU
       ==================================== */

    const menu = document.createElement("div");

    menu.id = "desktop-menu";

    menu.hidden = true;

    menu.setAttribute("role", "menu");

    menu.innerHTML = `
        <button role="menuitem" data-act="personalise">🎨 Personalise</button>
        <button role="menuitem" data-act="effects">✨ Themes &amp; Effects</button>
        <button role="menuitem" data-act="gadgets">🧩 Gadgets…</button>
        <hr>
        <button role="menuitem" data-act="wallpaper">🖼️ Next wallpaper</button>
        <button role="menuitem" data-act="screensaver">🐠 Start screensaver</button>
        <hr>
        <button role="menuitem" data-act="refresh">↻ Refresh</button>
    `;

    desktop.appendChild(menu);

    function openSettingsPage(page) {

        if (typeof openApplication !== "function") return;

        openApplication("settings");

        const frame = document.getElementById("settings-browser");

        let tries = 0;

        const attempt = () => {

            try {

                const button = frame.contentDocument?.querySelector(`[data-page="${page}"]`);

                if (button) { button.click(); return; }

            } catch { /* not ready */ }

            if (++tries < 30) setTimeout(attempt, 100);

        };

        attempt();

    }

    function nextWallpaper() {

        const list = [
            "assets/wallpapers/default.webp",
            "assets/wallpapers/american-aqua.webp",
            "assets/wallpapers/green-grass.webp",
            "assets/wallpapers/fish-family.webp",
            "assets/wallpapers/sunset-meadow.webp",
            "assets/wallpapers/night-bay.webp",
            "assets/wallpapers/sakura-sky.webp",
            "assets/wallpapers/winter-glass.webp",
            "assets/wallpapers/deep-aqua.webp",
            "assets/wallpapers/cyberpunk.webp",
            "assets/wallpapers/vaporwave.webp"
        ];

        const current = desktop.style.backgroundImage || "";

        const index = Math.max(0, list.findIndex(path => current.includes(path.split("/").pop())));

        const next = list[(index + 1) % list.length];

        try {

            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings(), wallpaper: next }));

        } catch { /* storage unavailable */ }

        window.aeroAtmosphere?.crossFadeTo(next);

    }

    function closeMenu() { menu.hidden = true; }

    desktop.addEventListener("contextmenu", event => {

        if (event.target !== desktop && event.target.id !== "desktop-icons") return;

        event.preventDefault();

        menu.hidden = false;

        const rect = desktop.getBoundingClientRect();

        const x = Math.min(event.clientX, rect.width - menu.offsetWidth - 8);
        const y = Math.min(event.clientY, rect.height - menu.offsetHeight - 80);

        menu.style.left = `${Math.max(8, x)}px`;
        menu.style.top = `${Math.max(8, y)}px`;

        window.aeroSound?.play("bloop");

    });

    menu.addEventListener("click", event => {

        const button = event.target.closest("button[data-act]");

        if (!button) return;

        const rect = button.getBoundingClientRect();

        closeMenu();

        switch (button.dataset.act) {

            case "personalise": openSettingsPage("personalisation"); break;
            case "effects": openSettingsPage("effects"); break;
            case "gadgets": window.aeroGadgets?.openGallery(); break;
            case "wallpaper": nextWallpaper(); break;
            case "screensaver": setTimeout(() => window.aeroScreensaver?.start(), 150); break;
            case "refresh":
                window.aeroFX?.burst?.(rect.left, rect.top, 14);
                window.aeroNotify?.("Desktop refreshed", "Everything is shiny and up to date.");
                break;

        }

    });

    document.addEventListener("pointerdown", event => {

        if (!menu.hidden && !menu.contains(event.target)) closeMenu();

    }, true);

    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });

    window.addEventListener("blur", closeMenu);

    /* ====================================
       START MENU: SEARCH + SIDE LINKS
       ==================================== */

    const startButton = document.getElementById("start-button");
    const search = document.getElementById("start-search");
    const empty = document.getElementById("start-empty");

    function programButtons() {

        return [...document.querySelectorAll("#start-menu .sm-left > button")];

    }

    function filterPrograms() {

        const query = search.value.trim().toLowerCase();

        let visible = 0;

        programButtons().forEach(button => {

            const match = !query || button.textContent.toLowerCase().includes(query);

            button.hidden = !match;

            if (match) visible++;

        });

        if (empty) empty.hidden = visible > 0;

    }

    search?.addEventListener("input", filterPrograms);

    search?.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            const first = programButtons().find(button => !button.hidden);

            if (first) first.click();

        }

        event.stopPropagation();

    });

    startButton?.addEventListener("click", () => {

        if (!search) return;

        search.value = "";

        filterPrograms();

        setTimeout(() => {

            if (document.getElementById("start-menu").style.display === "block") {

                search.focus({ preventScroll: true });

            }

        }, 60);

    });

    document.querySelectorAll(".sm-link[data-launch]").forEach(button => {

        button.addEventListener("click", () => {

            document.getElementById(button.dataset.launch)?.click();

        });

    });

    /* ====================================
       SETTINGS
       ==================================== */

    function applyAll() {

        const s = settings();

        const wx = root.dataset.weather;

        const wet = wx === "rain" || wx === "storm";

        causticsOn = s.caustics !== false;
        cloudsOn = s.liveClouds === true || ["cloudy", "rain", "storm", "fog"].includes(wx);

        causticsCanvas.hidden = !causticsOn;
        cloudCanvas.hidden = !cloudsOn;

        root.dataset.zoom = s.wallpaperZoom === false ? "off" : "on";
        root.dataset.cursor = s.glassCursor === false ? "off" : "on";
        root.dataset.rain = s.rain === true || wet ? "on" : "off";

        if (s.rain === true || wet) buildRain();

        startGlam();

    }

    window.addEventListener("storage", event => {

        if (event.key === SETTINGS_KEY) applyAll();

    });

    window.addEventListener("aero:weather", applyAll);

    applyAll();

    window.aeroGlam = { launchEffect, openSettingsPage, applyAll };

})();
