/* AERO OS v2.9 "space": tiling, workspaces, Mission Control, rain + fog on glass,
   magnetic drag feedback, cinematic boot/shutdown, cursor packs and trail.
   Styles: css/space.css */
(() => {
    "use strict";

    const root = document.documentElement;
    const $ = (s, r = document) => r.querySelector(s);
    const SK = "aeroSystemSettingsV1";
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
    const settings = () => read(SK, {});
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const desktop = () => document.getElementById("desktop") || document.body;
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || /\bflat\b/.test(root.dataset.a11y || "");
    const apps = () => window.aeroApps?.list?.() || [];
    const titleOf = id => apps().find(a => a.id === id)?.title || id;

    /* ======================= tiling ======================= */

    const TKEY = "aeroTileV1";
    let tiling = !!read(TKEY, false);
    let order = [];            // window ids in tile order
    let lastSig = "";

    function tileable() {
        return [...document.querySelectorAll(".app-window")].filter(w =>
            w.style.display === "flex" && !w.classList.contains("vd-hidden") && !w.classList.contains("tab-hidden") &&
            !w.classList.contains("pip") && !w.classList.contains("maximised") && !w.classList.contains("is-leaving"));
    }

    function area() {
        const d = desktop(), tb = document.getElementById("taskbar");
        const W = d.clientWidth || innerWidth, H = d.clientHeight || innerHeight;
        const tbh = tb ? tb.offsetHeight : 54;
        return { x: 10, y: 10, w: W - 20, h: H - tbh - 22 };
    }

    function cells(n, a) {
        const gap = 8, out = [];
        if (n === 1) return [{ x: a.x, y: a.y, w: a.w, h: a.h }];
        if (n === 2) { const w = (a.w - gap) / 2; return [{ x: a.x, y: a.y, w, h: a.h }, { x: a.x + w + gap, y: a.y, w, h: a.h }]; }
        if (n === 3) {
            const lw = (a.w - gap) * 0.56, rw = a.w - gap - lw, rh = (a.h - gap) / 2;
            return [{ x: a.x, y: a.y, w: lw, h: a.h }, { x: a.x + lw + gap, y: a.y, w: rw, h: rh }, { x: a.x + lw + gap, y: a.y + rh + gap, w: rw, h: rh }];
        }
        const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), w = (a.w - gap * (cols - 1)) / cols, h = (a.h - gap * (rows - 1)) / rows;
        for (let i = 0; i < n; i++) out.push({ x: a.x + (i % cols) * (w + gap), y: a.y + Math.floor(i / cols) * (h + gap), w, h });
        return out;
    }

    function arrange() {
        if (!tiling) return;
        const wins = tileable(), ids = wins.map(w => w.id);
        order = order.filter(id => ids.includes(id)); ids.forEach(id => { if (!order.includes(id)) order.push(id); });
        const c = cells(order.length, area());
        order.forEach((id, i) => {
            const w = document.getElementById(id); if (!w || !c[i]) return;
            if (!w.dataset.untile) w.dataset.untile = JSON.stringify({ l: w.style.left, t: w.style.top, w: w.style.width, h: w.style.height });
            w.classList.add("tiled");
            Object.assign(w.style, { left: `${Math.round(c[i].x)}px`, top: `${Math.round(c[i].y)}px`, width: `${Math.round(c[i].w)}px`, height: `${Math.round(c[i].h)}px` });
        });
        window.aeroGlass?.tint?.();
    }

    function untile() {
        document.querySelectorAll(".app-window.tiled").forEach(w => {
            w.classList.remove("tiled");
            if (w.dataset.untile) { const o = JSON.parse(w.dataset.untile); Object.assign(w.style, { left: o.l, top: o.t, width: o.w, height: o.h }); delete w.dataset.untile; }
        });
    }

    function setTiling(on) {
        tiling = !!on; write(TKEY, tiling); root.dataset.tiling = tiling ? "on" : "off";
        if (tiling) { order = []; arrange(); } else untile();
        return tiling;
    }

    // reconcile when windows open, close, minimise or change desktop
    setInterval(() => {
        if (!tiling || document.hidden) return;
        const sig = tileable().map(w => w.id).join(",") + `|${innerWidth}x${innerHeight}`;
        if (sig !== lastSig) { lastSig = sig; arrange(); }
    }, 350);

    // dropping a dragged window on another cell swaps them
    let dragWin = null;
    document.addEventListener("pointerdown", e => { const tb = e.target.closest?.(".window-titlebar"); dragWin = tb && !e.target.closest(".window-controls") ? tb.closest(".app-window") : null; }, true);
    document.addEventListener("pointerup", e => {
        const w = dragWin; dragWin = null;
        if (!w) return;
        if (!reduced()) w.animate([{ transform: "scale(1)" }, { transform: "scale(1.018)" }, { transform: "scale(.995)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(.34,1.56,.64,1)" });
        w.style.removeProperty("--g-shx");
        if (!tiling || !w.classList.contains("tiled")) return;
        const c = cells(order.length, area());
        const d = desktop().getBoundingClientRect();
        const px = e.clientX - d.left, py = e.clientY - d.top;
        const target = c.findIndex(k => px >= k.x && px <= k.x + k.w && py >= k.y && py <= k.y + k.h);
        const from = order.indexOf(w.id);
        if (target >= 0 && from >= 0 && target !== from) { [order[from], order[target]] = [order[target], order[from]]; }
        setTimeout(arrange, 30);
    }, true);

    window.aeroTile = { set: setTiling, toggle: () => setTiling(!tiling), on: () => tiling, arrange, order: () => order.slice(), cells };

    /* ======================= magnetic edges + shadow follows the throw ======================= */

    let lastX = 0, lastT = 0;
    document.addEventListener("pointermove", e => {
        const w = document.querySelector(".app-window.is-dragging");
        if (!w) return;
        const now = performance.now(), vx = (e.clientX - lastX) / Math.max(8, now - lastT) * 16; lastX = e.clientX; lastT = now;
        w.style.setProperty("--g-shx", `${clamp(-vx * 1.6, -40, 40).toFixed(1)}px`);
        if (tiling || w.classList.contains("tiled")) return;
        const d = desktop(), W = d.clientWidth, H = d.clientHeight - (document.getElementById("taskbar")?.offsetHeight || 54), M = 14;
        let l = parseFloat(w.style.left) || 0, t = parseFloat(w.style.top) || 0; const ww = w.offsetWidth, wh = w.offsetHeight;
        const xs = [0, W - ww], ys = [0, H - wh];
        document.querySelectorAll(".app-window").forEach(o => { if (o === w || o.style.display !== "flex" || o.classList.contains("vd-hidden")) return; const ol = parseFloat(o.style.left) || 0, ot = parseFloat(o.style.top) || 0; xs.push(ol - ww, ol + o.offsetWidth); ys.push(ot - wh, ot + o.offsetHeight); });
        const nx = xs.find(x => Math.abs(x - l) < M), ny = ys.find(y => Math.abs(y - t) < M);
        if (nx !== undefined) w.style.left = `${nx}px`;
        if (ny !== undefined) w.style.top = `${ny}px`;
    }, false);

    /* ======================= workspaces ======================= */

    const WK = "aeroWorkspacesV1";
    if (!read(WK, null)) write(WK, {
        Coding: { apps: ["ide", "terminal", "notepad"], tiling: true, theme: "night" },
        Chill: { apps: ["media-player", "terrarium", "weather"], tiling: false, theme: "sunset" },
        Focus: { apps: ["focus", "notesplus"], tiling: true, focus: true }
    });
    const wsKey = n => Object.keys(read(WK, {})).find(k => k.toLowerCase() === String(n).trim().toLowerCase());

    const workspaces = {
        list: () => Object.keys(read(WK, {})),
        save(name) {
            name = String(name || "").trim().slice(0, 24); if (!name) return false;
            const all = read(WK, {}), s = settings();
            all[name] = { apps: tileable().concat([...document.querySelectorAll(".app-window.maximised")].filter(w => w.style.display === "flex")).map(w => w.id.replace(/-window$/, "")), tiling, theme: s.theme, wallpaper: /^assets\//.test(s.wallpaper || "") ? s.wallpaper : undefined };
            write(WK, all); notify("Workspace saved", `"${name}" remembers ${all[name].apps.length} app${all[name].apps.length === 1 ? "" : "s"}.`); return true;
        },
        load(name) {
            const key = wsKey(name); if (!key) return false;
            const ws = read(WK, {})[key], keep = new Set(ws.apps);
            apps().filter(a => a.open && !keep.has(a.id)).forEach(a => window.aeroApps.close(a.id));
            const patch = {}; if (ws.theme) patch.theme = ws.theme; if (ws.wallpaper) patch.wallpaper = ws.wallpaper;
            if (Object.keys(patch).length) { write(SK, { ...settings(), ...patch }); try { dispatchEvent(new StorageEvent("storage", { key: SK })); } catch { /* ignore */ } }
            window.aeroFocus?.set(!!ws.focus);
            ws.apps.forEach((id, i) => setTimeout(() => window.openApplication?.(id), i * 160));
            setTimeout(() => setTiling(!!ws.tiling), ws.apps.length * 160 + 260);
            notify("Workspace", `Loaded "${key}".`); return true;
        },
        remove(name) { const k = wsKey(name), all = read(WK, {}); if (k) { delete all[k]; write(WK, all); } return !!k; }
    };
    window.aeroWorkspaces = workspaces;

    /* ======================= Mission Control ======================= */

    const mc = document.createElement("div");
    mc.id = "mission"; mc.hidden = true; mc.setAttribute("role", "dialog"); mc.setAttribute("aria-label", "Mission Control");
    document.body.appendChild(mc);
    const iconFor = id => document.querySelector(`#${id}-task img, .pinned-app[data-app="${id}"] img`)?.src || "";

    function drawMission() {
        const n = window.aeroDesktops?.count?.() || 3, cur = window.aeroDesktops?.current?.() ?? 0, list = apps().filter(a => a.open);
        mc.innerHTML = `<div class="mc-top"><div class="mc-ws"></div><button type="button" class="gel mc-x" aria-label="Close Mission Control">×</button></div><div class="mc-cols"></div>`;
        const ws = $(".mc-ws", mc);
        ws.innerHTML = `<b>Workspaces</b>`;
        workspaces.list().forEach(k => { const b = document.createElement("button"); b.type = "button"; b.className = "mc-chip"; b.textContent = k; b.onclick = () => { closeMission(); workspaces.load(k); }; ws.appendChild(b); });
        const tb = document.createElement("button"); tb.type = "button"; tb.className = "mc-chip" + (tiling ? " on" : ""); tb.textContent = tiling ? "Tiling: on" : "Tiling: off"; tb.onclick = () => { setTiling(!tiling); drawMission(); }; ws.appendChild(tb);
        const sv = document.createElement("button"); sv.type = "button"; sv.className = "mc-chip"; sv.textContent = "＋ Save this"; sv.onclick = () => { const nm = prompt("Name this workspace"); if (nm) { workspaces.save(nm); drawMission(); } }; ws.appendChild(sv);
        const cols = $(".mc-cols", mc);
        for (let d = 0; d < n; d++) {
            const col = document.createElement("div"); col.className = "mc-col" + (d === cur ? " cur" : ""); col.dataset.desk = d;
            col.innerHTML = `<h4>Desktop ${d + 1}</h4><div class="mc-cards"></div>`;
            col.querySelector("h4").onclick = () => { window.aeroDesktops?.switchTo(d); closeMission(); };
            col.ondragover = e => { e.preventDefault(); col.classList.add("over"); }; col.ondragleave = () => col.classList.remove("over");
            col.ondrop = e => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id && window.aeroDesktops?.move(id, d)) drawMission(); };
            const cards = $(".mc-cards", col);
            list.filter(a => (window.aeroDesktops?.of?.(a.id) ?? 0) === d).forEach(a => {
                const c = document.createElement("div"); c.className = "mc-card"; c.draggable = true; c.tabIndex = 0; c.dataset.app = a.id;
                c.innerHTML = `<div class="mc-th"><span>${iconFor(a.id) ? `<img src="${esc(iconFor(a.id))}" alt="">` : "▣"}</span></div><div class="mc-t">${esc(a.title)}</div>`;
                c.ondragstart = e => e.dataTransfer.setData("text/plain", a.id);
                const go = () => { closeMission(); window.aeroDesktops?.switchTo(d); window.openApplication?.(a.id); };
                c.onclick = go; c.onkeydown = e => { if (e.key === "Enter") go(); };
                window.aeroThumbs?.get?.(a.id).then(u => { if (u) $(".mc-th", c).style.backgroundImage = `url(${u})`; }).catch(() => { });
                cards.appendChild(c);
            });
            if (!cards.children.length) cards.innerHTML = `<div class="mc-empty">Drop a window here</div>`;
            cols.appendChild(col);
        }
        $(".mc-x", mc).onclick = closeMission;
    }
    function openMission() { drawMission(); mc.hidden = false; root.classList.add("mc-open"); $(".mc-card, .mc-x", mc)?.focus(); }
    function closeMission() { mc.hidden = true; root.classList.remove("mc-open"); }
    mc.addEventListener("click", e => { if (e.target === mc) closeMission(); });
    window.aeroMission = { open: openMission, close: closeMission, toggle: () => mc.hidden ? openMission() : closeMission(), isOpen: () => !mc.hidden };
    addEventListener("keydown", e => {
        if (e.key === "F9" || (e.ctrlKey && e.altKey && e.key === "ArrowUp")) { e.preventDefault(); window.aeroMission.toggle(); }
        if (e.key === "Escape" && !mc.hidden) closeMission();
        if (e.altKey && e.shiftKey && e.key.toLowerCase() === "t") { e.preventDefault(); setTiling(!tiling); notify("Tiling", tiling ? "Windows are tiled." : "Tiling is off."); }
    });

    function addMissionButton() {
        const f = document.getElementById("flip3d-button");
        if (!f || document.getElementById("mission-button")) return;
        const b = document.createElement("button");
        b.id = "mission-button"; b.type = "button"; b.title = "Mission Control (F9)"; b.setAttribute("aria-label", "Mission Control");
        b.innerHTML = `<span class="mc-ic"><i></i><i></i><i></i><i></i></span>`;
        b.onclick = () => window.aeroMission.toggle();
        f.after(b);
    }

    /* ======================= rain + fog on the glass ======================= */

    const rc = document.createElement("canvas");
    rc.id = "rain-glass"; rc.setAttribute("aria-hidden", "true"); rc.hidden = true;
    document.body.appendChild(rc);
    const rg = rc.getContext("2d");
    let fogBuf = null, fg = null, drops = [], rainRaf = 0, lastR = 0, manual = null, pointer = { x: -99, y: -99, px: -99, py: -99 };

    function winRects() {
        return [...document.querySelectorAll(".app-window")].filter(w => w.style.display === "flex" && !w.classList.contains("vd-hidden") && !w.classList.contains("tab-hidden") && !w.classList.contains("is-leaving")).map(w => w.getBoundingClientRect()).filter(r => r.width > 40);
    }
    function mode() {
        if (manual !== null) return manual;
        if (settings().rainGlass === false || window.aeroGlass?.quality?.() === "light" || root.dataset.perf === "on") return "off";
        const w = root.dataset.weather;
        return w === "storm" ? "storm" : w === "rain" ? "rain" : w === "fog" ? "fog" : "off";
    }
    function sizeRain() {
        rc.width = innerWidth; rc.height = innerHeight;
        fogBuf = document.createElement("canvas"); fogBuf.width = innerWidth; fogBuf.height = innerHeight; fg = fogBuf.getContext("2d");
        fg.fillStyle = "rgb(232,244,255)"; fg.globalAlpha = 1; fg.fillRect(0, 0, fogBuf.width, fogBuf.height);
    }
    addEventListener("resize", () => { if (!rc.hidden) sizeRain(); });
    addEventListener("pointermove", e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });

    function rainFrame(now) {
        rainRaf = requestAnimationFrame(rainFrame);
        const m = mode();
        if (m === "off" || document.hidden) { if (m === "off") stopRain(); return; }
        if (now - lastR < 45) return;
        const dt = Math.min(0.1, (now - lastR) / 1000 || 0.045); lastR = now;
        const rects = winRects();
        rg.clearRect(0, 0, rc.width, rc.height);
        if (!rects.length) return;
        rg.save(); rg.beginPath(); rects.forEach(r => rg.rect(r.left + 4, r.top + 4, r.width - 8, r.height - 8)); rg.clip();

        if (m === "fog") {
            // wipe where the pointer passes, then slowly re-fog
            if (pointer.x > 0 && (pointer.px !== pointer.x || pointer.py !== pointer.y)) {
                fg.save(); fg.globalCompositeOperation = "destination-out"; fg.lineCap = "round"; fg.lineWidth = 64;
                fg.beginPath(); fg.moveTo(pointer.px > 0 ? pointer.px : pointer.x, pointer.py > 0 ? pointer.py : pointer.y); fg.lineTo(pointer.x, pointer.y); fg.stroke(); fg.restore();
            }
            pointer.px = pointer.x; pointer.py = pointer.y;
            fg.save(); fg.globalAlpha = 0.012; fg.fillStyle = "rgb(232,244,255)"; fg.fillRect(0, 0, fogBuf.width, fogBuf.height); fg.restore();
            rg.globalAlpha = 0.5; rg.drawImage(fogBuf, 0, 0); rg.globalAlpha = 1;
        } else {
            const rate = m === "storm" ? 26 : 12;
            for (let i = 0; i < rate * dt * 10 && drops.length < 140; i++) {
                const r = rects[Math.floor(Math.random() * rects.length)];
                drops.push({ x: r.left + 8 + Math.random() * (r.width - 16), y: r.top + 8 + Math.random() * (r.height * 0.7), r: 1.6 + Math.random() * 3.4, v: 0, hold: Math.random() * 2.2, trail: [] });
            }
            drops = drops.filter(d => {
                d.hold -= dt;
                if (d.hold <= 0) { d.v = Math.min(160, d.v + (260 + d.r * 40) * dt * (Math.random() < .35 ? 0 : 1)); if (Math.random() < .08) { d.v = 0; d.hold = Math.random() * 1.2; } }
                d.y += d.v * dt; d.x += (Math.random() - .5) * .6;
                if (d.v > 2) d.trail.push([d.x, d.y]); if (d.trail.length > 18) d.trail.shift();
                return d.y < rc.height && rects.some(r => d.x > r.left && d.x < r.right && d.y > r.top && d.y < r.bottom);
            });
            drops.forEach(d => {
                if (d.trail.length > 1) { rg.strokeStyle = "rgba(255,255,255,.22)"; rg.lineWidth = Math.max(1, d.r * .7); rg.beginPath(); d.trail.forEach((p, i) => i ? rg.lineTo(p[0], p[1]) : rg.moveTo(p[0], p[1])); rg.stroke(); }
                const g = rg.createRadialGradient(d.x - d.r * .3, d.y - d.r * .4, 0, d.x, d.y, d.r * 1.3);
                g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.35, "rgba(200,235,255,.35)"); g.addColorStop(1, "rgba(80,150,210,.35)");
                rg.fillStyle = g; rg.beginPath(); rg.ellipse(d.x, d.y, d.r, d.r * 1.25, 0, 0, 7); rg.fill();
            });
        }
        rg.restore();
    }
    function startRain() { if (rainRaf) return; sizeRain(); rc.hidden = false; drops = []; rainRaf = requestAnimationFrame(rainFrame); }
    function stopRain() { cancelAnimationFrame(rainRaf); rainRaf = 0; rc.hidden = true; rg.clearRect(0, 0, rc.width, rc.height); }
    setInterval(() => { if (mode() !== "off" && !rainRaf) startRain(); }, 1500);
    new MutationObserver(() => { if (mode() !== "off" && !rainRaf) startRain(); }).observe(root, { attributes: true, attributeFilter: ["data-weather"] });
    window.aeroRainGlass = { set(m) { manual = m === "auto" ? null : m; if (mode() === "off") stopRain(); else startRain(); }, mode, active: () => !!rainRaf, drops: () => drops.length };

    /* ======================= cinematic boot + shutdown ======================= */

    function cinema(screen, kind) {
        if (!screen || screen.querySelector(".cine")) return;
        const c = document.createElement("div");
        c.className = `cine cine-${kind}`; c.setAttribute("aria-hidden", "true");
        c.innerHTML = `<div class="cine-sky"></div><div class="cine-sun"><i></i></div><div class="cine-rays"></div><div class="cine-pane"></div><div class="cine-sea"></div>`;
        screen.prepend(c);
    }
    cinema(document.getElementById("boot-screen"), "rise");
    cinema(document.getElementById("shutdown-screen"), "set");

    /* ======================= cursor packs + trail ======================= */

    const svg = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
    const CUR = {
        glass: [svg(`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><defs><filter id='g'><feGaussianBlur stdDeviation='1.2'/></filter></defs><path d='M4 3 L4 21 L9 16.5 L12.5 24 L15.5 22.6 L12.2 15.2 L19 15 Z' fill='#7fe0ff' filter='url(#g)' opacity='.8'/><path d='M4 3 L4 21 L9 16.5 L12.5 24 L15.5 22.6 L12.2 15.2 L19 15 Z' fill='rgba(255,255,255,.92)' stroke='#2a8ad0' stroke-width='1.2'/></svg>`), 4, 3],
        aqua: [svg(`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><defs><linearGradient id='a' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#d6f6ff'/><stop offset='.5' stop-color='#3fb4f0'/><stop offset='1' stop-color='#0c6fb8'/></linearGradient></defs><path d='M4 3 L4 21 L9 16.5 L12.5 24 L15.5 22.6 L12.2 15.2 L19 15 Z' fill='url(#a)' stroke='#06406e' stroke-width='1.2'/></svg>`), 4, 3],
        retro: [svg(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' shape-rendering='crispEdges'><path d='M2 2h2v16h2v-2h2v-2h2v4h2v4h2v-4h-2v-4h6V10h-2V8h-2V6h-2V4h-2V2z' fill='#000'/><path d='M4 4h2v2h2v2h2v2h2v2H6v2H4z' fill='#fff'/></svg>`), 2, 2]
    };
    function applyCursor() {
        const s = settings(), pack = s.cursorPack || "default";
        root.dataset.cursor = pack;
        let st = document.getElementById("cursor-pack-style");
        if (pack === "default" || !CUR[pack]) { st?.remove(); }
        else {
            if (!st) { st = document.createElement("style"); st.id = "cursor-pack-style"; document.head.appendChild(st); }
            const [u, x, y] = CUR[pack];
            st.textContent = `html[data-cursor] body, html[data-cursor] #desktop, html[data-cursor] .app-window, html[data-cursor] .window-titlebar{cursor:${u} ${x} ${y}, auto !important}html[data-cursor] button, html[data-cursor] a, html[data-cursor] .desktop-icon, html[data-cursor] .taskbar-app, html[data-cursor] .pinned-app, html[data-cursor] #start-button{cursor:${u} ${x} ${y}, pointer !important}`;
        }
        trailOn = !!s.cursorTrail && !reduced();
        if (trailOn && !tc) mountTrail();
        if (tc) tc.hidden = !trailOn;
    }
    let trailOn = false, tc = null, tg = null, sparks = [], traf = 0;
    function mountTrail() {
        tc = document.createElement("canvas"); tc.id = "cursor-trail"; tc.setAttribute("aria-hidden", "true");
        tc.width = innerWidth; tc.height = innerHeight; document.body.appendChild(tc); tg = tc.getContext("2d");
        addEventListener("resize", () => { tc.width = innerWidth; tc.height = innerHeight; });
        addEventListener("pointermove", e => { if (!trailOn) return; for (let i = 0; i < 2; i++) sparks.push({ x: e.clientX + (Math.random() - .5) * 6, y: e.clientY + (Math.random() - .5) * 6, vx: (Math.random() - .5) * 30, vy: Math.random() * 30 + 5, life: 1, r: 1.5 + Math.random() * 3 }); if (sparks.length > 90) sparks.splice(0, sparks.length - 90); if (!traf) traf = requestAnimationFrame(trailFrame); }, { passive: true });
    }
    function trailFrame() {
        traf = 0; if (!trailOn || document.hidden) return;
        tg.clearRect(0, 0, tc.width, tc.height); tg.globalCompositeOperation = "lighter";
        sparks = sparks.filter(p => { p.life -= 0.035; p.x += p.vx * .016; p.y += p.vy * .016; if (p.life <= 0) return false; const g = tg.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3); g.addColorStop(0, `rgba(210,250,255,${p.life * .9})`); g.addColorStop(1, "rgba(120,220,255,0)"); tg.fillStyle = g; tg.beginPath(); tg.arc(p.x, p.y, p.r * 3, 0, 7); tg.fill(); return true; });
        if (sparks.length) traf = requestAnimationFrame(trailFrame); else tg.clearRect(0, 0, tc.width, tc.height);
    }
    addEventListener("storage", e => { if (e.key === SK) applyCursor(); });
    window.aeroCursor = { set(pack) { write(SK, { ...settings(), cursorPack: pack }); applyCursor(); }, trail(on) { write(SK, { ...settings(), cursorTrail: !!on }); applyCursor(); }, packs: () => ["default", ...Object.keys(CUR)] };

    /* ======================= palette + Run ======================= */

    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const out = [];
        if (match("tile", "tiling", "grid", "arrange")) out.push({ k: "Windows", t: tiling ? "Turn tiling off" : "Tile windows automatically", s: "Alt+Shift+T", go: () => setTiling(!tiling) });
        if (match("mission control", "overview", "desktops", "spaces")) out.push({ k: "Windows", t: "Mission Control", s: "F9", go: openMission });
        workspaces.list().forEach(n => { if (match("workspace", n)) out.push({ k: "Workspace", t: `Load workspace: ${n}`, s: "Opens its apps and look", go: () => workspaces.load(n) }); });
        ["rain", "fog", "off", "auto"].forEach(m => { if (match("glass weather", "rain on glass", m === "off" ? "no rain" : m)) out.push({ k: "Glass", t: `Weather on the glass: ${m}`, s: "", go: () => window.aeroRainGlass.set(m) }); });
        ["default", "glass", "aqua", "retro"].forEach(p => { if (match("cursor", p)) out.push({ k: "Cursor", t: `Cursor pack: ${p}`, s: "", go: () => window.aeroCursor.set(p) }); });
        if (match("cursor trail", "sparkle")) out.push({ k: "Cursor", t: "Toggle sparkle trail", s: "", go: () => window.aeroCursor.trail(!settings().cursorTrail) });
        return out;
    });

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if (/^(tile|tiling)( on)?$/.test(l)) { setTiling(true); return true; }
        if (/^(tile off|tiling off|untile)$/.test(l)) { setTiling(false); return true; }
        if (/^(mission|mission control|overview)$/.test(l)) { openMission(); return true; }
        if ((m = l.match(/^workspace\s+(save|load|delete|list)\s*(.*)$/))) { const [, a, n] = m; if (a === "save") workspaces.save(n); else if (a === "load") workspaces.load(n) || notify("Workspace", `No workspace called "${n}".`); else if (a === "delete") workspaces.remove(n); else notify("Workspaces", workspaces.list().join(", ") || "None saved."); return true; }
        if ((m = l.match(/^(?:glass )?(rain|fog|storm)(?: on)?$/))) { window.aeroRainGlass.set(m[1]); return true; }
        if (/^(glass (weather )?off|no rain|dry)$/.test(l)) { window.aeroRainGlass.set("off"); return true; }
        if ((m = l.match(/^cursor\s+(default|glass|aqua|retro)$/))) { window.aeroCursor.set(m[1]); return true; }
        if (l === "trail" || l === "cursor trail") { window.aeroCursor.trail(!settings().cursorTrail); return true; }
        return prev ? prev(l) : false;
    };

    /* ======================= boot ======================= */

    function boot() { root.dataset.tiling = tiling ? "on" : "off"; applyCursor(); addMissionButton(); if (tiling) setTimeout(arrange, 800); }
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot); else boot();
})();
