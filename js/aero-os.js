/* ========================================
   AERO OS - "REAL OS" LAYER (v2.3)
   - Window snapping with glass outline preview
   - Aero Shake (shake a window to minimise the rest)
   - Taskbar jump lists (recent files, pins, tasks)
   - Lock screen: clock + glass password field
   - Live taskbar thumbnails (real DOM snapshots)
   - Window layout saved and restored across refreshes
   - Touch support and edge swipes
   ======================================== */

(() => {

    "use strict";

    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");

    if (!desktop || typeof applications !== "object") return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const LAYOUT_KEY = "aeroWindowLayoutV1";
    const PINS_KEY = "aeroJumpPinsV1";
    const FS_KEY = "aeroFileSystemV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function readSettings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    function writeSettings(patch) {

        try {

            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...patch }));

        } catch { /* storage unavailable */ }

    }

    function taskbarHeight() { return taskbar ? taskbar.offsetHeight : 64; }

    function sound(name) { window.aeroSound?.play?.(name); }

    /* ====================================
       SNAPPING
       ==================================== */

    const preview = document.createElement("div");

    preview.id = "snap-preview";

    preview.setAttribute("aria-hidden", "true");

    desktop.appendChild(preview);

    let snapZone = null;
    let dragApp = null;

    function zoneAt(x, y) {

        if (y <= 5) return "max";
        if (x <= 5) return "left";
        if (x >= window.innerWidth - 6) return "right";

        return null;

    }

    function showPreview(zone) {

        if (!zone) { preview.classList.remove("show"); return; }

        const h = window.innerHeight - taskbarHeight();
        const w = window.innerWidth;

        const box = zone === "max"
            ? { l: 0, t: 0, w, h }
            : zone === "left"
                ? { l: 0, t: 0, w: w / 2, h }
                : { l: w / 2, t: 0, w: w / 2, h };

        preview.style.cssText =
            `left:${box.l + 6}px;top:${box.t + 6}px;width:${box.w - 12}px;height:${box.h - 12}px;`;

        preview.classList.add("show");

    }

    function unsnap(app) {

        app.window.classList.remove("snap-left", "snap-right");

        app.snapZone = null;

    }

    function snapWindow(app, zone) {

        if (!app || !zone) return;

        if (zone === "max") {

            unsnap(app);

            if (!app.window.classList.contains("maximised")) maximiseApplication(app.id);

            return;

        }

        if (app.window.classList.contains("maximised")) maximiseApplication(app.id);

        app.window.classList.remove("snap-left", "snap-right");

        app.window.classList.add(`snap-${zone}`);

        app.snapZone = zone;

        bringToFront(app.id);

        sound("bloop");

    }

    // Keep maximise and snap from fighting each other

    const baseMaximise = maximiseApplication;

    maximiseApplication = function (appID) {

        const app = applications[appID];

        if (app) unsnap(app);

        baseMaximise(appID);

    };

    // Pull a snapped window loose when it is dragged

    document.addEventListener("pointerdown", event => {

        if (!activeDrag) return;

        dragApp = activeDrag.app;

        if (!dragApp.snapZone) return;

        const rect = dragApp.window.getBoundingClientRect();

        const ratio = (event.clientX - rect.left) / Math.max(1, rect.width);

        unsnap(dragApp);

        activeDrag.offsetX = ratio * dragApp.window.offsetWidth;

        activeDrag.offsetY = Math.min(activeDrag.offsetY, 22);

    });

    /* ====================================
       AERO SHAKE
       ==================================== */

    let samples = [];
    let lastShake = 0;
    let shakeHidden = [];

    function detectShake(x, y) {

        const now = performance.now();

        samples.push({ x, y, t: now });

        samples = samples.filter(item => now - item.t < 900);

        if (samples.length < 6 || now - lastShake < 1500) return;

        let reversals = 0;
        let path = 0;
        let direction = 0;

        for (let i = 1; i < samples.length; i++) {

            const dx = samples[i].x - samples[i - 1].x;

            path += Math.abs(dx);

            if (Math.abs(dx) < 4) continue;

            const sign = Math.sign(dx);

            if (direction && sign !== direction) reversals++;

            direction = sign;

        }

        if (reversals >= 4 && path > 320) {

            lastShake = now;

            samples = [];

            shake();

        }

    }

    function shake() {

        const keep = dragApp;

        if (!keep) return;

        const stillHidden = shakeHidden.filter(id => applications[id] && applications[id].window.style.display === "none");

        if (stillHidden.length) {

            stillHidden.forEach(id => openApplication(id));

            shakeHidden = [];

            bringToFront(keep.id);

            window.aeroNotify?.("Aero Shake", "Your windows are back.");

        } else {

            shakeHidden = Object.values(applications)
                .filter(app => app !== keep && app.window.style.display === "flex")
                .map(app => app.id);

            if (!shakeHidden.length) return;

            shakeHidden.forEach(id => minimiseApplication(id));

            window.aeroNotify?.("Aero Shake", "Other windows minimised. Shake again to bring them back.");

        }

        sound("pop");

    }

    document.addEventListener("pointermove", event => {

        if (!activeDrag) {

            if (snapZone) { snapZone = null; showPreview(null); }

            return;

        }

        dragApp = activeDrag.app;

        snapZone = zoneAt(event.clientX, event.clientY);

        showPreview(snapZone);

        detectShake(event.clientX, event.clientY);

    });

    function endDrag() {

        if (snapZone && dragApp) snapWindow(dragApp, snapZone);

        snapZone = null;

        samples = [];

        showPreview(null);

        scheduleSave();

    }

    document.addEventListener("pointerup", endDrag);
    document.addEventListener("pointercancel", endDrag);

    // Keyboard snapping: Ctrl+Alt+Arrow

    document.addEventListener("keydown", event => {

        if (!(event.ctrlKey && event.altKey)) return;

        const active = Object.values(applications).find(app => app.window.classList.contains("is-active") && app.window.style.display === "flex");

        if (!active) return;

        const map = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "max" };

        if (map[event.key]) {

            event.preventDefault();

            snapWindow(active, map[event.key]);

            scheduleSave();

        } else if (event.key === "ArrowDown") {

            event.preventDefault();

            if (active.window.classList.contains("maximised")) maximiseApplication(active.id);
            else if (active.snapZone) unsnap(active);
            else minimiseApplication(active.id);

            scheduleSave();

        }

    });

    /* ====================================
       JUMP LISTS
       ==================================== */

    const jump = document.createElement("div");

    jump.id = "jump-list";

    jump.hidden = true;

    jump.setAttribute("role", "menu");

    document.body.appendChild(jump);

    function loadPins() {

        try { return JSON.parse(localStorage.getItem(PINS_KEY) || "[]") || []; }
        catch { return []; }

    }

    function savePins(pins) {

        try { localStorage.setItem(PINS_KEY, JSON.stringify(pins)); } catch { /* storage unavailable */ }

    }

    function frameFor(appID) { return document.getElementById(`${appID}-browser`); }

    // Run fn in the app's frame as soon as it is ready

    function withFrame(appID, fn) {

        openApplication(appID);

        const frame = frameFor(appID);

        if (!frame) return;

        let tries = 0;

        const attempt = () => {

            try {

                if (frame.contentWindow && frame.contentDocument?.readyState === "complete" && fn(frame.contentWindow, frame.contentDocument) !== false) return;

            } catch { /* frame not ready */ }

            if (++tries < 50) setTimeout(attempt, 100);

        };

        attempt();

    }

    function recentTextFiles() {

        try {

            const files = JSON.parse(localStorage.getItem(FS_KEY) || "[]");

            const deleted = file => {

                const seen = new Set();

                let current = file;

                while (current && !seen.has(current.id)) {

                    if (current.id === "recycle") return true;

                    seen.add(current.id);

                    current = files.find(item => item.id === current.parent);

                }

                return false;

            };

            return files.filter(file => file.type === "text" && !deleted(file)).reverse();

        } catch { return []; }

    }

    const SITES = [
        ["aero://music", "🎵 Aero Music"],
        ["aero://paint", "🎨 Aero Paint"],
        ["aero://weather", "🌤️ Aero Weather"],
        ["aero://calculator", "🧮 Aero Calculator"],
        ["aero://todo", "✅ Aero To-Do"],
        ["aero://pixels", "🟦 Aero Pixels"]
    ];

    const PLACES = [
        ["desktop", "🖥️ Desktop"],
        ["documents", "📄 Documents"],
        ["pictures", "🖼️ Pictures"],
        ["music", "🎵 Music"],
        ["recycle", "🗑️ Recycle Bin"]
    ];

    // The recent / frequent entries for each program

    function entriesFor(appID) {

        if (appID === "notepad") {

            return recentTextFiles().slice(0, 7).map(file => ({
                key: `notepad:${file.id}`,
                label: `📝 ${file.name}`,
                run: () => withFrame("notepad", win => typeof win.openDocument === "function" ? (win.openDocument(file.id), true) : false)
            }));

        }

        if (appID === "explorer") {

            return PLACES.map(([id, label]) => ({
                key: `explorer:${id}`,
                label,
                run: () => withFrame("explorer", win => typeof win.navigateTo === "function" ? (win.navigateTo(id), true) : false)
            }));

        }

        if (appID === "aero-net") {

            return SITES.map(([url, label]) => ({
                key: `aero-net:${url}`,
                label,
                run: () => withFrame("aero-net", win => typeof win.navigateTo === "function" ? (win.navigateTo(url, true), true) : false)
            }));

        }

        if (appID === "media-player") {

            return [
                ["library-button", "🎵 Music library"],
                ["now-playing-button", "🌈 Visualiser"],
                ["playlist-button", "📋 Playlist"]
            ].map(([id, label]) => ({
                key: `media-player:${id}`,
                label,
                run: () => withFrame("media-player", (win, doc) => { const button = doc.getElementById(id); if (!button) return false; button.click(); return true; })
            }));

        }

        if (appID === "settings") {

            return [
                ["personalisation", "🖼️ Personalisation"],
                ["effects", "✨ Themes & Effects"],
                ["sounds", "🔊 System Sounds"]
            ].map(([page, label]) => ({
                key: `settings:${page}`,
                label,
                run: () => withFrame("settings", (win, doc) => { const button = doc.querySelector(`[data-page="${page}"]`); if (!button) return false; button.click(); return true; })
            }));

        }

        return [];

    }

    function closeJump() { jump.hidden = true; }

    function openJump(button, appID) {

        const app = applications[appID];

        if (!app) return;

        const title = app.window.querySelector(".window-titlebar > span")?.textContent.trim() || appID;

        const icon = button.querySelector("img")?.src || "";

        const entries = entriesFor(appID);

        const pins = loadPins();

        const pinned = entries.filter(entry => pins.includes(entry.key));

        const recent = entries.filter(entry => !pins.includes(entry.key));

        jump.replaceChildren();

        const head = document.createElement("div");

        head.className = "jl-head";

        head.innerHTML = `<img alt="" width="22" height="22"><strong></strong>`;

        head.querySelector("img").src = icon;

        head.querySelector("strong").textContent = title;

        jump.appendChild(head);

        const section = (name, list, isPinned) => {

            if (!list.length) return;

            const label = document.createElement("div");

            label.className = "jl-label";

            label.textContent = name;

            jump.appendChild(label);

            list.forEach(entry => {

                const row = document.createElement("div");

                row.className = "jl-row";

                const open = document.createElement("button");

                open.className = "jl-item";

                open.setAttribute("role", "menuitem");

                open.textContent = entry.label;

                open.addEventListener("click", () => { closeJump(); entry.run(); });

                const pin = document.createElement("button");

                pin.className = "jl-pin" + (isPinned ? " on" : "");

                pin.title = isPinned ? "Unpin from this list" : "Pin to this list";

                pin.textContent = "📌";

                pin.addEventListener("click", event => {

                    event.stopPropagation();

                    const next = loadPins().filter(key => key !== entry.key);

                    if (!isPinned) next.push(entry.key);

                    savePins(next);

                    openJump(button, appID);

                });

                row.append(open, pin);

                jump.appendChild(row);

            });

        };

        section("Pinned", pinned, true);

        section(appID === "notepad" ? "Recent" : appID === "explorer" ? "Places" : "Go to", recent, false);

        if (appID === "notepad" && !entries.length) {

            const empty = document.createElement("div");

            empty.className = "jl-empty";

            empty.textContent = "No documents yet. Save one in Notepad.";

            jump.appendChild(empty);

        }

        const tasks = document.createElement("div");

        tasks.className = "jl-label";

        tasks.textContent = "Tasks";

        jump.appendChild(tasks);

        const isOpen = app.window.style.display === "flex";

        const addTask = (label, run) => {

            const item = document.createElement("button");

            item.className = "jl-item task";

            item.setAttribute("role", "menuitem");

            item.textContent = label;

            item.addEventListener("click", () => { closeJump(); run(); });

            jump.appendChild(item);

        };

        addTask(isOpen ? "Bring to front" : `Open ${title}`, () => openApplication(appID));

        if (app.isOpen) addTask(`✕ Close ${title}`, () => closeApplication(appID));

        jump.hidden = false;

        const rect = button.getBoundingClientRect();

        const width = jump.offsetWidth;

        jump.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))}px`;

        jump.style.bottom = `${window.innerHeight - rect.top + 10}px`;

        sound("bloop");

    }

    document.addEventListener("contextmenu", event => {

        const button = event.target.closest?.(".pinned-app, .taskbar-app");

        if (!button) return;

        const appID = button.dataset.app || button.id.replace(/-task$/, "");

        if (!applications[appID]) return;

        event.preventDefault();

        openJump(button, appID);

    });

    document.addEventListener("pointerdown", event => {

        if (!jump.hidden && !jump.contains(event.target)) closeJump();

    }, true);

    document.addEventListener("keydown", event => { if (event.key === "Escape") closeJump(); });

    window.addEventListener("blur", closeJump);

    /* ====================================
       LOCK SCREEN
       ==================================== */

    const loginScreen = document.getElementById("login-screen");

    const loginButton = document.getElementById("login-button");

    function cyrb53(text, seed = 7) {

        let h1 = 0xdeadbeef ^ seed;
        let h2 = 0x41c6ce57 ^ seed;

        for (let i = 0; i < text.length; i++) {

            const code = text.charCodeAt(i);

            h1 = Math.imul(h1 ^ code, 2654435761);
            h2 = Math.imul(h2 ^ code, 1597334677);

        }

        h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
        h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

        return String(4294967296 * (2097151 & h2) + (h1 >>> 0));

    }

    window.aeroLockHash = text => cyrb53(`aero:${text}`);

    if (loginScreen && loginButton) {

        const clock = document.createElement("div");

        clock.className = "lock-clock";

        clock.innerHTML = '<div class="lc-time"></div><div class="lc-date"></div>';

        loginScreen.prepend(clock);

        const field = document.createElement("input");

        field.type = "password";

        field.id = "lock-password";

        field.placeholder = "Password";

        field.autocomplete = "off";

        field.hidden = true;

        field.setAttribute("aria-label", "Password");

        loginButton.before(field);

        const note = document.createElement("p");

        note.className = "lock-note";

        note.hidden = true;

        field.after(note);

        function tickClock() {

            if (loginScreen.hidden) return;

            const s = readSettings();

            const now = new Date();

            clock.querySelector(".lc-time").textContent =
                now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: s.clockFormat === "12" });

            clock.querySelector(".lc-date").textContent =
                now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });

            const needs = !!s.lockHash;

            field.hidden = !needs;

            if (!needs) note.hidden = true;

        }

        setInterval(tickClock, 1000);

        new MutationObserver(() => { tickClock(); if (!loginScreen.hidden && !field.hidden) setTimeout(() => field.focus(), 60); })
            .observe(loginScreen, { attributes: true, attributeFilter: ["hidden"] });

        tickClock();

        loginButton.addEventListener("click", event => {

            const stored = readSettings().lockHash;

            if (!stored) return;

            if (window.aeroLockHash(field.value) === stored) {

                field.value = "";

                note.hidden = true;

                return;

            }

            event.stopImmediatePropagation();

            event.preventDefault();

            note.textContent = "That password is not right.";

            note.hidden = false;

            field.classList.remove("wrong");

            void field.offsetWidth;

            field.classList.add("wrong");

            field.select();

            sound("error");

        }, true);

        field.addEventListener("keydown", event => {

            if (event.key === "Enter") { event.preventDefault(); loginButton.click(); }

            event.stopPropagation();

        });

        // Win+L / Ctrl+Alt+L (Alt+L already works)

        document.addEventListener("keydown", event => {

            if (event.key.toLowerCase() !== "l") return;

            if (event.metaKey || (event.ctrlKey && event.altKey)) {

                event.preventDefault();

                document.getElementById("lock-button")?.click();

            }

        });

    }

    /* ====================================
       LIVE THUMBNAILS
       Snapshot the app's real DOM (same origin) into a scaled, inert frame.
       ==================================== */

    function serialise(doc, depth) {

        const root = doc.documentElement;

        const clone = root.cloneNode(true);

        const originals = [...root.querySelectorAll("*")];

        const clones = [...clone.querySelectorAll("*")];

        originals.forEach((original, i) => {

            const copy = clones[i];

            if (!copy) return;

            const tag = original.tagName;

            if (tag === "TEXTAREA") copy.textContent = original.value;

            if (tag === "INPUT") copy.setAttribute("value", original.value);

            if (tag === "CANVAS") {

                try {

                    const img = doc.createElement("img");

                    img.src = original.toDataURL();

                    img.setAttribute("style", `width:${original.clientWidth}px;height:${original.clientHeight}px;${original.getAttribute("style") || ""}`);

                    copy.replaceWith(img);

                } catch { /* tainted canvas */ }

            }

            if (tag === "IFRAME") {

                let inner = "";

                try {

                    if (depth < 2 && original.contentDocument?.documentElement) inner = serialise(original.contentDocument, depth + 1);

                } catch { /* cross-origin */ }

                copy.removeAttribute("src");

                copy.removeAttribute("loading");

                copy.setAttribute("srcdoc", inner);

            }

        });

        clone.querySelectorAll("script").forEach(script => script.remove());

        clone.querySelectorAll("[autofocus]").forEach(element => element.removeAttribute("autofocus"));

        const head = clone.querySelector("head");

        if (head) {

            const base = doc.createElement("base");

            base.href = doc.baseURI;

            head.prepend(base);

        }

        return "<!DOCTYPE html>" + clone.outerHTML;

    }

    function snapshot(app, body) {

        const holder = body.querySelector(".thumb-window");

        if (!holder) return;

        holder.querySelector(".thumb-live")?.remove();

        const frame = document.getElementById(`${app.id}-browser`);

        let html = "";

        try {

            if (!frame?.contentDocument?.documentElement) return;

            html = serialise(frame.contentDocument, 0);

        } catch { return; }

        const w = frame.clientWidth || 800;

        const h = frame.clientHeight || 520;

        const live = document.createElement("iframe");

        live.className = "thumb-live";

        live.setAttribute("sandbox", "");

        live.setAttribute("tabindex", "-1");

        live.setAttribute("aria-hidden", "true");

        live.style.width = `${w}px`;

        live.style.height = `${h}px`;

        live.srcdoc = html;

        holder.appendChild(live);

        const scale = 222 / w;

        live.style.transform = `scale(${scale})`;

        holder.style.height = `${Math.round(h * scale)}px`;

        holder.classList.add("has-live");

    }

    /* ====================================
       WINDOW LAYOUT: SAVE + RESTORE
       ==================================== */

    let restoring = true;

    let saveTimer = 0;

    function currentLayout() {

        return Object.values(applications).map(app => {

            const style = app.window.style;

            return {
                id: app.id,
                open: !!app.isOpen,
                visible: style.display === "flex",
                maximised: app.window.classList.contains("maximised"),
                snap: app.snapZone || null,
                left: style.left,
                top: style.top,
                z: Number(style.zIndex || 0)
            };

        });

    }

    function saveLayout() {

        if (restoring) return;

        try {

            localStorage.setItem(LAYOUT_KEY, JSON.stringify(currentLayout().filter(item => item.open)));

        } catch { /* storage unavailable */ }

    }

    function scheduleSave() {

        clearTimeout(saveTimer);

        saveTimer = setTimeout(saveLayout, 250);

    }

    ["aero:window-open", "aero:window-close", "aero:window-minimise"].forEach(type => window.addEventListener(type, () => setTimeout(scheduleSave, 480)));

    document.addEventListener("click", scheduleSave, true);

    function restoreLayout() {

        let layout = [];

        try { layout = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "[]") || []; } catch { layout = []; }

        const placed = [];

        layout.sort((a, b) => a.z - b.z).forEach(item => {

            const app = applications[item.id];

            if (!app) return;

            openApplication(item.id);

            /* layouts saved while windows were stacked on one spot keep the cascade instead */
            const L = parseFloat(item.left), T = parseFloat(item.top), taken = placed.some(q => Math.abs(q[0] - L) < 14 && Math.abs(q[1] - T) < 14);

            if (item.left && !taken) app.window.style.left = item.left;

            if (item.top && !taken) app.window.style.top = item.top;

            if (!item.maximised) placed.push([parseFloat(app.window.style.left), parseFloat(app.window.style.top)]);

            if (item.maximised) maximiseApplication(item.id);
            else if (item.snap) snapWindow(app, item.snap);

            if (!item.visible) app.window.style.display = "none";

        });

        restoring = false;

        if (layout.length) window.aeroNotify?.("Welcome back", "Your windows were restored.");

    }

    function whenDesktopLive(fn) {

        if (!desktop.inert) { setTimeout(fn, 400); return; }

        const observer = new MutationObserver(() => {

            if (!desktop.inert) {

                observer.disconnect();

                setTimeout(fn, 900);

            }

        });

        observer.observe(desktop, { attributes: true, attributeFilter: ["inert"] });

    }

    whenDesktopLive(restoreLayout);

    // A proper shut down clears the saved layout; a refresh or lock keeps it

    ["shutdown-button", "login-power-button"].forEach(id => {

        document.getElementById(id)?.addEventListener("click", () => {

            try { localStorage.removeItem(LAYOUT_KEY); } catch { /* ignore */ }

        });

    });

    window.addEventListener("beforeunload", () => { restoring = false; saveLayout(); });

    /* ====================================
       TOUCH + EDGE SWIPES
       ==================================== */

    let swipe = null;

    document.addEventListener("touchstart", event => {

        if (event.touches.length !== 1) return;

        const t = event.touches[0];

        swipe = { x: t.clientX, y: t.clientY, t: Date.now() };

    }, { passive: true });

    document.addEventListener("touchend", event => {

        if (!swipe) return;

        const t = event.changedTouches[0];

        const dx = t.clientX - swipe.x;

        const dy = t.clientY - swipe.y;

        const quick = Date.now() - swipe.t < 600;

        if (quick) {

            const startMenu = document.getElementById("start-menu");

            // Swipe right from the left edge: Start menu

            if (swipe.x < 24 && dx > 70 && Math.abs(dy) < 60) document.getElementById("start-button")?.click();

            // Swipe up from the bottom edge: Flip 3D

            else if (swipe.y > window.innerHeight - 40 && dy < -90 && Math.abs(dx) < 70) document.getElementById("flip3d-button")?.click();

            // Swipe left on the Start menu closes it

            else if (startMenu?.style.display === "block" && dx < -80 && Math.abs(dy) < 60 && event.target.closest?.("#start-menu")) document.getElementById("start-button")?.click();

        }

        swipe = null;

    }, { passive: true });

    // Small screens start new windows maximised

    const small = window.matchMedia("(max-width: 700px)");

    window.addEventListener("aero:window-open", event => {

        if (!small.matches) return;

        const app = applications[event.detail];

        if (app && !app.window.classList.contains("maximised")) setTimeout(() => maximiseApplication(app.id), 0);

    });

    window.aeroOS = { snapshot, snapWindow, unsnap, openJump, readSettings, writeSettings };

})();
