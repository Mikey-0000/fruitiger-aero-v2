/* AERO OS shell extras: command palette, window tab groups, clipboard history, dock magnify, Start search */
(() => {
    "use strict";
    const $ = (s, r = document) => r.querySelector(s);
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const SET_KEY = "aeroSystemSettingsV1";

    /* ================= Command palette ================= */
    const pal = document.createElement("div");
    pal.id = "palette"; pal.hidden = true;
    pal.innerHTML = `<div class="pal-box" role="dialog" aria-label="Command palette"><input id="pal-in" type="text" placeholder="Search apps, files, notes, settings… or type a calculation" autocomplete="off" spellcheck="false"><div id="pal-list" role="listbox"></div><div class="pal-foot">↑↓ choose · Enter open · Esc close</div></div>`;
    document.body.appendChild(pal);
    const pin = $("#pal-in", pal), plist = $("#pal-list", pal);
    let items = [], sel = 0;

    function calc(q) {
        if (!/^[\d\s+\-*/%().,^]+$/.test(q) || !/[+\-*/%^]/.test(q) || !/\d/.test(q)) return null;
        try { const v = Function(`"use strict";return (${q.replace(/\^/g, "**").replace(/,/g, ".")})`)(); return typeof v === "number" && isFinite(v) ? Math.round(v * 1e10) / 1e10 : null; } catch { return null; }
    }
    const SETTINGS = [
        ["Personalisation", "personalisation"], ["Effects", "effects"], ["Date and time", "datetime"]
    ];
    const THEMES = ["aqua", "meadow", "sunset", "night", "sakura", "winter", "cyberpunk", "vaporwave"];
    const ACT = [
        ["Lock the screen", () => window.aeroSystem?.lock?.(), "lock"], ["Show Flip 3D", () => document.getElementById("flip3d-button")?.click(), "flip 3d windows"],
        ["Take a screenshot", () => window.aeroSnip?.take?.(), "screenshot snip"], ["Open the widgets board", () => window.aeroWidgets?.toggle?.() || window.aeroKeys?.actions && document.dispatchEvent(new Event("aero-widgets")), "widgets gadgets"],
        ["Clipboard history", () => openClip(), "clipboard paste history"], ["New sticky note", () => window.aeroSticky?.create?.(), "sticky note"],
        ["Show desktop", () => document.getElementById("show-desktop")?.click(), "show desktop"]
    ];

    function gather(q) {
        const ql = q.toLowerCase().trim(), out = [];
        const match = (...t) => !ql || t.join(" ").toLowerCase().includes(ql);
        const c = calc(q); if (c !== null) out.push({ k: "Calc", t: `${q} = ${c}`, s: "Press Enter to copy the result", go: () => { navigator.clipboard?.writeText(String(c)).catch(() => {}); window.aeroNotify?.("Copied", String(c)); } });
        (window.aeroApps?.list?.() || []).forEach(a => { if (match(a.title, a.id)) out.push({ k: a.open ? "Open app" : "App", t: a.title, s: a.open ? "Running" : "Launch", go: () => window.openApplication?.(a.id) }); });
        ACT.forEach(([t, f, kw]) => { if (match(t, kw)) out.push({ k: "Action", t, s: "", go: f }); });
        SETTINGS.forEach(([t, p]) => { if (match("settings", t)) out.push({ k: "Settings", t: `Settings: ${t}`, s: "", go: () => window.aeroGlam?.openSettingsPage?.(p) }); });
        THEMES.forEach(t => { if (match("theme", t)) out.push({ k: "Theme", t: `Theme: ${t}`, s: "Switch the look of the desktop", go: () => window.aeroRun?.execute?.(`theme ${t}`) }); });
        if (ql.length > 1) {
            const fs = read("aeroFileSystemV1", []);
            (Array.isArray(fs) ? fs : []).filter(f => f && f.name && !["folder", "drive"].includes(f.type) && f.name.toLowerCase().includes(ql)).slice(0, 8).forEach(f => out.push({ k: "File", t: f.name, s: f.type, go: () => openFile(f) }));
            (Array.isArray(fs) ? fs : []).filter(f => f && f.type === "text" && !f.name.toLowerCase().includes(ql) && String(f.content || "").toLowerCase().includes(ql)).slice(0, 4).forEach(f => out.push({ k: "In file", t: f.name, s: snippet(f.content, ql), go: () => openFile(f) }));
            (read("aeroNotebookV1", {}).notes || []).filter(n => `${n.title} ${n.body}`.toLowerCase().includes(ql)).slice(0, 5).forEach(n => out.push({ k: "Note", t: n.title || "Untitled", s: snippet(n.body, ql), go: () => window.openApplication?.("notes") }));
            read("aeroEventsV1", []).filter(e => e.title && e.title.toLowerCase().includes(ql)).slice(0, 4).forEach(e => out.push({ k: "Event", t: e.title, s: `${e.date || ""} ${e.time || ""}`, go: () => window.openApplication?.("calendar") }));
            read("aeroContactsV1", []).filter(p => `${p.name} ${p.email}`.toLowerCase().includes(ql)).slice(0, 4).forEach(p => out.push({ k: "Contact", t: p.name || p.email, s: p.email || "", go: () => window.openApplication?.("contacts") }));
        }
        (window.aeroPaletteExtra || []).forEach(f => { try { out.push(...(f(q, ql, match) || [])); } catch { /* ignore */ } });
        return out.slice(0, 40);
    }
    const snippet = (t, q) => { t = String(t || "").replace(/\s+/g, " "); const i = t.toLowerCase().indexOf(q); return (i > 30 ? "…" : "") + t.slice(Math.max(0, i - 30), i + 60); };
    function openFile(f) {
        const A = window.aeroApps; if (!A) return;
        if (f.type === "image") A.open("photos", { fileId: f.id });
        else if (f.type === "audio") A.open("media-player", { fileId: f.id });
        else A.open("viewer", { fileId: f.id });
    }
    function paint() {
        items = gather(pin.value); sel = Math.min(sel, Math.max(0, items.length - 1));
        plist.innerHTML = items.length ? items.map((it, i) => `<div class="pal-row${i === sel ? " on" : ""}" role="option" data-i="${i}"><span class="pal-k">${esc(it.k)}</span><b>${esc(it.t)}</b><em>${esc(it.s || "")}</em></div>`).join("") : `<div class="pal-empty">Nothing found</div>`;
        plist.querySelector(".on")?.scrollIntoView({ block: "nearest" });
    }
    function openPal(prefill = "") { pal.hidden = false; pin.value = prefill; sel = 0; paint(); pin.focus(); pin.select(); }
    function closePal() { pal.hidden = true; }
    function pick(i) { const it = items[i]; if (!it) return; closePal(); setTimeout(() => { try { it.go(); } catch (e) { console.warn(e); } }, 30); }
    pin.addEventListener("input", () => { sel = 0; paint(); });
    pin.addEventListener("keydown", e => {
        if (e.key === "ArrowDown") { sel = Math.min(items.length - 1, sel + 1); paint(); e.preventDefault(); }
        else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); paint(); e.preventDefault(); }
        else if (e.key === "Enter") pick(sel);
        else if (e.key === "Escape") closePal();
    });
    plist.addEventListener("click", e => { const r = e.target.closest(".pal-row"); if (r) pick(+r.dataset.i); });
    pal.addEventListener("pointerdown", e => { if (e.target === pal) closePal(); });
    window.aeroPalette = { open: openPal, close: closePal, search: gather };

    /* ================= Clipboard history ================= */
    const CLIP_KEY = "aeroClipV1";
    let clips = read(CLIP_KEY, []); if (!Array.isArray(clips)) clips = [];
    const cp = document.createElement("div"); cp.id = "clip-panel"; cp.hidden = true; document.body.appendChild(cp);
    function addClip(t) {
        t = String(t || "").trim(); if (!t) return; t = t.slice(0, 2000);
        clips = clips.filter(x => x !== t); clips.unshift(t); clips = clips.slice(0, 20);
        try { localStorage.setItem(CLIP_KEY, JSON.stringify(clips)); } catch { /* ignore */ }
        if (!cp.hidden) drawClip();
    }
    function drawClip() {
        cp.innerHTML = `<div class="cp-head"><b>Clipboard history</b><button id="cp-clear" class="cp-x">Clear</button></div>` +
            (clips.length ? clips.map((c, i) => `<button class="cp-item" data-i="${i}" title="Click to copy again">${esc(c.slice(0, 160))}</button>`).join("") : `<div class="cp-empty">Copy some text and it will show up here.</div>`);
        cp.querySelectorAll(".cp-item").forEach(b => b.onclick = () => { const t = clips[+b.dataset.i]; navigator.clipboard?.writeText(t).catch(() => {}); window.aeroNotify?.("Copied again", t.slice(0, 60)); cp.hidden = true; });
        $("#cp-clear", cp).onclick = () => { clips = []; try { localStorage.removeItem(CLIP_KEY); } catch { /* ignore */ } drawClip(); };
    }
    function openClip() { cp.hidden = !cp.hidden; if (!cp.hidden) drawClip(); }
    const grab = () => { const a = document.activeElement; let t = ""; if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA") && typeof a.selectionStart === "number") t = a.value.slice(a.selectionStart, a.selectionEnd); if (!t) t = String(getSelection()); addClip(t); };
    document.addEventListener("copy", grab, true); document.addEventListener("cut", grab, true);
    window.addEventListener("message", e => { if (e.origin === location.origin && e.data?.aero === "clip") addClip(e.data.text); });
    document.addEventListener("pointerdown", e => { if (!cp.hidden && !cp.contains(e.target)) cp.hidden = true; }, true);
    window.aeroClipboard = { open: openClip, add: addClip, list: () => clips.slice() };

    /* ================= Window tab groups ================= */
    const groups = []; // each: { ids: [windowId...], active: windowId }
    const winOf = id => document.getElementById(id);
    const titleOf = w => (w.querySelector(".window-titlebar > span")?.textContent || w.id.replace(/-window$/, "")).trim();
    const groupOf = id => groups.find(g => g.ids.includes(id));
    function drawTabs() {
        document.querySelectorAll(".win-tabs").forEach(n => n.remove());
        groups.forEach(g => {
            const w = winOf(g.active); const bar = w?.querySelector(".window-titlebar"); if (!bar) return;
            const strip = document.createElement("div"); strip.className = "win-tabs";
            g.ids.forEach(id => { const o = winOf(id); if (!o) return; const b = document.createElement("button"); b.className = "win-tab" + (id === g.active ? " on" : ""); b.textContent = titleOf(o); b.title = "Click to show. Double-click to pull out of the group."; b.dataset.id = id;
                b.onpointerdown = e => e.stopPropagation();
                b.onclick = e => { e.stopPropagation(); showTab(g, id); };
                b.ondblclick = e => { e.stopPropagation(); ungroup(id); };
                strip.appendChild(b); });
            bar.insertBefore(strip, bar.querySelector(".window-controls"));
        });
    }
    function showTab(g, id) {
        const from = winOf(g.active), to = winOf(id); if (!to) return;
        if (from && from !== to) { to.style.left = from.style.left; to.style.top = from.style.top; to.style.width = from.style.width; to.style.height = from.style.height; to.classList.toggle("maximised", from.classList.contains("maximised")); from.classList.add("tab-hidden"); }
        to.classList.remove("tab-hidden"); to.style.display = to.style.display === "none" ? "flex" : to.style.display; g.active = id;
        const app = id.replace(/-window$/, ""); try { window.bringToFront?.(app); } catch { /* ignore */ } drawTabs();
    }
    function ungroup(id) {
        const g = groupOf(id); if (!g) return; const w = winOf(id); w?.classList.remove("tab-hidden");
        g.ids = g.ids.filter(x => x !== id);
        if (w) { w.style.left = (parseInt(w.style.left) || 100) + 40 + "px"; w.style.top = (parseInt(w.style.top) || 80) + 40 + "px"; }
        if (g.ids.length < 2) { g.ids.forEach(x => winOf(x)?.classList.remove("tab-hidden")); groups.splice(groups.indexOf(g), 1); }
        else if (g.active === id) g.active = g.ids[0];
        if (groupOf(g.ids[0] || "") ) showTab(g, g.active);
        drawTabs();
    }
    function join(dragId, ontoId) {
        if (dragId === ontoId) return;
        let g = groupOf(ontoId); const mine = groupOf(dragId);
        if (mine === g && g) return;
        if (!g) { g = { ids: [ontoId], active: ontoId }; groups.push(g); }
        if (mine) { mine.ids = mine.ids.filter(x => x !== dragId); if (mine.ids.length < 2) { mine.ids.forEach(x => winOf(x)?.classList.remove("tab-hidden")); groups.splice(groups.indexOf(mine), 1); } }
        g.ids.push(dragId); showTab(g, dragId);
        window.aeroFX?.burst?.(innerWidth / 2, 120, 8); window.aeroSound?.play?.("pop");
    }
    let dragging = null;
    document.addEventListener("pointerdown", e => { const bar = e.target.closest?.(".window-titlebar"); if (bar && !e.target.closest("button, .win-tab")) dragging = bar.closest(".app-window")?.id || null; }, true);
    document.addEventListener("pointerup", e => {
        const id = dragging; dragging = null; if (!id) return;
        const under = document.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList?.contains("window-titlebar") && n.closest(".app-window")?.id !== id && !n.closest(".app-window")?.classList.contains("tab-hidden"));
        const w = under?.closest(".app-window"); if (w && e.clientY - under.getBoundingClientRect().top < 40) setTimeout(() => join(id, w.id), 30);
    }, true);
    // Taskbar click on a hidden tab brings its group forward
    document.addEventListener("click", e => {
        const b = e.target.closest?.(".taskbar-app"); if (!b) return;
        const m = [...document.querySelectorAll(".app-window.tab-hidden")].find(w => (b.id || "").replace(/-task$/, "-window") === w.id);
        if (m) { const g = groupOf(m.id); if (g) { e.stopImmediatePropagation(); showTab(g, m.id); } }
    }, true);
    // A window that closes leaves its group
    new MutationObserver(() => { groups.slice().forEach(g => { const gone = g.ids.filter(id => { const w = winOf(id); return !w || w.style.display === "none" && !w.classList.contains("tab-hidden"); }); gone.forEach(id => { if (groupOf(id)) { const w = winOf(id); w?.classList.remove("tab-hidden"); g.ids = g.ids.filter(x => x !== id); } }); if (g.ids.length < 2) { g.ids.forEach(x => winOf(x)?.classList.remove("tab-hidden")); groups.splice(groups.indexOf(g), 1); } else if (!g.ids.includes(g.active)) g.active = g.ids[0]; }); drawTabs(); })
        .observe(document.getElementById("desktop") || document.body, { attributes: true, attributeFilter: ["style"], subtree: true });
    window.aeroTabs = { join, ungroup, groups: () => groups.map(g => ({ ids: g.ids.slice(), active: g.active })) };

    /* ================= Quick-launch dock magnify ================= */
    const dock = $("#pinned-apps");
    if (dock) {
        const flat = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-flat");
        dock.addEventListener("pointermove", e => {
            if (flat()) return; dock.classList.add("magnify");
            dock.querySelectorAll(".pinned-app").forEach(b => { const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2)); const s = 1 + Math.max(0, 1 - d / 120) * .55; b.style.setProperty("--mag", s.toFixed(3)); });
        });
        dock.addEventListener("pointerleave", () => { dock.classList.remove("magnify"); dock.querySelectorAll(".pinned-app").forEach(b => b.style.removeProperty("--mag")); });
    }

    /* ================= Start-menu search across everything ================= */
    const ss = $("#start-search");
    if (ss) {
        const btn = document.createElement("button"); btn.id = "start-everywhere"; btn.type = "button"; btn.hidden = true;
        (document.getElementById("start-empty") || ss).after(btn);
        const upd = () => { const q = ss.value.trim(); btn.hidden = !q; btn.textContent = q ? `🔎 Search files, notes and more for “${q}”` : ""; };
        ss.addEventListener("input", upd);
        btn.onclick = () => { const q = ss.value.trim(); ss.value = ""; upd(); document.getElementById("start-button")?.click(); setTimeout(() => openPal(q), 80); };
        ss.addEventListener("keydown", e => { if (e.key === "Enter" && ss.value.trim() && $("#start-empty") && !$("#start-empty").hidden) { e.preventDefault(); btn.click(); } });
    }

    /* ================= Hotkey registration ================= */
    window.addEventListener("keydown", e => {
        const k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k === "k") { e.preventDefault(); e.stopImmediatePropagation(); pal.hidden ? openPal() : closePal(); }
        else if (e.ctrlKey && e.altKey && k === "v") { e.preventDefault(); e.stopImmediatePropagation(); openClip(); }
    }, true);
    window.aeroRunExtra3 = l => {
        if (l === "palette" || l === "search" || l === "spotlight") { openPal(); return true; }
        if (l === "clipboard" || l === "clip") { openClip(); return true; }
        return false;
    };
})();
