/* ========================================
   AERO OS v2.6 - EXTRAS
   Mixer, now-playing glow, Aero Tube mini player, widgets board, snap layouts,
   window switcher, app context menus, user accounts, sync links, hotkey editor.
   ======================================== */
(() => {
    "use strict";
    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");
    if (!desktop || !taskbar) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1", MIXER_KEY = "aeroMixerV1", KEYS_KEY = "aeroHotkeysV1";
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
    const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const appsMap = () => (typeof applications !== "undefined" ? applications : {});
    const sound = n => window.aeroSound?.play?.(n);
    const frameWin = id => document.getElementById(`${id}-browser`)?.contentWindow;
    const tell = (id, msg) => { try { frameWin(id)?.postMessage(msg, location.origin); } catch { /* not loaded */ } };

    /* ---------- Flyout plumbing (outside click / Escape closes) ---------- */
    const panels = [];
    function panel(id, cls) { const p = make("div", `x-panel ${cls || ""}`); p.id = id; p.hidden = true; document.body.appendChild(p); panels.push(p); return p; }
    function closePanels(except) { panels.forEach(p => { if (p !== except) p.hidden = true; }); }
    document.addEventListener("pointerdown", e => { if (!e.target.closest(".x-panel, #mixer-button, #snap-flyout")) closePanels(); }, true);
    document.addEventListener("keydown", e => { if (e.key === "Escape") closePanels(); });

    /* ---------- Sound mixer ---------- */
    const mixerBtn = make("button", "", "🔊"); mixerBtn.id = "mixer-button"; mixerBtn.title = "Volume mixer"; mixerBtn.setAttribute("aria-label", "Volume mixer");
    const tray = document.getElementById("system-tray"); taskbar.insertBefore(mixerBtn, tray);
    const mixPanel = panel("mixer-panel", "x-bottom");
    function mixState() { const s = read(SETTINGS_KEY, {}), m = read(MIXER_KEY, {}); return { system: s.sounds === false ? 0 : (s.soundVolume ?? 50), media: Math.round((read("aeroMediaVolume", 0.7) || 0) * 100), tube: Math.round((m.tube ?? 1) * 100), radio: Math.round((m.radio ?? 1) * 100), ambient: Math.round((m.ambient ?? 0) * 100) }; }
    function drawMixer() {
        const st = mixState(); mixPanel.replaceChildren(make("h4", "", "Volume mixer"));
        [["system", "System sounds", "🔔"], ["media", "Media Player", "🎵"], ["tube", "Aero Tube", "▶️"], ["radio", "Aero Radio", "📻"], ["ambient", "Ambience", "🌿"]].forEach(([k, label, icon]) => {
            const row = make("label", "mix-row", `<span>${icon} ${label}</span><input type="range" min="0" max="100" value="${st[k]}" aria-label="${label} volume"><b>${st[k]}</b>`);
            const slider = row.querySelector("input"), out = row.querySelector("b");
            slider.addEventListener("input", () => {
                const v = +slider.value; out.textContent = v;
                if (k === "system") { const s = read(SETTINGS_KEY, {}); s.soundVolume = v; s.sounds = v > 0 ? s.sounds !== false || true : s.sounds; write(SETTINGS_KEY, s); }
                else if (k === "media") { write("aeroMediaVolume", v / 100); tell("media-player", { aero: "mixer" }); }
                else { const m = read(MIXER_KEY, {}); m[k] = v / 100; write(MIXER_KEY, m); if (k === "ambient") window.aeroAlive?.ambience.update(); else tell(k, { aero: "mixer" }); }
                mixerBtn.textContent = v === 0 && k === "system" ? "🔇" : "🔊";
            });
            slider.addEventListener("change", () => { if (k === "system") sound("bloop"); });
            mixPanel.appendChild(row);
        });
    }
    function placeBottom(p, anchor) { p.hidden = false; const r = anchor.getBoundingClientRect(), w = p.offsetWidth; p.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`; p.style.bottom = `${innerHeight - r.top + 10}px`; }
    mixerBtn.addEventListener("click", () => { if (!mixPanel.hidden) { mixPanel.hidden = true; return; } closePanels(mixPanel); drawMixer(); placeBottom(mixPanel, mixerBtn); });

    /* ---------- Now playing glow and Aero Tube mini player ---------- */
    const playing = new Set();
    function setPlaying(src, on) { on ? playing.add(src) : playing.delete(src); document.documentElement.toggleAttribute("data-playing", playing.size > 0); document.getElementById(`${src}-task`)?.classList.toggle("is-playing", on); }
    function mini(on) {
        const w = document.getElementById("tube-window"); if (!w) return;
        w.classList.toggle("tube-mini", on); if (on) { w.classList.remove("maximised"); window.bringToFront?.("tube"); }
        tell("tube", { aero: "mini-state", on });
    }
    window.addEventListener("message", e => {
        if (e.origin !== location.origin || !e.data || typeof e.data !== "object") return;
        const d = e.data;
        if (d.aero === "now-playing") setPlaying(String(d.source), !!d.playing);
        else if (d.aero === "tube-mini") mini(!!d.on);
        else if (d.aero === "ctx") ctxFromFrame(e, d);
    });
    window.addEventListener("aero:window-close", e => { if (e.detail === "tube") { setPlaying("tube", false); mini(false); } if (e.detail === "radio") setPlaying("radio", false); });

    /* ---------- Context menus (shell + apps via postMessage) ---------- */
    const cm = make("div", "x-ctx"); cm.id = "x-ctx"; cm.hidden = true; cm.setAttribute("role", "menu"); document.body.appendChild(cm);
    let cmDone = null;
    function showCtx(x, y, items, done) {
        cm.replaceChildren(); cmDone = done;
        items.forEach(it => {
            if (it === "-") { cm.appendChild(make("hr")); return; }
            const b = make("button", "", esc(it.label)); b.setAttribute("role", "menuitem"); b.disabled = !!it.disabled;
            b.addEventListener("click", () => { hideCtx(); done?.(it.id); });
            cm.appendChild(b);
        });
        cm.hidden = false; const w = cm.offsetWidth, h = cm.offsetHeight;
        cm.style.left = `${Math.max(4, Math.min(innerWidth - w - 4, x))}px`; cm.style.top = `${Math.max(4, Math.min(innerHeight - h - 4, y))}px`;
        cm.querySelector("button:not(:disabled)")?.focus();
    }
    function hideCtx() { cm.hidden = true; cmDone = null; }
    document.addEventListener("pointerdown", e => { if (!cm.hidden && !cm.contains(e.target)) hideCtx(); }, true);
    document.addEventListener("keydown", e => { if (e.key === "Escape") hideCtx(); });
    function ctxFromFrame(e, d) {
        const iframe = [...document.querySelectorAll("iframe")].find(f => f.contentWindow === e.source); if (!iframe) return;
        const r = iframe.getBoundingClientRect(), items = (Array.isArray(d.items) ? d.items : []).slice(0, 14).map(i => i === "-" ? "-" : { id: String(i.id).slice(0, 30), label: String(i.label).slice(0, 40), disabled: !!i.disabled });
        showCtx(r.left + (+d.x || 0), r.top + (+d.y || 0), items, id => { try { e.source.postMessage({ aero: "ctx-pick", id, token: d.token }, location.origin); } catch { /* frame gone */ } });
    }
    window.aeroCtx = { show: showCtx, hide: hideCtx };

    /* ---------- Widgets board ---------- */
    const board = panel("widgets-board", "x-board");
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
    function drawBoard() {
        board.replaceChildren(make("h3", "", "Widgets"));
        // Weather
        const w = window.aeroWeather;
        const wc = make("section", "wd", w ? `<h4>Weather</h4><div class="big">${esc(w.temp ?? "")}</div><div>${esc(w.label || "")} ${esc(w.text || "")}</div>` : `<h4>Weather</h4><p>Open the Weather app and pick a city.</p><button class="x-btn">Open Weather</button>`);
        wc.querySelector("button")?.addEventListener("click", () => { closePanels(); window.aeroApps?.open("weather"); }); board.appendChild(wc);
        // Calendar
        const evs = read("aeroEventsV1", []).filter(e => e.date >= today()).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))).slice(0, 3);
        const cc = make("section", "wd", "<h4>Coming up</h4>" + (evs.length ? evs.map(e => `<div class="ev"><b>${esc(e.title)}</b><small>${esc(e.date === today() ? "Today" : e.date)} ${esc(e.time || "")}</small></div>`).join("") : "<p>Nothing scheduled.</p>") + '<button class="x-btn">Open Calendar</button>');
        cc.querySelector("button").addEventListener("click", () => { closePanels(); window.aeroApps?.open("calendar"); }); board.appendChild(cc);
        // To-do
        let todo = read("aeroTodoV1", []); const tc = make("section", "wd", "<h4>To-do</h4>"); const ul = make("ul"); tc.appendChild(ul);
        const saveT = () => write("aeroTodoV1", todo);
        todo.filter(t => !t.done).slice(0, 5).forEach(t => { const li = make("li", "", `<label><input type="checkbox"> ${esc(t.text)}</label>`); li.querySelector("input").addEventListener("change", () => { t.done = true; saveT(); drawBoard(); }); ul.appendChild(li); });
        if (!ul.children.length) ul.appendChild(make("li", "", "<i>All done.</i>"));
        const f = make("form", "", '<input placeholder="Add a task" maxlength="80" aria-label="Add a task">'); f.addEventListener("submit", e => { e.preventDefault(); const v = f.firstChild.value.trim(); if (!v) return; todo = read("aeroTodoV1", []); todo.push({ id: Date.now(), text: v, done: false }); saveT(); drawBoard(); }); tc.appendChild(f); board.appendChild(tc);
        // Sticky notes
        const sc = make("section", "wd", '<h4>Sticky notes</h4><button class="x-btn">＋ New sticky note</button>'); sc.querySelector("button").addEventListener("click", () => { closePanels(); window.aeroSticky?.create?.(); }); board.appendChild(sc);
    }
    function toggleBoard(force) { const show = force ?? board.hidden; closePanels(show ? board : null); if (show) { drawBoard(); board.hidden = false; sound("bloop"); board.querySelector("input,button")?.focus(); } else board.hidden = true; }
    window.addEventListener("aero:weather", () => { if (!board.hidden) drawBoard(); });
    window.aeroWidgets = { toggle: toggleBoard };

    /* ---------- Snap layouts ---------- */
    const snapFly = make("div", ""); snapFly.id = "snap-flyout"; snapFly.hidden = true; document.body.appendChild(snapFly);
    const LAYOUTS = [
        { name: "Halves", cells: [[0, 0, .5, 1], [.5, 0, .5, 1]] },
        { name: "Thirds", cells: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
        { name: "Main + side", cells: [[0, 0, .66, 1], [.66, 0, .34, 1]] },
        { name: "Quarters", cells: [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]] }
    ];
    let snapTarget = null, snapTimer = 0;
    function area() { const d = desktop.getBoundingClientRect(), t = taskbar.getBoundingClientRect(); return { l: d.left, t: d.top, w: d.width, h: Math.max(200, t.top - d.top) }; }
    function openSnap(btn, id) {
        snapTarget = id; snapFly.replaceChildren();
        LAYOUTS.forEach(lay => {
            const box = make("div", "lay"); box.title = lay.name;
            lay.cells.forEach((c, i) => { const cell = make("button", "cell"); cell.style.cssText = `left:${c[0] * 100}%;top:${c[1] * 100}%;width:${c[2] * 100}%;height:${c[3] * 100}%`; cell.setAttribute("aria-label", `${lay.name}, zone ${i + 1}`);
                cell.addEventListener("click", () => { applySnap(id, c); snapFly.hidden = true; }); box.appendChild(cell); });
            snapFly.appendChild(box);
        });
        const r = btn.getBoundingClientRect(); snapFly.hidden = false; snapFly.style.left = `${Math.max(6, Math.min(innerWidth - snapFly.offsetWidth - 6, r.left - snapFly.offsetWidth / 2))}px`; snapFly.style.top = `${r.bottom + 6}px`;
    }
    function applySnap(id, c) {
        const app = appsMap()[id], w = document.getElementById(`${id}-window`); if (!w) return;
        if (w.classList.contains("maximised")) window.maximiseApplication?.(id);
        w.classList.remove("snap-left", "snap-right"); if (app) app.snapZone = null;
        const a = area(), g = 6;
        w.style.left = `${a.l + c[0] * a.w + g}px`; w.style.top = `${a.t + c[1] * a.h + g}px`; w.style.width = `${c[2] * a.w - g * 2}px`; w.style.height = `${c[3] * a.h - g * 2}px`;
        window.bringToFront?.(id); sound("bloop");
    }
    window.aeroSnapLayout = applySnap;
    document.addEventListener("mouseover", e => {
        const b = e.target.closest?.('.window-controls button[id$="-maximise"]'); if (!b) return;
        clearTimeout(snapTimer); snapTimer = setTimeout(() => openSnap(b, b.id.replace(/-maximise$/, "")), 650);
    });
    document.addEventListener("mouseout", e => {
        if (!e.target.closest?.('.window-controls button[id$="-maximise"]')) return;
        clearTimeout(snapTimer);
        setTimeout(() => { if (!snapFly.hidden && !snapFly.matches(":hover") && !document.querySelector('.window-controls button[id$="-maximise"]:hover')) snapFly.hidden = true; }, 700);
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") snapFly.hidden = true; });
    document.addEventListener("pointerdown", e => { if (!e.target.closest("#snap-flyout")) snapFly.hidden = true; clearTimeout(snapTimer); }, true);
    snapFly.addEventListener("mouseleave", () => { setTimeout(() => { if (!snapFly.matches(":hover")) snapFly.hidden = true; }, 250); });


    /* ---------- Live thumbnails: apps draw a picture of themselves on request ---------- */
    const thumbCache = {}, thumbWait = {};
    let thumbSeq = 0;
    window.addEventListener("message", e => {
        if (e.origin !== location.origin || e.data?.aero !== "snapshot" || !thumbWait[e.data.id]) return;
        thumbWait[e.data.id](e.data.url); delete thumbWait[e.data.id];
    });
    function thumb(appId) {
        const hit = thumbCache[appId]; if (hit && Date.now() - hit.t < 2500) return Promise.resolve(hit.url);
        const frame = document.getElementById(`${appId}-browser`);
        if (!frame?.contentWindow || document.getElementById(`${appId}-window`)?.style.display === "none") return Promise.resolve(hit?.url || null);
        return new Promise(resolve => {
            const id = ++thumbSeq; const done = url => { if (url) thumbCache[appId] = { url, t: Date.now() }; resolve(url || hit?.url || null); };
            thumbWait[id] = done; setTimeout(() => { if (thumbWait[id]) { delete thumbWait[id]; done(null); } }, 1500);
            try { frame.contentWindow.postMessage({ aero: "snapshot-request", id, width: 320 }, location.origin); } catch { done(null); }
        });
    }
    window.aeroThumbs = { get: thumb };

    // Taskbar hover preview
    const prev = make("div", ""); prev.id = "task-preview"; prev.hidden = true; document.body.appendChild(prev);
    let prevTimer = 0, prevFor = "";
    function showPreview(btn, appId) {
        const title = btn.textContent.trim() || appId; prevFor = appId;
        prev.innerHTML = `<div class="tp-title">${esc(title)}</div><div class="tp-pic"><i>Loading…</i></div>`; prev.hidden = false;
        const r = btn.getBoundingClientRect(); prev.style.left = `${Math.max(6, Math.min(innerWidth - 346, r.left + r.width / 2 - 170))}px`; prev.style.bottom = `${innerHeight - r.top + 8}px`;
        thumb(appId).then(url => { if (prevFor !== appId || prev.hidden) return; const pic = prev.querySelector(".tp-pic"); if (!pic) return; pic.replaceChildren(); if (url) { const im = new Image(); im.src = url; im.alt = ""; pic.appendChild(im); } else pic.innerHTML = "<i>No preview</i>"; });
    }
    document.addEventListener("mouseover", e => {
        const btn = e.target.closest?.(".taskbar-app"); if (!btn || !btn.id.endsWith("-task")) return;
        clearTimeout(prevTimer); const appId = btn.id.replace(/-task$/, ""); prevTimer = setTimeout(() => showPreview(btn, appId), 350);
    });
    document.addEventListener("mouseout", e => { if (e.target.closest?.(".taskbar-app, #task-preview")) { clearTimeout(prevTimer); prevTimer = setTimeout(() => { if (!prev.matches(":hover")) prev.hidden = true; }, 250); } });
    prev.addEventListener("mouseleave", () => { prev.hidden = true; });
    prev.addEventListener("click", () => { prev.hidden = true; window.openApplication?.(prevFor); window.bringToFront?.(prevFor); });
    document.addEventListener("pointerdown", () => { prev.hidden = true; clearTimeout(prevTimer); }, true);

    /* ---------- Window switcher (Ctrl+Alt+Tab) ---------- */
    const sw = make("div", ""); sw.id = "x-switcher"; sw.hidden = true; sw.setAttribute("role", "dialog"); sw.setAttribute("aria-label", "Switch windows"); document.body.appendChild(sw);
    let swList = [], swIdx = 0;
    function openWins() { return Object.values(appsMap()).filter(a => a.isOpen && a.window && !a.window.classList.contains("vd-hidden")); }
    function drawSw() {
        sw.replaceChildren(); swList.forEach((a, i) => {
            const title = a.window.querySelector(".window-titlebar span")?.textContent?.trim() || a.id;
            const icon = a.task?.children?.[0]?.textContent || "🗔";
            const c = make("button", "sw-card" + (i === swIdx ? " on" : ""), `<span class="sw-ico">${esc(icon)}</span><b>${esc(title)}</b><small>${a.window.classList.contains("maximised") ? "Maximised" : a.window.style.display === "none" ? "Minimised" : "Open"}</small>`);
            c.addEventListener("click", () => pick(i)); sw.appendChild(c);
            thumb(a.id).then(url => { if (url && !sw.hidden) { c.style.backgroundImage = `linear-gradient(rgba(10,45,75,0),rgba(10,45,75,.85)), url(${url})`; c.classList.add("has-pic"); } });
        });
    }
    function pick(i) { const a = swList[i]; sw.hidden = true; if (!a) return; if (a.window.style.display === "none") window.openApplication?.(a.id); window.bringToFront?.(a.id); sound("bloop"); }
    function openSw(dir) {
        if (desktop.inert) return; swList = openWins(); if (!swList.length) return;
        if (sw.hidden) { swIdx = swList.findIndex(a => a.window.classList.contains("is-active")); swIdx = (swIdx + dir + swList.length) % swList.length; sw.hidden = false; }
        else swIdx = (swIdx + dir + swList.length) % swList.length;
        drawSw();
    }
    document.addEventListener("keydown", e => {
        if (sw.hidden) return;
        if (e.key === "Escape") { sw.hidden = true; e.preventDefault(); }
        else if (e.key === "Enter") { e.preventDefault(); pick(swIdx); }
        else if (e.key === "Tab" || e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopImmediatePropagation(); openSw(e.shiftKey || e.key === "ArrowLeft" ? -1 : 1); }
    }, true);
    document.addEventListener("pointerdown", e => { if (!e.target.closest("#x-switcher")) sw.hidden = true; }, true);

    /* ---------- Hotkeys (with an editor) ---------- */
    const ACTIONS = [
        { id: "run", label: "Run box", def: "Ctrl+Alt+R", run: () => window.aeroRun?.open?.(), native: true },
        { id: "snip", label: "Screenshot", def: "Ctrl+Alt+S", run: () => window.aeroSnip?.take?.(), native: true },
        { id: "flip", label: "Flip 3D", def: "Alt+Q", run: () => document.getElementById("flip3d-button")?.click(), native: true },
        { id: "showdesk", label: "Show desktop", def: "Alt+D", run: () => document.getElementById("show-desktop")?.click(), native: true },
        { id: "taskmgr", label: "Task Manager", def: "Ctrl+Shift+Escape", run: () => window.aeroApps?.open("taskmgr"), native: true },
        { id: "keys", label: "Shortcut sheet", def: "F1", run: () => window.aeroShortcuts?.toggle?.(), native: true },
        { id: "widgets", label: "Widgets board", def: "Ctrl+Alt+W", run: () => toggleBoard() },
        { id: "switch", label: "Switch windows", def: "Ctrl+Alt+Tab", run: () => openSw(1) },
        { id: "lock", label: "Lock", def: "Ctrl+Alt+L", run: () => window.aeroSystem?.lock?.() },
        { id: "sticky", label: "New sticky note", def: "Ctrl+Alt+N", run: () => window.aeroSticky?.create?.() },
        { id: "palette", label: "Command palette", def: "Ctrl+K", run: () => window.aeroPalette?.open() },
        { id: "clip", label: "Clipboard history", def: "Ctrl+Alt+V", run: () => window.aeroClipboard?.open() },
        { id: "mixer", label: "Volume mixer", def: "", run: () => mixerBtn.click() }
    ];
    function combo(e) {
        if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) return "";
        let k = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key;
        return [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.metaKey && "Meta", k].filter(Boolean).join("+");
    }
    let custom = read(KEYS_KEY, {});
    window.addEventListener("storage", e => { if (e.key === KEYS_KEY) custom = read(KEYS_KEY, {}); });
    window.addEventListener("keydown", e => {
        if (editing || e.isComposing) return;
        const c = combo(e); if (!c) return;
        const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
        if (!inField || e.ctrlKey || e.altKey || e.metaKey) {
            // 1) a remapped default must stop working on its old combo
            for (const a of ACTIONS) { const mine = custom[a.id]; if (mine !== undefined && a.def && mine !== a.def && c === a.def && !ACTIONS.some(o => o !== a && (custom[o.id] ?? o.def) === c)) { e.preventDefault(); e.stopImmediatePropagation(); return; } }
            // 2) run whatever is bound to this combo (native defaults are left to their own handlers)
            const hit = ACTIONS.find(a => { const eff = custom[a.id] ?? a.def; return eff === c && (!a.native || (custom[a.id] !== undefined && custom[a.id] !== a.def)); });
            if (hit && !desktop.inert) { e.preventDefault(); e.stopImmediatePropagation(); hit.run(); }
        }
    }, true);
    let editing = false;
    function openKeys() {
        const veil = make("div", "x-veil"); const box = make("div", "x-dialog", "<h3>Keyboard shortcuts</h3><p>Click a key box, then press the new combination. Press Escape to cancel, Backspace to clear.</p>");
        const tbl = make("div", "kb-table"); box.appendChild(tbl);
        const draw = () => { tbl.replaceChildren(); ACTIONS.forEach(a => {
            const eff = custom[a.id] ?? a.def; const row = make("div", "kb-row", `<span>${esc(a.label)}</span>`); const btn = make("button", "kb-key", esc(eff || "None"));
            btn.addEventListener("click", () => { editing = true; btn.textContent = "Press keys..."; const h = ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.key === "Escape") { done(); return; } if (ev.key === "Backspace") { custom[a.id] = ""; done(true); return; } const c = combo(ev); if (!c) return;
                const clash = ACTIONS.find(o => o !== a && (custom[o.id] ?? o.def) === c); if (clash) { btn.textContent = `Used by ${clash.label}`; return; } custom[a.id] = c; done(true); };
                const done = save => { document.removeEventListener("keydown", h, true); editing = false; if (save) write(KEYS_KEY, custom); draw(); }; document.addEventListener("keydown", h, true); });
            row.appendChild(btn); tbl.appendChild(row); }); };
        draw();
        const bar = make("div", "x-actions"); const reset = make("button", "x-btn", "Reset all"); reset.addEventListener("click", () => { custom = {}; write(KEYS_KEY, custom); draw(); }); const close = make("button", "x-btn go", "Done"); close.addEventListener("click", () => veil.remove());
        bar.append(reset, close); box.appendChild(bar); veil.appendChild(box); veil.addEventListener("pointerdown", e => { if (e.target === veil) veil.remove(); }); document.body.appendChild(veil); close.focus();
    }
    // Which key presses inside an app window should be handed to the shell
    function handles(e) {
        const c = combo(e); if (!c) return false;
        if (ACTIONS.some(a => a.def === c || (custom[a.id] ?? a.def) === c)) return true;
        return (e.ctrlKey && e.altKey && (/^Arrow/.test(e.key) || /^[1-3!@#rR]$/.test(e.key))) || (e.metaKey && e.key.toLowerCase() === "r");
    }
    window.aeroKeys = { handles, open: openKeys, actions: () => ACTIONS.map(a => ({ id: a.id, label: a.label, combo: custom[a.id] ?? a.def })) };

    /* ---------- User accounts on the lock screen ---------- */
    const P = window.__aeroProfile;
    const loginPanel = document.querySelector("#login-screen .login-panel");
    if (P && loginPanel) {
        const h2 = loginPanel.querySelector("h2"); if (!P.isDefault) h2.textContent = P.name;
        const row = make("div", "profile-row"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Switch user");
        const draw = () => { row.replaceChildren(); P.list().forEach(n => { const b = make("button", "profile-chip" + (n === P.name ? " on" : ""), `<span>👤</span>${esc(n === "default" ? "Mikey0000" : n)}`); b.type = "button"; b.addEventListener("click", () => { if (n !== P.name) P.switchTo(n); });
            if (n !== "default") b.addEventListener("contextmenu", e => { e.preventDefault(); if (confirm(`Delete user ${n} and all of their files and settings?`)) { P.remove(n); if (n === P.name) location.reload(); else draw(); } }); row.appendChild(b); });
            const add = make("button", "profile-chip add", "＋ New user"); add.type = "button"; add.addEventListener("click", () => { const n = prompt("Name for the new user"); if (!n) return; const made = P.add(n); if (made) P.switchTo(made); else alert("Pick a different name (letters, numbers, spaces)."); }); row.appendChild(add); };
        draw(); loginPanel.insertBefore(row, loginPanel.querySelector("#login-button"));
    }
    window.aeroUsers = { current: () => P?.name || "default", open: () => window.aeroSystem?.lock?.() };

    /* ---------- Sync link (no cloud: the data travels inside the link) ---------- */
    const SKIP = /^(aeroFileSystemV1|aeroWeatherCacheV1|aeroNotifHistoryV1|aeroRunHistoryV1|aeroActiveProfile|aeroProfileList|aeroInstalledV1)$/;
    const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    async function pipe(bytes, Stream) { const s = new Blob([bytes]).stream().pipeThrough(new Stream("gzip")); return new Uint8Array(await new Response(s).arrayBuffer()); }
    async function syncLink() {
        const data = {}; (P ? P.keys() : Object.keys(localStorage)).forEach(k => { if (k.startsWith("aero") && !SKIP.test(k)) data[k] = localStorage.getItem(k); });
        const gz = await pipe(new TextEncoder().encode(JSON.stringify(data)), CompressionStream);
        return { url: `${location.origin}${location.pathname}#sync=${b64(gz)}`, keys: Object.keys(data).length };
    }
    async function applySync(token) {
        const data = JSON.parse(new TextDecoder().decode(await pipe(unb64(token), DecompressionStream)));
        Object.entries(data).forEach(([k, v]) => { if (k.startsWith("aero") && !SKIP.test(k) && typeof v === "string") localStorage.setItem(k, v); });
        history.replaceState(null, "", location.pathname + location.search); location.reload();
    }
    window.aeroSync = {
        async copy() {
            try { const { url, keys } = await syncLink(); const tooBig = url.length > 60000;
                try { await navigator.clipboard.writeText(url); } catch { prompt("Copy this link:", url); }
                window.aeroNotify?.("Sync link copied", tooBig ? `Link is ${Math.round(url.length / 1000)} KB; some chat apps may cut it. Use Backup for big desktops.` : `${keys} items packed. Open it on another browser to copy this desktop. Files stay behind (use Backup).`); return url;
            } catch { window.aeroNotify?.("Sync failed", "This browser cannot pack the link."); }
        }
    };
    if (/^#sync=/.test(location.hash)) {
        const token = location.hash.slice(6);
        const go = async () => { const ok = await (window.aeroUAC?.ask?.({ title: "Copy desktop from a link?", program: "Sync link", text: "This will replace your settings, notes, calendar and other data on this device with the data in the link. Your files are not changed.", yes: "Replace", no: "Cancel" }) ?? Promise.resolve(confirm("Replace this desktop with the linked one?")));
            if (ok) applySync(token).catch(() => window.aeroNotify?.("Sync failed", "The link looks damaged.")); else history.replaceState(null, "", location.pathname + location.search); };
        const wait = setInterval(() => { if (!desktop.inert) { clearInterval(wait); go(); } }, 600);
    }

    /* ---------- Run box words ---------- */
    const addIcons = () => { try { localStorage.setItem("aeroDesktopAppsV1", "1"); } catch { /* ignore */ } location.reload(); };
    window.aeroAddDesktopIcons = addIcons;
    const words = { icons: addIcons, "add icons": addIcons, hotkeys: openKeys, keyboard: openKeys, widgets: () => toggleBoard(true), mixer: () => mixerBtn.click(), sync: () => window.aeroSync.copy(), switch: () => openSw(1) };
    window.aeroRunExtra = l => { if (window.aeroRunExtra2?.(l) || window.aeroRunExtra3?.(l)) return true; if (!words[l]) return false; setTimeout(words[l], 120); return true; };
})();
