/* ========================================
   AERO OS - LIVE LAYER (v2.5)
   - Start menu "All Programs" (folders, recent, pin and unpin)
   - Per-app window animations
   - Moon and stars that follow the real sky
   - Pet fish aquarium
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");
    const startMenu = document.getElementById("start-menu");
    const startList = document.querySelector("#start-menu .sm-left");

    if (!desktop || typeof applications !== "object") return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const RECENT_KEY = "aeroRecentV1";
    const PINNED_KEY = "aeroPinnedV1";
    const TANK_KEY = "aeroTankV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const readJSON = (key, fallback) => {

        try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
        catch { return fallback; }

    };

    const writeJSON = (key, value) => {

        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }

    };

    const settings = () => readJSON(SETTINGS_KEY, {}) || {};

    /* ====================================
       PER-APP WINDOW ANIMATIONS
       ==================================== */

    Object.keys(applications).forEach(id => applications[id].window.classList.add(`anim-${id}`));

    // Apps added later by the factory

    new MutationObserver(() => {

        Object.keys(applications).forEach(id => {

            const win = applications[id].window;

            if (!win.className.includes(`anim-${id}`)) win.classList.add(`anim-${id}`);

        });

    }).observe(desktop, { childList: true });

    /* ====================================
       ALL PROGRAMS
       ==================================== */

    const BUILTIN = {
        "aero-net": ["🌐", "Aero Net"],
        explorer: ["📂", "File Explorer"],
        "media-player": ["🎵", "Media Player"],
        notepad: ["📝", "Notepad"],
        settings: ["⚙️", "Settings"]
    };

    const DEFAULT_PINNED = ["aero-net", "explorer", "media-player", "notepad", "settings"];

    function meta(id) {

        if (BUILTIN[id]) return BUILTIN[id];

        const def = window.aeroApps?.apps.find(app => app.id === id);

        return def ? [def.icon, def.title.replace(/^Aero /, "")] : ["▫️", id];

    }

    const FOLDERS = [
        ["Accessories", ["notepad", "paint", "calc", "photos", "recorder", "todo"]],
        ["Internet and Mail", ["aero-net", "mail"]],
        ["Games", ["games"]],
        ["Media", ["media-player", "photos", "recorder"]],
        ["System Tools", ["explorer", "taskmgr", "terminal", "clock", "chat", "settings"]]
    ];

    // The Start list stays short: apps built by the factory live in All Programs

    startList?.querySelectorAll(":scope > button").forEach(button => { if (button.querySelector(".sm-emoji")) button.classList.add("in-all"); });

    const panel = document.createElement("div");

    panel.id = "all-programs";

    panel.hidden = true;

    startMenu?.querySelector(".sm-body")?.appendChild(panel);

    const allButton = document.createElement("button");

    allButton.id = "all-programs-button";

    allButton.className = "sm-all";

    allButton.innerHTML = "<span>All Programs</span><i>▸</i>";

    startList?.insertBefore(allButton, document.getElementById("start-empty"));

    document.getElementById("start-search")?.addEventListener("input", event => {

        startList?.classList.toggle("searching", !!event.target.value.trim());

        if (event.target.value.trim()) panel.hidden = true;

    });

    let pinned = readJSON(PINNED_KEY, []);

    let recent = readJSON(RECENT_KEY, []);

    const menu = document.createElement("div");

    menu.id = "ap-menu";

    menu.className = "ctx-menu";

    menu.hidden = true;

    document.body.appendChild(menu);

    function launch(id) {

        const app = applications[id];

        if (!app) return;

        // Closes the Start menu the same way the normal launchers do

        if (app.launcher) app.launcher.click();
        else openApplication(id);

    }

    function entry(id, extraClass = "") {

        const [icon, name] = meta(id);

        const button = document.createElement("button");

        button.className = `ap-item ${extraClass}`;

        button.dataset.app = id;

        button.innerHTML = '<span class="ap-ic"></span><span class="ap-nm"></span>';

        button.querySelector(".ap-ic").textContent = icon;

        button.querySelector(".ap-nm").textContent = name;

        if (pinned.includes(id)) button.insertAdjacentHTML("beforeend", '<i class="ap-pin" title="Pinned to the taskbar">📌</i>');

        button.addEventListener("click", () => { panel.hidden = true; launch(id); });

        button.addEventListener("contextmenu", event => {

            event.preventDefault();

            event.stopPropagation();

            const isDefault = DEFAULT_PINNED.includes(id);

            menu.innerHTML = `<button data-a="open">Open</button>${isDefault ? "" : `<button data-a="pin">${pinned.includes(id) ? "Unpin from taskbar" : "Pin to taskbar"}</button>`}`;

            menu.dataset.app = id;

            menu.hidden = false;

            menu.style.left = `${Math.min(event.clientX, innerWidth - 190)}px`;
            menu.style.top = `${Math.min(event.clientY, innerHeight - 110)}px`;

        });

        return button;

    }

    function section(title) {

        const h = document.createElement("h4");

        h.textContent = title;

        return h;

    }

    function renderPanel() {

        panel.replaceChildren();

        const head = document.createElement("button");

        head.className = "ap-back";

        head.innerHTML = "<i>◂</i><span>Back</span>";

        head.addEventListener("click", () => { panel.hidden = true; });

        panel.appendChild(head);

        const scroll = document.createElement("div");

        scroll.className = "ap-scroll";

        const recents = recent.filter(id => applications[id]).slice(0, 5);

        if (recents.length) {

            scroll.appendChild(section("Recent"));

            recents.forEach(id => scroll.appendChild(entry(id)));

        }

        const pins = pinned.filter(id => applications[id]);

        if (pins.length) {

            scroll.appendChild(section("Pinned"));

            pins.forEach(id => scroll.appendChild(entry(id)));

        }

        FOLDERS.forEach(([name, ids]) => {

            const folder = document.createElement("details");

            folder.className = "ap-folder";

            if (name === "Accessories") folder.open = true;

            const summary = document.createElement("summary");

            summary.textContent = `📁 ${name}`;

            folder.appendChild(summary);

            ids.filter(id => applications[id]).forEach(id => folder.appendChild(entry(id)));

            scroll.appendChild(folder);

        });

        panel.appendChild(scroll);

    }

    allButton.addEventListener("click", event => {

        event.stopPropagation();

        renderPanel();

        panel.hidden = !panel.hidden;

    });

    // Close the panel whenever the Start menu closes

    if (startMenu) new MutationObserver(() => { if (startMenu.style.display === "none" || !startMenu.style.display) { panel.hidden = true; menu.hidden = true; } }).observe(startMenu, { attributes: true, attributeFilter: ["style", "class"] });

    menu.addEventListener("click", event => {

        const action = event.target.closest("button")?.dataset.a;

        const id = menu.dataset.app;

        menu.hidden = true;

        if (!action || !id) return;

        if (action === "open") { panel.hidden = true; launch(id); }

        if (action === "pin") {

            if (!pinned.includes(id) && pinned.length >= 3) { window.aeroNotify?.("Taskbar", "Three extra pins fit. Unpin one first."); return; }

            pinned = pinned.includes(id) ? pinned.filter(item => item !== id) : [...pinned, id];

            writeJSON(PINNED_KEY, pinned);

            syncTaskbarPins();

            renderPanel();

        }

    });

    document.addEventListener("pointerdown", event => { if (!menu.hidden && !menu.contains(event.target)) menu.hidden = true; }, true);

    // Pinned apps appear as real taskbar buttons

    const pinBar = document.getElementById("pinned-apps");

    function syncTaskbarPins() {

        if (!pinBar) return;

        pinBar.querySelectorAll(".pinned-app.custom-pin").forEach(button => button.remove());

        pinned.filter(id => applications[id]).forEach(id => {

            const [icon, name] = meta(id);

            const button = document.createElement("button");

            button.className = "pinned-app custom-pin";

            button.dataset.pin = id;

            button.title = name;

            button.setAttribute("aria-label", name);

            button.innerHTML = "<span></span>";

            button.firstChild.textContent = icon;

            button.addEventListener("click", () => openApplication(id));

            pinBar.appendChild(button);

        });

    }

    syncTaskbarPins();

    // Recent programs

    window.addEventListener("aero:window-open", event => {

        const id = event.detail;

        if (!applications[id]) return;

        recent = [id, ...recent.filter(item => item !== id)].slice(0, 8);

        writeJSON(RECENT_KEY, recent);

    });

    // Keep newly opened windows fully on screen, above the taskbar

    window.addEventListener("aero:window-open", event => {

        const win = applications[event.detail]?.window;

        if (!win || win.classList.contains("maximised") || innerWidth <= 700) return;

        setTimeout(() => {

            const rect = win.getBoundingClientRect();

            const limit = innerHeight - (document.getElementById("taskbar")?.offsetHeight || 64) - 8;

            if (rect.bottom > limit) win.style.top = `${Math.max(6, parseFloat(win.style.top || rect.top) - (rect.bottom - limit))}px`;

            if (rect.right > innerWidth - 6) win.style.left = `${Math.max(6, parseFloat(win.style.left || rect.left) - (rect.right - innerWidth + 6))}px`;

        }, 30);

    });

    /* ====================================
       MOON AND STARS
       ==================================== */

    const stage = document.getElementById("wallpaper-stage");

    const sky = document.createElement("div");

    sky.id = "sky-bodies";

    sky.setAttribute("aria-hidden", "true");

    sky.innerHTML = '<div class="sky-dim"></div><canvas class="sky-stars"></canvas><canvas class="sky-stars sky-stars-b"></canvas><div class="sky-moon"></div><i class="sky-shoot"></i>';

    (stage || desktop).appendChild(sky);

    const starsA = sky.querySelector(".sky-stars");
    const starsB = sky.querySelector(".sky-stars-b");
    const moon = sky.querySelector(".sky-moon");
    const shoot = sky.querySelector(".sky-shoot");

    function paintStars() {

        [starsA, starsB].forEach((canvas, layer) => {

            const w = (canvas.width = Math.max(320, desktop.clientWidth));
            const h = (canvas.height = Math.max(240, Math.floor(desktop.clientHeight * 0.75)));

            const g = canvas.getContext("2d");

            g.clearRect(0, 0, w, h);

            const count = Math.round(w * h / 9000);

            // Deterministic scatter so the sky does not reshuffle on resize

            let seed = 1234 + layer * 977;

            const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

            for (let i = 0; i < count; i++) {

                const x = rand() * w;
                const y = rand() * h;
                const r = 0.5 + rand() * (layer ? 1.2 : 0.9);

                g.globalAlpha = 0.5 + rand() * 0.5;

                g.fillStyle = rand() > 0.85 ? "#ffe9b8" : rand() > 0.7 ? "#bfe0ff" : "#ffffff";

                g.beginPath();
                g.arc(x, y, r, 0, Math.PI * 2);
                g.fill();

            }

        });

    }

    function skyHour() {

        const forced = new URLSearchParams(location.search).get("tod");

        if (forced !== null && forced !== "" && !Number.isNaN(Number(forced))) return Number(forced);

        const now = new Date();

        return now.getHours() + now.getMinutes() / 60;

    }

    const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

    function updateSky() {

        const on = settings().skyBodies !== false;

        sky.hidden = !on;

        if (!on) return;

        const hour = skyHour();

        // Night factor: dusk 18 to 20, dawn 5 to 7

        const night = hour >= 12 ? ramp(hour, 18, 20) : 1 - ramp(hour, 5, 7);

        sky.style.setProperty("--night", night.toFixed(3));

        // Moon arc: rises on the left at 19:00, peaks around 01:00, sets on the right at 07:00

        const t = ((hour - 19 + 24) % 24) / 12;

        const inSky = t >= 0 && t <= 1;

        const x = 0.08 + Math.min(1, Math.max(0, t)) * 0.84;

        const y = 0.52 - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.42;

        moon.style.left = `${(x * 100).toFixed(2)}%`;
        moon.style.top = `${(y * 100).toFixed(2)}%`;
        moon.style.opacity = inSky ? String(Math.min(1, night * 1.4)) : "0";

        root.dataset.moon = inSky && night > 0.3 ? "up" : "down";

    }

    function shootingStar() {

        if (!sky.hidden && Number(sky.style.getPropertyValue("--night")) > 0.7 && !reduced.matches && !document.hidden) {

            shoot.style.left = `${10 + Math.random() * 60}%`;
            shoot.style.top = `${4 + Math.random() * 24}%`;

            shoot.classList.remove("go");

            void shoot.offsetWidth;

            shoot.classList.add("go");

        }

        setTimeout(shootingStar, 18000 + Math.random() * 22000);

    }

    paintStars();

    updateSky();

    setInterval(updateSky, 20000);

    setTimeout(shootingStar, 9000);

    window.addEventListener("storage", event => { if (event.key === SETTINGS_KEY) updateSky(); });

    new ResizeObserver(() => paintStars()).observe(desktop);

    /* ====================================
       PET FISH AQUARIUM
       ==================================== */

    const W = 264;
    const H = 168;

    const tank = document.createElement("div");

    tank.id = "fish-tank";

    tank.innerHTML = `<div class="ft-head"><span>🐠 Aquarium</span><b class="ft-fed" title="Fish fed">🍤 0</b><button class="ft-x" title="Hide aquarium">×</button></div><canvas width="${W * 2}" height="${H * 2}"></canvas><div class="ft-hint">Click the water to feed. Click a fish to say hi.</div>`;

    desktop.appendChild(tank);

    const canvas = tank.querySelector("canvas");

    const g = canvas.getContext("2d");

    g.scale(2, 2);

    const state = readJSON(TANK_KEY, {}) || {};

    let fed = Number(state.fed) || 0;

    const fedLabel = tank.querySelector(".ft-fed");

    function placeTank() {

        const x = Number.isFinite(state.x) ? state.x : 150;

        const y = Number.isFinite(state.y) ? state.y : Math.max(60, desktop.clientHeight - H - 150);

        state.x = Math.max(0, Math.min(desktop.clientWidth - 120, x));
        state.y = Math.max(0, Math.min(desktop.clientHeight - 120, y));

        tank.style.left = `${state.x}px`;
        tank.style.top = `${state.y}px`;

    }

    function saveTank() { writeJSON(TANK_KEY, { x: state.x, y: state.y, hidden: !!state.hidden, fed }); }

    function paintFed() { fedLabel.textContent = `🍤 ${fed}`; }

    paintFed();

    placeTank();

    const COLOURS = [["#ffb347", "#ff6a3d"], ["#7fe0ff", "#2a8fe0"], ["#c9f27a", "#4aa83a"], ["#ff9ac9", "#d94a95"], ["#ffe36a", "#f29a1a"]];

    const fish = COLOURS.slice(0, 4).map((c, i) => ({
        x: 40 + i * 55, y: 40 + (i % 2) * 50, vx: (i % 2 ? -1 : 1) * 22, vy: 0,
        tx: 80, ty: 80, size: 10 + (i % 3) * 3, colour: c, wait: 0, boost: 0, phase: i * 1.7, dir: i % 2 ? -1 : 1
    }));

    let food = [];
    let bubbles = [];
    let hearts = [];
    let hover = null;

    function bubble(x, y, n = 3) {

        for (let i = 0; i < n; i++) bubbles.push({ x: x + (Math.random() - 0.5) * 10, y, r: 1.5 + Math.random() * 3, v: 16 + Math.random() * 22, life: 1.4 });

    }

    function pickTarget(f) {

        f.tx = 20 + Math.random() * (W - 40);
        f.ty = 24 + Math.random() * (H - 70);
        f.wait = 1 + Math.random() * 3;

    }

    let last = 0;
    let running = false;
    let frame = 0;

    function step(dt, time) {

        fish.forEach(f => {

            f.boost = Math.max(0, f.boost - dt);

            // Chase the nearest food, else follow the cursor if it is near, else wander

            let goal = null;

            let best = Infinity;

            food.forEach(p => { const d = (p.x - f.x) ** 2 + (p.y - f.y) ** 2; if (d < best) { best = d; goal = p; } });

            if (goal) { f.tx = goal.x; f.ty = goal.y; }
            else if (hover && (hover.x - f.x) ** 2 + (hover.y - f.y) ** 2 < 70 ** 2) { f.tx = hover.x; f.ty = hover.y; }
            else { f.wait -= dt; if (f.wait <= 0) pickTarget(f); }

            const dx = f.tx - f.x;
            const dy = f.ty - f.y;
            const dist = Math.hypot(dx, dy) || 1;

            const speed = (goal ? 62 : 28) + (f.boost > 0 ? 90 : 0);

            const ax = dist > 6 ? (dx / dist) * speed : 0;
            const ay = dist > 6 ? (dy / dist) * speed : 0;

            f.vx += (ax - f.vx) * Math.min(1, dt * 3);
            f.vy += (ay - f.vy) * Math.min(1, dt * 3);

            f.x = Math.max(12, Math.min(W - 12, f.x + f.vx * dt));
            f.y = Math.max(16, Math.min(H - 34, f.y + f.vy * dt + Math.sin(time * 2 + f.phase) * 4 * dt));

            if (Math.abs(f.vx) > 3) f.dir = f.vx > 0 ? 1 : -1;

            // Eating

            food = food.filter(p => {

                if (Math.hypot(p.x - f.x, p.y - f.y) < f.size + 3) {

                    fed++;

                    paintFed();

                    saveTank();

                    bubble(f.x + f.dir * f.size, f.y, 4);

                    window.aeroSound?.play?.("bloop");

                    return false;

                }

                return true;

            });

        });

        food.forEach(p => { p.y += 14 * dt; p.x += Math.sin(time * 3 + p.s) * 6 * dt; });

        food = food.filter(p => p.y < H - 26 || (p.age += dt) < 6);

        bubbles.forEach(b => { b.y -= b.v * dt; b.life -= dt; });

        bubbles = bubbles.filter(b => b.life > 0 && b.y > 0);

        hearts.forEach(h => { h.y -= 24 * dt; h.life -= dt; });

        hearts = hearts.filter(h => h.life > 0);

    }

    function drawFish(f, time) {

        g.save();

        g.translate(f.x, f.y);

        g.scale(f.dir, 1);

        const s = f.size;

        const wag = Math.sin(time * 9 + f.phase) * 0.35;

        // Tail

        g.save();
        g.translate(-s * 0.9, 0);
        g.rotate(wag);
        g.fillStyle = f.colour[1];
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-s * 0.9, -s * 0.7);
        g.lineTo(-s * 0.9, s * 0.7);
        g.closePath();
        g.fill();
        g.restore();

        // Body

        const body = g.createLinearGradient(0, -s, 0, s);

        body.addColorStop(0, f.colour[0]);
        body.addColorStop(1, f.colour[1]);

        g.fillStyle = body;
        g.beginPath();
        g.ellipse(0, 0, s * 1.15, s * 0.78, 0, 0, Math.PI * 2);
        g.fill();

        // Fin + shine + eye

        g.fillStyle = "rgba(255,255,255,0.35)";
        g.beginPath();
        g.ellipse(-s * 0.1, -s * 0.35, s * 0.6, s * 0.22, -0.2, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(s * 0.65, -s * 0.15, s * 0.22, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = "#06223a";
        g.beginPath();
        g.arc(s * 0.7, -s * 0.15, s * 0.11, 0, Math.PI * 2);
        g.fill();

        g.restore();

    }

    function draw(time) {

        g.clearRect(0, 0, W, H);

        const water = g.createLinearGradient(0, 0, 0, H);

        water.addColorStop(0, "rgba(120, 220, 255, 0.55)");
        water.addColorStop(1, "rgba(10, 90, 170, 0.75)");

        g.fillStyle = water;
        g.fillRect(0, 0, W, H);

        // Sand + plants

        g.fillStyle = "rgba(240, 220, 160, 0.9)";
        g.fillRect(0, H - 22, W, 22);

        for (let i = 0; i < 5; i++) {

            const px = 24 + i * 52;

            g.strokeStyle = i % 2 ? "#3fa84a" : "#62c75a";
            g.lineWidth = 4;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(px, H - 20);
            g.quadraticCurveTo(px + Math.sin(time * 1.5 + i) * 9, H - 44, px + Math.sin(time * 1.3 + i * 2) * 7, H - 62 - (i % 3) * 8);
            g.stroke();

        }

        fish.forEach(f => drawFish(f, time));

        food.forEach(p => { g.fillStyle = "#e8a64a"; g.beginPath(); g.arc(p.x, p.y, 2.4, 0, Math.PI * 2); g.fill(); });

        g.strokeStyle = "rgba(255,255,255,0.8)";
        g.lineWidth = 1;

        bubbles.forEach(b => { g.globalAlpha = Math.min(1, b.life); g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke(); });

        g.globalAlpha = 1;

        g.font = "14px sans-serif";

        hearts.forEach(h => { g.globalAlpha = Math.min(1, h.life * 1.4); g.fillText("💙", h.x - 7, h.y); });

        g.globalAlpha = 1;

    }

    function loop(now) {

        if (!running) return;

        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;

        last = now;

        step(dt, now / 1000);

        draw(now / 1000);

        frame = requestAnimationFrame(loop);

    }

    function start() {

        if (running || state.hidden || document.hidden || tank.hidden) return;

        running = true;

        last = 0;

        frame = requestAnimationFrame(loop);

    }

    function stop() { running = false; cancelAnimationFrame(frame); }

    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    function localPoint(event) {

        const rect = canvas.getBoundingClientRect();

        return { x: (event.clientX - rect.left) / rect.width * W, y: (event.clientY - rect.top) / rect.height * H };

    }

    canvas.addEventListener("pointerdown", event => {

        const p = localPoint(event);

        const hit = fish.find(f => Math.hypot(f.x - p.x, f.y - p.y) < f.size * 1.5);

        if (hit) {

            hit.boost = 1.2;
            hit.tx = Math.random() * W;
            hit.ty = 30 + Math.random() * (H - 80);
            hit.wait = 2;

            hearts.push({ x: hit.x, y: hit.y - hit.size, life: 1.2 });

            bubble(hit.x, hit.y, 5);

            window.aeroSound?.play?.("pop");

            return;

        }

        if (food.length < 10) {

            for (let i = 0; i < 3; i++) food.push({ x: p.x + (i - 1) * 7, y: Math.min(p.y, H - 40) + i * 2, s: Math.random() * 6, age: 0 });

            window.aeroSound?.play?.("tink");

        }

    });

    canvas.addEventListener("pointermove", event => { hover = localPoint(event); });
    canvas.addEventListener("pointerleave", () => { hover = null; });

    // Drag the tank by its title bar

    const head = tank.querySelector(".ft-head");

    head.addEventListener("pointerdown", event => {

        if (event.target.closest("button")) return;

        const sx = event.clientX - state.x;
        const sy = event.clientY - state.y;

        head.setPointerCapture(event.pointerId);

        const move = e => { state.x = e.clientX - sx; state.y = e.clientY - sy; placeTank(); };

        const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); saveTank(); };

        head.addEventListener("pointermove", move);
        head.addEventListener("pointerup", up);

    });

    function setTankVisible(visible) {

        state.hidden = !visible;

        tank.hidden = !visible;

        saveTank();

        if (visible) start(); else stop();

    }

    tank.querySelector(".ft-x").addEventListener("click", () => setTankVisible(false));

    const enabled = () => settings().petFish !== false && innerWidth > 700;

    function applyEnabled() {

        const on = enabled();

        tank.hidden = !on || !!state.hidden;

        if (tank.hidden) stop(); else start();

    }

    window.addEventListener("storage", event => { if (event.key === SETTINGS_KEY) applyEnabled(); });

    window.addEventListener("resize", () => { placeTank(); applyEnabled(); });

    // Desktop menu entry

    const desktopMenu = document.getElementById("desktop-menu");

    if (desktopMenu) {

        const button = document.createElement("button");

        button.setAttribute("role", "menuitem");

        button.dataset.act3 = "fish";

        desktopMenu.prepend(button);

        desktopMenu.addEventListener("click", event => {

            if (event.target.closest("[data-act3=fish]")) setTankVisible(tank.hidden);

        });

        new MutationObserver(() => { button.textContent = tank.hidden ? "🐠 Show aquarium" : "🐠 Hide aquarium"; }).observe(desktopMenu, { attributes: true, attributeFilter: ["hidden"] });

    }

    window.aeroTank = { show: () => setTankVisible(true), hide: () => setTankVisible(false), feed: () => { food.push({ x: W / 2, y: 20, s: 0, age: 0 }); } };

    applyEnabled();

})();
