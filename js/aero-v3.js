/* AERO OS v3.0: glass FX (ripples, light leaks, day-night, refraction, taskbar condensation),
   snap layouts, window stacks, Quick Look, undo, pop-out, Aqua Pet, trophies,
   live wallpaper, icon packs, fonts/density, share links, custom startup chime.
   Styles: css/v3.css */
(() => {
    "use strict";
    const root = document.documentElement;
    const SK = "aeroSystemSettingsV1";
    const $ = (s, r = document) => r.querySelector(s);
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
    const settings = () => read(SK, {});
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || /\bflat\b/.test(root.dataset.a11y || "");
    const quality = () => window.aeroGlass?.quality?.() || root.dataset.glass || "balanced";
    const win = id => document.getElementById(`${id}-window`);
    const isOpen = w => w && w.style.display === "flex";
    const openList = () => [...document.querySelectorAll(".app-window")].filter(isOpen);
    const setSetting = (k, v) => { write(SK, { ...settings(), [k]: v }); try { dispatchEvent(new StorageEvent("storage", { key: SK })); } catch { /* ignore */ } };
    const stage = () => document.getElementById("wallpaper-stage") || document.body;

    /* ---------- trophies (declared early so everything can award) ---------- */
    const TK = "aeroTrophiesV1";
    const TROPHIES = {
        first: ["Hello, glass", "Open your first app", "🪟"], five: ["Window shopper", "Have 5 apps open at once", "🗂️"], tile4: ["Tidy desk", "Tile 4 windows at once", "🧩"],
        assistant: ["Say hi to the orb", "Ask the Aero Assistant something", "🔮"], mission: ["Bird's-eye view", "Open Mission Control", "🛰️"], ws: ["Creature of habit", "Save a workspace", "💾"],
        rain: ["Singing in the rain", "Put rain on the glass", "🌧️"], cursor: ["Sparkle", "Switch to a cursor pack", "✨"], stack: ["Stacker", "Stack two windows into tabs", "📚"],
        snap: ["Snap decision", "Use a snap layout", "🧲"], quick: ["Quick peek", "Use Quick Look", "👀"], popout: ["Breakout", "Pop a window out", "🚀"], undo: ["Oops-proof", "Reopen a closed window", "↩️"],
        pet: ["Pet owner", "Meet your Aqua Pet", "🐠"], wall: ["Art director", "Make a live wallpaper", "🌅"], backup: ["Safe and sound", "Export a backup", "🛟"], share: ["Show-off", "Create a share link", "🔗"],
        chess: ["Checkmate!", "Win a game of chess", "♟️"], snake: ["Sssmooth", "Score 10 in Aqua Snake", "🐍"], bubbles: ["Pop star", "Pop 50 bubbles", "🫧"], garden: ["Green thumb", "Harvest a plant", "🌱"],
        cards: ["Memory palace", "Review 10 flashcards", "🧠"], booth: ["Say cheese", "Take a Photo Booth picture", "📸"], paint: ["Brush with glass", "Save a painting", "🖌️"], chime: ["Composer", "Set your own startup chime", "🔔"]
    };
    function award(id) {
        if (!TROPHIES[id]) return false;
        const got = read(TK, {});
        if (got[id]) return false;
        got[id] = Date.now(); write(TK, got);
        notify(`Trophy: ${TROPHIES[id][0]}`, `${TROPHIES[id][2]} ${TROPHIES[id][1]}`);
        try { window.aeroSound?.play("tink"); } catch { /* ignore */ }
        return true;
    }
    window.aeroTrophies = { award, list: () => Object.entries(TROPHIES).map(([id, v]) => ({ id, title: v[0], text: v[1], icon: v[2], at: read(TK, {})[id] || 0 })), count: () => Object.keys(read(TK, {})).length, reset: () => write(TK, {}) };

    /* ---------- click ripples ---------- */
    addEventListener("pointerdown", e => {
        if (reduced() || quality() === "light" || settings().clickRipple === false) return;
        if (!e.target.closest?.(".app-window, #taskbar, #start-menu, #mission, .desktop-icon")) return;
        const r = document.createElement("i"); r.className = "g-ripple";
        r.style.left = `${e.clientX}px`; r.style.top = `${e.clientY}px`;
        document.body.appendChild(r); setTimeout(() => r.remove(), 900);
    }, true);

    /* ---------- day-night cycle + light leaks + live wallpaper ---------- */
    const dn = document.createElement("div"); dn.id = "daynight"; dn.setAttribute("aria-hidden", "true");
    const leaks = document.createElement("div"); leaks.id = "light-leaks"; leaks.setAttribute("aria-hidden", "true");
    const live = document.createElement("canvas"); live.id = "live-wall"; live.setAttribute("aria-hidden", "true");
    function mountLayers() { const st = stage(); st.append(live, dn, leaks); }
    function phase(h) { return h < 5 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : h < 20 ? "dusk" : "night"; }
    const TINT = { night: "linear-gradient(rgba(6,16,60,.55), rgba(20,10,60,.45))", dawn: "linear-gradient(rgba(255,170,120,.28), rgba(255,220,170,.12))", day: "none", dusk: "linear-gradient(rgba(255,120,80,.3), rgba(120,50,120,.3))" };
    function applyDayNight() {
        const on = !!settings().dayNight;
        const d = new Date(), h = d.getHours() + d.getMinutes() / 60, p = on ? phase(h) : "off";
        root.dataset.daytime = p; dn.style.background = on ? TINT[p] : "none";
        const sunX = clamp((h - 5) / 15, 0, 1);
        leaks.style.setProperty("--lx", `${(sunX * 100).toFixed(0)}%`);
        leaks.style.opacity = settings().lightLeaks !== false && quality() !== "light" && !reduced() ? (p === "dusk" || p === "dawn" ? 0.9 : p === "night" ? 0.12 : 0.5) : 0;
    }
    window.aeroDayNight = { phase: () => root.dataset.daytime, apply: applyDayNight, force(p) { root.dataset.daytime = p; dn.style.background = TINT[p] || "none"; } };

    // live wallpaper: particles / sun / bubbles from aeroLiveWallV1
    let lg = null, lw = read("aeroLiveWallV1", null), lraf = 0, lp = [];
    function liveStart() {
        cancelAnimationFrame(lraf); lraf = 0;
        lw = read("aeroLiveWallV1", null);
        if (!lw || !lw.on || reduced() || quality() === "light") { live.style.display = "none"; return; }
        live.style.display = "block"; live.width = innerWidth; live.height = innerHeight; lg = live.getContext("2d");
        lp = Array.from({ length: clamp(lw.count || 40, 0, 200) }, () => ({ x: Math.random() * live.width, y: Math.random() * live.height, r: (lw.size || 6) * (0.4 + Math.random()), v: (lw.speed || 20) * (0.4 + Math.random()), p: Math.random() * 6 }));
        let last = performance.now();
        const frame = now => {
            lraf = requestAnimationFrame(frame);
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            if (document.hidden) return;
            lg.clearRect(0, 0, live.width, live.height);
            if (lw.sun) { const sx = live.width * (lw.sunX ?? .75), sy = live.height * (lw.sunY ?? .2), g = lg.createRadialGradient(sx, sy, 0, sx, sy, 220); g.addColorStop(0, "rgba(255,250,210,.95)"); g.addColorStop(.25, "rgba(255,225,140,.45)"); g.addColorStop(1, "rgba(255,200,100,0)"); lg.fillStyle = g; lg.fillRect(sx - 240, sy - 240, 480, 480); }
            lp.forEach(q => {
                q.y -= q.v * dt; q.p += dt; q.x += Math.sin(q.p) * 10 * dt;
                if (q.y < -20) { q.y = live.height + 20; q.x = Math.random() * live.width; }
                const col = lw.color || "200,240,255";
                const g = lg.createRadialGradient(q.x - q.r * .3, q.y - q.r * .3, 0, q.x, q.y, q.r);
                g.addColorStop(0, "rgba(255,255,255,.8)"); g.addColorStop(.6, `rgba(${col},.18)`); g.addColorStop(1, `rgba(${col},.5)`);
                lg.fillStyle = g; lg.beginPath(); lg.arc(q.x, q.y, q.r, 0, 7); lg.fill();
            });
        };
        lraf = requestAnimationFrame(frame);
    }
    window.aeroLiveWall = { set(cfg) { write("aeroLiveWallV1", cfg); liveStart(); if (cfg?.on) award("wall"); }, get: () => read("aeroLiveWallV1", null), running: () => !!lraf };

    /* ---------- glass refraction (opt-in, Chromium) ---------- */
    function refract() {
        const ok = !!(window.CSS && CSS.supports("backdrop-filter", "url(#aero-refract)")) && /Chrome\//.test(navigator.userAgent);
        const on = ok && !!settings().glassRefract && quality() === "high" && !reduced();
        root.dataset.refract = on ? "on" : "off";
        if (on && !document.getElementById("aero-refract-svg")) {
            const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.id = "aero-refract-svg"; s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.style.position = "absolute";
            s.innerHTML = `<filter id="aero-refract" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter>`;
            document.body.appendChild(s);
        }
        return on;
    }
    window.aeroRefract = { supported: () => !!(window.CSS && CSS.supports("backdrop-filter", "url(#aero-refract)")), apply: refract };

    /* ---------- taskbar condensation ---------- */
    const cond = document.createElement("canvas"); cond.id = "tb-fog"; cond.setAttribute("aria-hidden", "true");
    let cg = null, fog = 0, craf = 0, cptr = null, ctick = 0;
    function condSize() { const tb = document.getElementById("taskbar"); if (!tb) return false; const r = tb.getBoundingClientRect(); cond.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:${(parseInt(getComputedStyle(tb).zIndex, 10) || 100) + 1};pointer-events:none;border-radius:inherit`; if (cond.width !== Math.round(r.width) || cond.height !== Math.round(r.height)) { cond.width = Math.round(r.width); cond.height = Math.round(r.height); cg = cond.getContext("2d"); cg.fillStyle = "rgb(226,242,255)"; cg.fillRect(0, 0, cond.width, cond.height); } return true; }
    function condFrame() {
        craf = requestAnimationFrame(condFrame);
        if (document.hidden || ++ctick % 6) return;
        if (settings().taskbarFog === false || quality() === "light" || reduced()) { cond.style.display = "none"; return; }
        if (!condSize()) return;
        cond.style.display = "block";
        const load = clamp(openList().length * 0.11 + (window.__aeroLoad || 0), 0, 0.85);
        fog += (load - fog) * 0.06;
        if (fog < 0.015 && !(cptr && cptr.y > innerHeight - 70)) { cond.style.opacity = "0"; return; }
        const r = cond.getBoundingClientRect();
        if (cptr && cptr.y > r.top - 6 && cptr.y < r.bottom + 6) { cg.save(); cg.globalCompositeOperation = "destination-out"; cg.beginPath(); cg.arc(cptr.x - r.left, cptr.y - r.top, 26, 0, 7); cg.fill(); cg.restore(); }
        cg.save(); cg.globalAlpha = 0.02 + fog * 0.03; cg.fillStyle = "rgb(226,242,255)"; cg.fillRect(0, 0, cond.width, cond.height); cg.restore();
        cond.style.opacity = String(clamp(fog * 1.1, 0, 0.85));
    }
    addEventListener("pointermove", e => { cptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
    window.aeroCondensation = { level: () => +fog.toFixed(3), setLoad(v) { window.__aeroLoad = v; } };

    /* ---------- snap layouts ---------- */
    const SNAPS = [
        { n: "Halves", z: [[0, 0, .5, 1], [.5, 0, .5, 1]] },
        { n: "2 / 1", z: [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]] },
        { n: "Thirds", z: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
        { n: "Quarters", z: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]] },
        { n: "Wide + side", z: [[0, 0, .72, 1], [.72, 0, .28, 1]] },
        { n: "Top / bottom", z: [[0, 0, 1, .5], [0, .5, 1, .5]] }
    ];
    const snapEl = document.createElement("div"); snapEl.id = "snap-pop"; snapEl.hidden = true; document.body.appendChild(snapEl);
    let snapFor = null, snapTimer = 0;
    function snapTo(w, zone) {
        const d = document.getElementById("desktop") || document.body, tb = document.getElementById("taskbar");
        const W = d.clientWidth || innerWidth, H = (d.clientHeight || innerHeight) - (tb ? tb.offsetHeight : 54) - 8, g = 6;
        w.classList.remove("maximised"); w.classList.remove("tiled");
        Object.assign(w.style, { left: `${Math.round(zone[0] * W + g)}px`, top: `${Math.round(zone[1] * H + g)}px`, width: `${Math.max(240, Math.round(zone[2] * W - g * 2))}px`, height: `${Math.max(160, Math.round(zone[3] * H - g * 2))}px` });
        award("snap");
    }
    function showSnap(btn) {
        const w = btn.closest(".app-window"); if (!w) return; snapFor = w;
        const r = btn.getBoundingClientRect();
        snapEl.innerHTML = SNAPS.map((s, i) => `<button type="button" class="snap-l" data-i="${i}" title="${s.n}">${s.z.map((z, j) => `<i data-j="${j}" style="left:${z[0] * 100}%;top:${z[1] * 100}%;width:${z[2] * 100}%;height:${z[3] * 100}%"></i>`).join("")}</button>`).join("");
        snapEl.hidden = false;
        snapEl.style.left = `${clamp(r.left - 120, 8, innerWidth - 280)}px`; snapEl.style.top = `${r.bottom + 6}px`;
    }
    const hideSnap = () => { snapEl.hidden = true; snapFor = null; clearTimeout(snapTimer); };
    document.addEventListener("pointerover", e => {
        const b = e.target.closest?.('.window-controls button[id$="-maximise"]');
        if (b && settings().snapLayouts !== false && !window.aeroTile?.on?.()) { clearTimeout(snapTimer); snapTimer = setTimeout(() => showSnap(b), 650); }
    });
    document.addEventListener("pointerout", e => { if (e.target.closest?.('.window-controls button[id$="-maximise"]')) { clearTimeout(snapTimer); snapTimer = setTimeout(() => { if (!snapEl.matches(":hover")) hideSnap(); }, 350); } });
    snapEl.addEventListener("pointerleave", () => setTimeout(() => { if (!snapEl.matches(":hover")) hideSnap(); }, 250));
    snapEl.addEventListener("click", e => {
        const z = e.target.closest("i[data-j]"); if (!z || !snapFor) return;
        const lay = SNAPS[+z.parentElement.dataset.i], idx = +z.dataset.j, w = snapFor;
        snapTo(w, lay.z[idx]);
        // fill the other zones with other open windows
        const others = openList().filter(o => o !== w && !o.classList.contains("vd-hidden") && !o.classList.contains("pip"));
        lay.z.forEach((zone, j) => { if (j !== idx && others.length) snapTo(others.shift(), zone); });
        hideSnap();
    });
    window.aeroSnap = { layouts: () => SNAPS.map(s => s.n), apply(id, layoutName, idx = 0) { const l = SNAPS.find(s => s.n.toLowerCase() === String(layoutName).toLowerCase()); const w = win(id); if (!l || !w || !l.z[idx]) return false; snapTo(w, l.z[idx]); return true; } };

    /* ---------- window stacks (tabs) ---------- */
    const stacks = [];
    const strip = document.createElement("div"); strip.id = "stack-strips"; document.body.appendChild(strip);
    const stackOf = id => stacks.find(s => s.ids.includes(id));
    function drawStrips() {
        strip.innerHTML = "";
        stacks.forEach((s, si) => {
            const w = win(s.ids[s.active]); if (!w || !isOpen(w)) return;
            const r = w.getBoundingClientRect(), el = document.createElement("div"); el.className = "stack-strip"; el.dataset.si = si;
            el.style.cssText = `left:${r.left}px;top:${Math.max(0, r.top - 26)}px;max-width:${r.width}px`;
            s.ids.forEach((id, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "stack-tab" + (i === s.active ? " on" : ""); b.dataset.id = id; b.dataset.si = si; b.dataset.i = i; b.textContent = window.aeroApps?.list?.().find(a => a.id === id)?.title || id; el.appendChild(b); });
            strip.appendChild(el);
        });
    }
    function showTab(s, i) {
        const cur = win(s.ids[s.active]); const next = win(s.ids[i]); if (!next) return;
        if (cur && next !== cur) { next.style.left = cur.style.left; next.style.top = cur.style.top; next.style.width = cur.style.width; next.style.height = cur.style.height; cur.classList.add("tab-hidden"); }
        s.active = i; next.classList.remove("tab-hidden"); if (!isOpen(next)) window.openApplication?.(s.ids[i]); next.style.zIndex = (parseInt(cur?.style.zIndex, 10) || 50) + 1;
        s.ids.forEach((id, j) => { if (j !== i) win(id)?.classList.add("tab-hidden"); });
        drawStrips();
    }
    function stack(a, b) {
        if (a === b || !win(a) || !win(b)) return false;
        let s = stackOf(a); const t = stackOf(b);
        if (t && t !== s) { if (!s) { s = t; s.ids.push(a); } else { t.ids.forEach(id => { if (!s.ids.includes(id)) s.ids.push(id); }); stacks.splice(stacks.indexOf(t), 1); } }
        else if (!s) { s = { ids: [a], active: 0 }; stacks.push(s); }
        if (!s.ids.includes(b)) s.ids.push(b);
        [a, b].forEach(id => { if (!isOpen(win(id))) window.openApplication?.(id); });
        showTab(s, s.ids.indexOf(a)); award("stack"); return true;
    }
    function unstack(id) { const s = stackOf(id); if (!s) return; s.ids.forEach(i => win(i)?.classList.remove("tab-hidden")); stacks.splice(stacks.indexOf(s), 1); drawStrips(); }
    strip.addEventListener("click", e => { const b = e.target.closest(".stack-tab"); if (b) { const s = stacks[+b.dataset.si]; if (s) showTab(s, +b.dataset.i); } });
    strip.addEventListener("dblclick", e => { const b = e.target.closest(".stack-tab"); if (b) unstack(b.dataset.id); });
    let dragId = null;
    document.addEventListener("pointerdown", e => { const tb = e.target.closest?.(".window-titlebar"); dragId = tb && !e.target.closest(".window-controls") ? tb.closest(".app-window")?.id.replace(/-window$/, "") : null; }, true);
    document.addEventListener("pointerup", e => {
        const id = dragId; dragId = null; if (!id || window.aeroTile?.on?.()) return;
        const under = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList?.contains("window-titlebar") && el.closest(".app-window")?.id !== `${id}-window`);
        const other = under?.closest(".app-window")?.id.replace(/-window$/, "");
        if (other && !under.closest(".window-controls") && e.shiftKey) stack(other, id);
    }, true);
    setInterval(() => { if (stacks.length && !document.hidden) { stacks.forEach(s => { if (!isOpen(win(s.ids[s.active]))) { const j = s.ids.findIndex(id => isOpen(win(id))); if (j >= 0) showTab(s, j); } }); drawStrips(); } }, 400);
    window.aeroStack = { merge: stack, unstack, list: () => stacks.map(s => s.ids.slice()), active: id => { const s = stackOf(id); return s ? s.ids[s.active] : null; } };

    /* ---------- Quick Look ---------- */
    const ql = document.createElement("div"); ql.id = "quicklook"; ql.hidden = true; ql.setAttribute("role", "dialog"); ql.setAttribute("aria-label", "Quick Look"); document.body.appendChild(ql);
    function fsFile(id) { return (read("aeroFileSystemV1", []) || []).find(f => f.id === id); }
    function quickLook(f) {
        if (!f) return false;
        const c = String(f.content ?? ""); let body;
        if (/^data:image\//.test(c)) body = `<img src="${esc(c)}" alt="${esc(f.name)}">`;
        else if (/^data:audio\//.test(c)) body = `<audio controls autoplay src="${esc(c)}"></audio>`;
        else if (/^data:video\//.test(c)) body = `<video controls autoplay src="${esc(c)}"></video>`;
        else if (f.type === "folder") body = `<p class="ql-dim">Folder</p>`;
        else body = `<pre>${esc(c.slice(0, 4000)) || "(empty)"}</pre>`;
        ql.innerHTML = `<div class="ql-card"><div class="ql-h"><b>${esc(f.name)}</b><button type="button" class="ql-x" aria-label="Close Quick Look">×</button></div><div class="ql-b">${body}</div><div class="ql-f">Space or Esc to close</div></div>`;
        ql.hidden = false; award("quick"); return true;
    }
    const qlClose = () => { ql.hidden = true; ql.innerHTML = ""; };
    ql.addEventListener("click", e => { if (e.target === ql || e.target.closest(".ql-x")) qlClose(); });
    addEventListener("keydown", e => { if (!ql.hidden && (e.key === "Escape" || e.key === " ")) { e.preventDefault(); qlClose(); } });
    function hookExplorer() {
        const f = document.getElementById("explorer-browser"); let d; try { d = f?.contentDocument; } catch { return; }
        if (!d || d.__qlHooked || !d.body) return; d.__qlHooked = true;
        d.addEventListener("keydown", e => {
            if (e.key !== " " || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
            const it = d.querySelector(".file-item.selected") || e.target.closest?.(".file-item"); if (!it) return;
            e.preventDefault(); if (!ql.hidden) qlClose(); else quickLook(fsFile(it.dataset.fileId));
        });
    }
    setInterval(hookExplorer, 1200);
    window.aeroQuickLook = { open: quickLook, openById: id => quickLook(fsFile(id)), openByName: n => quickLook((read("aeroFileSystemV1", []) || []).find(f => f.name.toLowerCase() === String(n).toLowerCase())), close: qlClose, isOpen: () => !ql.hidden };

    /* ---------- undo: reopen closed windows, restore deleted files ---------- */
    const closed = []; let fsPrev = null, fsNow = null;
    addEventListener("aero:window-close", e => { if (e.detail && !closed.includes(e.detail)) closed.push(e.detail); if (closed.length > 12) closed.shift(); });
    addEventListener("aero:window-open", e => { const i = closed.indexOf(e.detail); if (i >= 0) closed.splice(i, 1); setTimeout(() => { const n = openList().length; if (n >= 5) award("five"); award("first"); }, 400); });
    setInterval(() => { const cur = read("aeroFileSystemV1", []); if (Array.isArray(cur) && JSON.stringify(cur.map(f => f.id)) !== JSON.stringify((fsNow || []).map(f => f.id))) { fsPrev = fsNow; fsNow = cur; } }, 1500);
    function undo() {
        if (fsPrev && fsNow) {
            const ids = new Set(fsNow.map(f => f.id)), gone = fsPrev.filter(f => !ids.has(f.id) && f.type !== "app");
            if (gone.length) { write("aeroFileSystemV1", fsNow.concat(gone)); fsNow = fsNow.concat(gone); window.aeroApps?.refreshExplorer?.(); notify("Undo", `Restored ${gone.length} item${gone.length === 1 ? "" : "s"}.`); return `files:${gone.length}`; }
        }
        const id = closed.pop(); if (id) { window.openApplication?.(id); award("undo"); return `window:${id}`; }
        return null;
    }
    addEventListener("keydown", e => {
        const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "t") { e.preventDefault(); const id = closed.pop(); if (id) { window.openApplication?.(id); award("undo"); } }
        else if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "z" && !typing) { if (undo()) e.preventDefault(); }
    });
    window.aeroUndo = { run: undo, closed: () => closed.slice() };

    /* ---------- pop-out ---------- */
    function popOut(id) {
        const a = window.aeroApps?.list?.().find(x => x.id === id); if (!a?.src) return false;
        const w = window.open(a.src + (a.src.includes("?") ? "&" : "?") + "popout=1", `aero-${id}`, `popup=yes,width=${a.w || 700},height=${a.h || 500}`);
        if (w) { window.aeroApps?.close?.(id); award("popout"); } else notify("Pop-out blocked", "Allow pop-ups for this site to pop windows out.");
        return !!w;
    }
    window.aeroPopOut = { open: popOut };
    setInterval(() => { document.querySelectorAll(".app-window").forEach(w => { const c = w.querySelector(".window-controls"); if (c && !c.querySelector(".pop-btn")) { const id = w.id.replace(/-window$/, ""), b = document.createElement("button"); b.type = "button"; b.className = "pop-btn"; b.title = "Pop out into its own window"; b.setAttribute("aria-label", `Pop out ${id}`); b.textContent = "↗"; b.onclick = ev => { ev.stopPropagation(); popOut(id); }; c.prepend(b); } }); }, 2500);

    /* ---------- Aqua Pet ---------- */
    const pet = document.createElement("div"); pet.id = "aqua-pet"; pet.setAttribute("aria-hidden", "true"); pet.hidden = true; document.body.appendChild(pet);
    const PETS = {
        fish: `<svg viewBox="0 0 64 40" width="56" height="35"><defs><linearGradient id="pf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff7a3c"/></linearGradient></defs><path d="M6 20 Q22 2 44 14 L60 4 L56 20 L60 36 L44 26 Q22 38 6 20Z" fill="url(#pf)" stroke="#fff" stroke-width="1.4"/><circle cx="16" cy="17" r="3.2" fill="#fff"/><circle cx="15.4" cy="17" r="1.5" fill="#123"/></svg>`,
        jelly: `<svg viewBox="0 0 48 64" width="44" height="58"><defs><radialGradient id="pj" cx=".5" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9fe6ff" stop-opacity=".7"/></radialGradient></defs><path d="M6 28 Q6 4 24 4 Q42 4 42 28Z" fill="url(#pj)" stroke="#fff" stroke-width="1.4"/><g stroke="#cdf4ff" stroke-width="2" fill="none" stroke-linecap="round"><path d="M12 28 q-4 10 0 18 t0 14"/><path d="M20 28 q-4 10 0 18 t0 14"/><path d="M28 28 q4 10 0 18 t0 14"/><path d="M36 28 q4 10 0 18 t0 14"/></g></svg>`
    };
    let px = innerWidth - 120, py = innerHeight - 200, pvx = 0, pvy = 0, tx = px, ty = py, wanderT = 0, praf = 0, cur = { x: innerWidth / 2, y: innerHeight / 2 }, lastFace = 1;
    addEventListener("pointermove", e => { cur = { x: e.clientX, y: e.clientY }; }, { passive: true });
    function petApply() {
        const kind = settings().pet ?? "fish";
        if (!PETS[kind] || quality() === "light" || reduced()) { pet.hidden = true; cancelAnimationFrame(praf); praf = 0; return; }
        if (pet.dataset.kind !== kind) { pet.innerHTML = PETS[kind]; pet.dataset.kind = kind; }
        pet.hidden = false; award("pet"); if (!praf) { praf = requestAnimationFrame(petFrame); }
    }
    function petFrame() {
        praf = requestAnimationFrame(petFrame);
        if (document.hidden || pet.hidden) return;
        wanderT -= 1 / 60;
        const near = Math.hypot(cur.x - px, cur.y - py);
        if (wanderT <= 0) { wanderT = 3 + Math.random() * 4; if (near > 160 && settings().petFollow !== false) { tx = cur.x - 70; ty = cur.y + 24; } else { tx = 60 + Math.random() * (innerWidth - 160); ty = 60 + Math.random() * (innerHeight - 200); } }
        pvx += (tx - px) * 0.0022; pvy += (ty - py) * 0.0022; pvx *= 0.96; pvy *= 0.96; px += pvx; py += pvy;
        if (Math.abs(pvx) > 0.15) lastFace = pvx > 0 ? 1 : -1;
        const bob = Math.sin(performance.now() / 380) * 4;
        pet.style.transform = `translate(${px.toFixed(1)}px,${(py + bob).toFixed(1)}px) scaleX(${pet.dataset.kind === "fish" ? lastFace * -1 : 1}) rotate(${clamp(pvy * 6, -25, 25).toFixed(1)}deg)`;
        if (Math.random() < 0.012) bubbleAt(px + 24, py);
    }
    function bubbleAt(x, y) { if (reduced()) return; const b = document.createElement("i"); b.className = "pet-bub"; b.style.left = `${x}px`; b.style.top = `${y}px`; document.body.appendChild(b); setTimeout(() => b.remove(), 1800); }
    addEventListener("aero:window-open", () => { if (pet.hidden) return; for (let i = 0; i < 6; i++) setTimeout(() => bubbleAt(px + 20 + Math.random() * 20, py + Math.random() * 10), i * 90); const w = openList().slice(-1)[0]; if (w) { const r = w.getBoundingClientRect(); tx = r.left + r.width / 2; ty = r.top - 30; wanderT = 3; } });
    window.aeroAquaPet = { set(kind) { setSetting("pet", kind); petApply(); }, kinds: () => Object.keys(PETS), pos: () => ({ x: Math.round(px), y: Math.round(py) }), active: () => !pet.hidden };

    /* ---------- icon packs, fonts, density ---------- */
    function applyLook() {
        const s = settings();
        root.dataset.iconpack = s.iconPack || "default"; root.dataset.uifont = s.uiFont || "segoe"; root.dataset.density = s.uiDensity || "cozy";
        if (!document.getElementById("icon-pack-svg")) {
            const v = document.createElementNS("http://www.w3.org/2000/svg", "svg"); v.id = "icon-pack-svg"; v.setAttribute("width", "0"); v.setAttribute("height", "0"); v.style.position = "absolute";
            v.innerHTML = `<filter id="ip-pixel"><feComponentTransfer><feFuncR type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncG type="discrete" tableValues="0 .25 .5 .75 1"/><feFuncB type="discrete" tableValues="0 .25 .5 .75 1"/></feComponentTransfer></filter>`;
            document.body.appendChild(v);
        }
    }
    window.aeroLook = { icons: p => { setSetting("iconPack", p); applyLook(); }, font: f => { setSetting("uiFont", f); applyLook(); }, density: d => { setSetting("uiDensity", d); applyLook(); }, state: () => ({ icons: root.dataset.iconpack, font: root.dataset.uifont, density: root.dataset.density }) };

    /* ---------- custom startup chime ---------- */
    window.aeroChime = {
        get: () => read("aeroChimeV1", null),
        set(c) { write("aeroChimeV1", c); award("chime"); },
        play(c = read("aeroChimeV1", null)) {
            if (!c?.notes?.length) return false;
            try { const A = window.AudioContext || window.webkitAudioContext, ctx = new A(), t0 = ctx.currentTime + 0.05; c.notes.forEach((m, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = c.wave || "sine"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(0.0001, t0 + i * 0.22); g.gain.exponentialRampToValueAtTime(0.18, t0 + i * 0.22 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.22 + 0.9); o.connect(g).connect(ctx.destination); o.start(t0 + i * 0.22); o.stop(t0 + i * 0.22 + 1); }); setTimeout(() => ctx.close(), 3000); return true; } catch { return false; }
        }
    };
    const loginBtn = () => document.getElementById("login-button");
    document.addEventListener("click", e => { if (e.target.closest?.("#login-button") && read("aeroChimeV1", null)?.use) window.aeroChime.play(); }, true);

    /* ---------- share links + backup ---------- */
    const SHARE_KEYS = ["theme", "wallpaper", "glassQuality", "soundTheme", "cursorPack", "cursorTrail", "iconPack", "uiFont", "uiDensity", "pet", "dayNight", "accent"];
    function shareCode() { const s = settings(), o = {}; SHARE_KEYS.forEach(k => { if (s[k] !== undefined && !(typeof s[k] === "string" && s[k].startsWith("data:"))) o[k] = s[k]; }); o.__ws = read("aeroWorkspacesV1", {}); o.__live = read("aeroLiveWallV1", null); o.__tile = read("aeroTileV1", false); return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
    function applyShare(code) {
        try { const o = JSON.parse(decodeURIComponent(escape(atob(code)))), s = {}; SHARE_KEYS.forEach(k => { if (o[k] !== undefined) s[k] = o[k]; }); write(SK, { ...settings(), ...s }); if (o.__ws) write("aeroWorkspacesV1", { ...read("aeroWorkspacesV1", {}), ...o.__ws }); if (o.__live) write("aeroLiveWallV1", o.__live); try { dispatchEvent(new StorageEvent("storage", { key: SK })); } catch { /* ignore */ } applyAll(); return true; } catch { return false; }
    }
    window.aeroShareDesktop = { code: shareCode, link() { award("share"); return `${location.origin}${location.pathname}#aero=${shareCode()}`; }, apply: applyShare };
    function checkShareHash() {
        const m = location.hash.match(/#aero=([A-Za-z0-9+/=_-]+)/); if (!m) return;
        history.replaceState(null, "", location.pathname + location.search);
        const d = document.createElement("div"); d.id = "share-ask"; d.innerHTML = `<div class="ql-card"><div class="ql-h"><b>Apply a shared desktop?</b></div><div class="ql-b"><p>Someone sent you a link with their theme, look and workspaces. Your files are not touched.</p><p><button type="button" id="sa-yes">Apply it</button> <button type="button" id="sa-no">No thanks</button></p></div></div>`;
        document.body.appendChild(d);
        $("#sa-yes", d).onclick = () => { applyShare(m[1]); d.remove(); notify("Shared desktop", "Applied."); };
        $("#sa-no", d).onclick = () => d.remove();
    }
    window.aeroDesktopBackup = {
        export() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^aero/i.test(k) || k.startsWith("__aero")) o[k] = localStorage.getItem(k); } award("backup"); return { aeroBackup: 1, at: new Date().toISOString(), keys: o }; },
        import(obj) { if (!obj || obj.aeroBackup !== 1 || typeof obj.keys !== "object") return false; Object.entries(obj.keys).forEach(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* full */ } }); return true; }
    };

    /* ---------- messages from apps ---------- */
    addEventListener("message", e => {
        if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
        const d = e.data;
        if (d.aero === "trophy") award(String(d.id));
        else if (d.aero === "glass-weather") { window.aeroRainGlass?.set(d.mode); if (d.mode === "rain" || d.mode === "storm") award("rain"); }
        else if (d.aero === "live-wall") window.aeroLiveWall.set(d.cfg);
        else if (d.aero === "look") { if (d.icons) window.aeroLook.icons(d.icons); if (d.font) window.aeroLook.font(d.font); if (d.density) window.aeroLook.density(d.density); }
        else if (d.aero === "chime") { window.aeroChime.set(d.chime); }
    });
    addEventListener("aero:window-open", () => { if (window.aeroTile?.on?.() && document.querySelectorAll(".app-window.tiled").length >= 4) award("tile4"); });
    setInterval(() => { if (document.querySelectorAll(".app-window.tiled").length >= 4) award("tile4"); if (window.aeroMission?.isOpen?.()) award("mission"); if (window.aeroRainGlass?.active?.() && window.aeroRainGlass.mode() !== "off") award("rain"); if ((settings().cursorPack || "default") !== "default") award("cursor"); if (window.aeroWorkspaces?.list?.().includes("SmokeWS") || Object.keys(read("aeroWorkspacesV1", {})).length > 3) award("ws"); }, 3000);

    /* ---------- palette + Run ---------- */
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql2, match) => {
        const out = [];
        if (match("quick look", "quicklook", "preview")) out.push({ k: "Files", t: "Quick Look: select a file in Explorer and press Space", s: "", go: () => window.openApplication?.("explorer") });
        if (match("undo", "reopen closed", "restore")) out.push({ k: "Windows", t: "Undo: reopen last closed window / restore deleted file", s: "Ctrl+Shift+T", go: undo });
        if (match("pet", "aqua pet", "fish", "jellyfish")) ["fish", "jelly", "off"].forEach(k => out.push({ k: "Pet", t: `Aqua Pet: ${k}`, s: "", go: () => window.aeroAquaPet.set(k) }));
        if (match("trophies", "achievements")) out.push({ k: "App", t: "Open Trophies", s: "", go: () => window.openApplication?.("trophies") });
        if (match("share desktop", "share link")) out.push({ k: "System", t: "Copy a share link for my desktop", s: "", go: () => { navigator.clipboard?.writeText(window.aeroShareDesktop.link()); notify("Share link copied", "Anyone who opens it can apply your look."); } });
        if (match("day night", "daylight", "time of day")) out.push({ k: "Glass", t: settings().dayNight ? "Day-night cycle: off" : "Day-night cycle: on", s: "", go: () => { setSetting("dayNight", !settings().dayNight); applyDayNight(); } });
        return out;
    });
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^pet\s+(fish|jelly|jellyfish|off)$/))) { window.aeroAquaPet.set(m[1] === "jellyfish" ? "jelly" : m[1]); return true; }
        if ((m = l.match(/^(?:quicklook|quick look|ql)\s+(.+)$/))) { if (!window.aeroQuickLook.openByName(m[1])) notify("Quick Look", `No file called "${m[1]}".`); return true; }
        if (l === "undo") { undo(); return true; }
        if ((m = l.match(/^(?:popout|pop out)\s+(.+)$/))) { const a = window.aeroApps?.resolve?.(m[1]); if (a) popOut(a.id || a); return true; }
        if ((m = l.match(/^stack\s+(\S+)\s+(?:with\s+|and\s+)?(\S+)$/))) { const a = window.aeroApps?.resolve?.(m[1]), b = window.aeroApps?.resolve?.(m[2]); if (a && b) stack(a.id || a, b.id || b); return true; }
        if ((m = l.match(/^(icons|iconpack)\s+(default|glass|flat|pixel)$/))) { window.aeroLook.icons(m[2]); return true; }
        if ((m = l.match(/^font\s+(segoe|rounded|mono)$/))) { window.aeroLook.font(m[1]); return true; }
        if ((m = l.match(/^density\s+(compact|cozy|large)$/))) { window.aeroLook.density(m[1]); return true; }
        if (l === "share" || l === "share desktop") { navigator.clipboard?.writeText(window.aeroShareDesktop.link()); notify("Share link copied", "Paste it to a friend."); return true; }
        if (l === "trophies" || l === "achievements") { window.openApplication?.("trophies"); return true; }
        if (/^(day night|daynight)( on)?$/.test(l)) { setSetting("dayNight", true); applyDayNight(); return true; }
        if (/^(day night|daynight) off$/.test(l)) { setSetting("dayNight", false); applyDayNight(); return true; }
        return prev ? prev(l) : false;
    };

    /* ---------- boot ---------- */
    function applyAll() { applyDayNight(); refract(); applyLook(); petApply(); liveStart(); }
    addEventListener("storage", e => { if (e.key === SK || e.key === "aeroLiveWallV1") applyAll(); });
    addEventListener("resize", () => { if (lw?.on) liveStart(); });
    function boot() { const A = window.aeroAssistant; if (A?.ask && !A.__v3) { const o = A.ask; A.ask = (...x) => { award("assistant"); return o.apply(A, x); }; A.__v3 = 1; } mountLayers(); document.body.appendChild(cond); applyAll(); condFrame(); setInterval(applyDayNight, 60000); checkShareHash(); }
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot); else boot();
})();
