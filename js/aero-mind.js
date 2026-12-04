/* AERO OS v2.9 "mind": assistant, smart suggestions, universal search extras, context wallpaper,
   custom desktop widgets, activity timeline, picture-in-picture windows, accessibility pass.
   Styles: css/mind.css */
(() => {
    "use strict";

    const root = document.documentElement;
    const $ = (s, r = document) => r.querySelector(s);
    const SK = "aeroSystemSettingsV1";
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const settings = () => read(SK, {});

    // Settings written from the shell itself do not fire "storage" here, so announce them
    function setSetting(patch) {
        write(SK, { ...settings(), ...patch });
        try { dispatchEvent(new StorageEvent("storage", { key: SK })); } catch { /* old browsers */ }
    }

    const apps = () => window.aeroApps?.list?.() || [];
    const titleOf = id => apps().find(a => a.id === id)?.title || id;
    const ICONS = {};
    function iconOf(id) {
        if (ICONS[id]) return ICONS[id];
        const t = document.querySelector(`#${id}-task img, .pinned-app[data-app="${id}"] img`);
        return t ? t.src : "";
    }

    /* ======================= usage + smart suggestions ======================= */

    const UKEY = "aeroUsageV1";
    function track(id) {
        if (!id || /^(settings|run)$/.test(id)) return;
        const u = read(UKEY, { apps: {} }), a = u.apps[id] = u.apps[id] || { n: 0, h: Array(24).fill(0) };
        a.n++; a.h[new Date().getHours()]++;
        write(UKEY, u);
    }

    function suggestions(limit = 4, hour = new Date().getHours()) {
        const u = read(UKEY, { apps: {} });
        return Object.entries(u.apps).map(([id, a]) => ({ id, score: a.n * 0.25 + a.h[hour] * 2 + (a.h[(hour + 23) % 24] + a.h[(hour + 1) % 24]) * 0.8 }))
            .filter(x => x.score > 0 && apps().some(a => a.id === x.id)).sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.id);
    }

    function paintSuggest() {
        const left = $("#start-menu .sm-left");
        if (!left) return;
        let box = $("#sm-suggest", left);
        if (!box) { box = document.createElement("div"); box.id = "sm-suggest"; const s = $("#start-search", left); (s || left.firstChild).after(box); }
        const ids = suggestions(4);
        box.hidden = !ids.length;
        box.innerHTML = ids.length ? `<h4>Suggested for this time</h4>` : "";
        ids.forEach(id => {
            const b = document.createElement("button");
            b.type = "button"; b.className = "sm-sug";
            const ic = iconOf(id);
            b.innerHTML = `${ic ? `<img src="${esc(ic)}" alt="">` : "✦"}<span>${esc(titleOf(id))}</span>`;
            b.onclick = () => { window.openApplication?.(id); document.getElementById("start-button")?.click(); };
            box.appendChild(b);
        });
    }

    const sm = document.getElementById("start-menu");
    if (sm) new MutationObserver(() => { if (sm.style.display && sm.style.display !== "none") paintSuggest(); }).observe(sm, { attributes: true, attributeFilter: ["style"] });

    /* ======================= activity timeline ======================= */

    const TKEY = "aeroTimelineV1";
    const opened = {};
    function logEvent(kind, id) {
        const t = read(TKEY, []);
        t.push({ t: Date.now(), k: kind, id, title: titleOf(id) });
        write(TKEY, t.slice(-400));
        if (kind === "open") opened[id] = Date.now();
    }
    addEventListener("aero:window-open", e => { track(e.detail); logEvent("open", e.detail); });
    addEventListener("aero:window-close", e => logEvent("close", e.detail));

    const tl = document.createElement("div");
    tl.id = "timeline"; tl.hidden = true; tl.setAttribute("role", "dialog"); tl.setAttribute("aria-label", "Activity timeline");
    tl.innerHTML = `<div class="tl-box"><div class="tl-head"><b>Today on this desktop</b><button type="button" class="gel tl-x" aria-label="Close timeline">×</button></div><div class="tl-body"></div></div>`;
    document.body.appendChild(tl);

    function openTimeline() {
        const body = $(".tl-body", tl);
        const start = new Date(); start.setHours(0, 0, 0, 0);
        const rows = read(TKEY, []).filter(r => r.t >= start.getTime() && r.k === "open").reverse();
        body.replaceChildren();
        if (!rows.length) body.innerHTML = `<p class="tl-none">Nothing yet today. Open an app and it shows up here.</p>`;
        let lastHour = "";
        rows.forEach(r => {
            const h = new Date(r.t).toLocaleTimeString([], { hour: "2-digit" });
            if (h !== lastHour) { lastHour = h; const hd = document.createElement("h5"); hd.textContent = new Date(r.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }).replace(/:\d\d/, ":00"); body.appendChild(hd); }
            const b = document.createElement("button"); b.type = "button"; b.className = "tl-row";
            b.innerHTML = `<span class="tl-t">${new Date(r.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span><span>${esc(r.title)}</span><small>reopen</small>`;
            b.onclick = () => { tl.hidden = true; window.openApplication?.(r.id); };
            body.appendChild(b);
        });
        tl.hidden = false; $(".tl-x", tl).focus();
    }
    $(".tl-x", tl).onclick = () => { tl.hidden = true; };
    tl.addEventListener("click", e => { if (e.target === tl) tl.hidden = true; });
    window.aeroTimeline = { open: openTimeline, close: () => { tl.hidden = true; }, entries: () => read(TKEY, []) };

    /* ======================= context-aware wallpaper ======================= */

    function ctxState() {
        if (settings().ctxWall === false) return "off";
        if (window.__aeroFocusOn) return "focus";
        const w = root.dataset.weather;
        if (w === "storm") return "storm";
        if (w === "rain") return "rain";
        if (w === "snow") return "snow";
        if (w === "fog") return "fog";
        if (root.hasAttribute("data-playing")) return "music";
        return "none";
    }
    function paintCtx() { const s = ctxState(); if (root.dataset.ctxwall !== s) root.dataset.ctxwall = s; }
    new MutationObserver(paintCtx).observe(root, { attributes: true, attributeFilter: ["data-weather", "data-playing"] });
    setInterval(paintCtx, 1500);
    addEventListener("storage", e => { if (e.key === SK) paintCtx(); });

    /* ======================= custom widgets host ======================= */

    const WKEY = "aeroCustomWidgetsV1";
    const hostEl = () => document.getElementById("desktop") || document.body;
    const cwDoc = w => `<!DOCTYPE html><html><head><style>html,body{margin:0}${w.css}</style></head><body>${w.html}<script>${String(w.js).replace(/<\/script/gi, "<\\/script")}<\/script></body></html>`;

    function renderWidgets() {
        const list = read(WKEY, []);
        const ids = new Set(list.map(w => w.id));
        document.querySelectorAll(".cw").forEach(el => { if (!ids.has(el.dataset.id)) el.remove(); });
        list.forEach(w => {
            let el = document.querySelector(`.cw[data-id="${w.id}"]`);
            const sig = `${w.html}|${w.css}|${w.js}|${w.w}|${w.h}`;
            if (!el) {
                el = document.createElement("div");
                el.className = "cw"; el.dataset.id = w.id;
                el.innerHTML = `<div class="cw-grip" title="Drag to move"><span></span><button type="button" aria-label="Remove widget">×</button></div><iframe sandbox="allow-scripts" title=""></iframe>`;
                hostEl().appendChild(el);
                const grip = $(".cw-grip", el);
                grip.addEventListener("pointerdown", e => {
                    if (e.target.tagName === "BUTTON") return;
                    const sx = e.clientX - el.offsetLeft, sy = e.clientY - el.offsetTop;
                    grip.setPointerCapture(e.pointerId);
                    const mv = ev => { el.style.left = Math.max(0, ev.clientX - sx) + "px"; el.style.top = Math.max(0, ev.clientY - sy) + "px"; };
                    const up = () => { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); const l = read(WKEY, []), me = l.find(x => x.id === w.id); if (me) { me.x = parseInt(el.style.left); me.y = parseInt(el.style.top); write(WKEY, l); } };
                    grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up);
                });
                $("button", grip).onclick = () => { write(WKEY, read(WKEY, []).filter(x => x.id !== w.id)); el.remove(); };
            }
            if (el.dataset.sig !== sig) {
                el.dataset.sig = sig;
                $("iframe", el).srcdoc = cwDoc(w);
                $("iframe", el).title = w.name;
                $("span", el).textContent = w.name;
            }
            el.style.left = (w.x ?? 200) + "px"; el.style.top = (w.y ?? 120) + "px";
            el.style.width = w.w + "px"; $("iframe", el).style.height = w.h + "px";
        });
    }
    addEventListener("storage", e => { if (e.key === WKEY) renderWidgets(); });
    addEventListener("message", e => { if (e.origin === location.origin && e.data?.aero === "refresh-desktop") renderWidgets(); });

    /* ======================= picture-in-picture ======================= */

    const pip = {
        toggle(id) {
            const w = document.getElementById(`${id}-window`);
            if (!w || w.style.display !== "flex") return false;
            if (w.classList.contains("pip")) {
                const o = JSON.parse(w.dataset.pip || "{}");
                w.classList.remove("pip");
                Object.assign(w.style, { left: o.l, top: o.t, width: o.w, height: o.h });
                delete w.dataset.pip;
            } else {
                if (w.classList.contains("maximised")) return false;
                w.dataset.pip = JSON.stringify({ l: w.style.left, t: w.style.top, w: w.style.width, h: w.style.height });
                const n = document.querySelectorAll(".app-window.pip").length;
                w.classList.add("pip");
                const dw = hostEl().clientWidth || innerWidth, dh = hostEl().clientHeight || innerHeight;
                Object.assign(w.style, { width: "300px", height: "210px", left: dw - 320 + "px", top: Math.max(40, dh - 310 - n * 222) + "px" });
            }
            return true;
        },
        list: () => [...document.querySelectorAll(".app-window.pip")].map(w => w.id.replace(/-window$/, ""))
    };
    window.aeroPip = pip;

    function decorateWindows() {
        document.querySelectorAll(".app-window").forEach(w => {
            const id = w.id.replace(/-window$/, "");
            const title = w.querySelector(".window-titlebar > span")?.textContent?.trim() || id;
            if (!w.hasAttribute("role")) { w.setAttribute("role", "dialog"); w.setAttribute("aria-label", title); }
            const c = w.querySelector(".window-controls");
            if (c && !c.querySelector(".pip-btn")) {
                const b = document.createElement("button");
                b.type = "button"; b.className = "pip-btn"; b.title = "Picture in picture"; b.setAttribute("aria-label", `Picture in picture: ${title}`); b.textContent = "⧉";
                b.addEventListener("click", ev => { ev.stopPropagation(); pip.toggle(id); });
                c.insertBefore(b, c.firstChild);
            }
            c?.querySelectorAll("button").forEach(btn => { if (!btn.hasAttribute("aria-label")) btn.setAttribute("aria-label", btn.title || btn.textContent.trim()); });
        });
    }

    /* ======================= accessibility pass ======================= */

    const live = document.createElement("div");
    live.id = "a11y-live"; live.setAttribute("aria-live", "polite"); live.setAttribute("role", "status");
    document.body.appendChild(live);
    const baseNotify = window.aeroNotify;
    if (typeof baseNotify === "function") {
        window.aeroNotify = function (title, text, ...rest) { live.textContent = ""; setTimeout(() => { live.textContent = `${title}. ${text || ""}`; }, 30); return baseNotify.call(this, title, text, ...rest); };
    }

    function decorateIcons() {
        document.querySelectorAll("#desktop-icons .desktop-icon").forEach(i => {
            if (!i.hasAttribute("tabindex")) i.tabIndex = 0;
            if (!i.hasAttribute("role")) i.setAttribute("role", "button");
            if (!i.hasAttribute("aria-label")) { const t = i.textContent.trim(); if (t) i.setAttribute("aria-label", t); }
        });
        document.querySelectorAll("#taskbar button:not([aria-label])").forEach(b => { const t = b.title || b.textContent.trim(); if (t) b.setAttribute("aria-label", t); });
    }

    document.addEventListener("keydown", e => {
        const t = e.target;
        if (t?.matches?.(".desktop-icon")) {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); return; }
            const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
            if (arrows) {
                e.preventDefault();
                const r = t.getBoundingClientRect(), all = [...document.querySelectorAll("#desktop-icons .desktop-icon")].filter(x => x !== t);
                let best = null, bd = 1e9;
                all.forEach(x => { const q = x.getBoundingClientRect(), dx = q.left - r.left, dy = q.top - r.top; if ((arrows[0] && Math.sign(dx) !== arrows[0]) || (arrows[1] && Math.sign(dy) !== arrows[1])) return; const d = Math.hypot(dx * (arrows[0] ? 1 : 3), dy * (arrows[1] ? 1 : 3)); if (d < bd) { bd = d; best = x; } });
                best?.focus();
            }
        }
        // F6 cycles the main regions: desktop icons, active window, taskbar
        if (e.key === "F6") {
            e.preventDefault();
            const regions = [document.querySelector("#desktop-icons .desktop-icon"), document.querySelector(".app-window.is-active .window-titlebar button, .app-window.is-active"), document.querySelector("#start-button")].filter(Boolean);
            const i = regions.findIndex(r => r === t || r.contains?.(t));
            const next = regions[(i + 1) % regions.length];
            if (next) { if (!next.hasAttribute("tabindex") && !/^(BUTTON|A|INPUT)$/.test(next.tagName)) next.tabIndex = -1; next.focus(); }
        }
    });

    function applyA11y() { const s = settings(); root.dataset.cb = s.cbSafe ? "on" : "off"; }
    addEventListener("storage", e => { if (e.key === SK) applyA11y(); });

    /* ======================= universal search extras ======================= */

    const UNITS = {
        km: ["mi", v => v * 0.621371], mi: ["km", v => v / 0.621371], kg: ["lb", v => v * 2.20462], lb: ["kg", v => v / 2.20462],
        m: ["ft", v => v * 3.28084], ft: ["m", v => v / 3.28084], cm: ["in", v => v / 2.54], in: ["cm", v => v * 2.54],
        c: ["f", v => v * 9 / 5 + 32], f: ["c", v => (v - 32) * 5 / 9], l: ["gal", v => v * 0.264172], gal: ["l", v => v / 0.264172]
    };
    function convert(q) {
        const m = q.trim().toLowerCase().match(/^(-?\d+(?:\.\d+)?)\s*(km|mi|kg|lb|m|ft|cm|in|c|f|l|gal)(?:\s+(?:to|in)\s+([a-z]+))?$/);
        if (!m) return null;
        const NAMES = { miles: "mi", mile: "mi", kilometres: "km", kilometers: "km", kilometre: "km", kilometer: "km", pounds: "lb", pound: "lb", kilos: "kg", kilograms: "kg", kilogram: "kg", feet: "ft", foot: "ft", metres: "m", meters: "m", inches: "in", inch: "in", centimetres: "cm", centimeters: "cm", fahrenheit: "f", celsius: "c", gallons: "gal", litres: "l", liters: "l" };
        const [, n, u, toRaw] = m, c = UNITS[u], to = toRaw && (NAMES[toRaw] || toRaw);
        if (!c || (to && to !== c[0])) return null;
        return `${Math.round(c[1](+n) * 100) / 100} ${c[0]}`;
    }
    const copy = t => { try { navigator.clipboard?.writeText(t); notify("Copied", t); } catch { /* ignore */ } };

    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const out = [];
        const c = convert(q);
        if (c) out.push({ k: "Convert", t: c, s: `${q} (press Enter to copy)`, go: () => copy(c) });
        if (/^#?[0-9a-f]{6}$/i.test(q.trim())) { const h = "#" + q.trim().replace("#", ""); out.push({ k: "Colour", t: h.toUpperCase(), s: "Copy this colour", go: () => copy(h) }); }
        if (ql.length > 1) {
            read("aeroNotesPlusV1", { notes: [] }).notes.filter(n => `${n.title} ${n.body}`.toLowerCase().includes(ql)).slice(0, 4).forEach(n => out.push({ k: "Note+", t: n.title || "Untitled", s: n.body.replace(/\s+/g, " ").slice(0, 60), go: () => window.openApplication?.("notesplus") }));
            read("aeroIdeV1", { files: [] }).files.filter(f => f.name.toLowerCase().includes(ql)).slice(0, 3).forEach(f => out.push({ k: "Code", t: f.name, s: "Aero IDE", go: () => window.openApplication?.("ide") }));
        }
        if (q.length > 2) out.push({ k: "Ask", t: `Ask the assistant: ${q}`, s: "Plain-English commands", go: () => assistant.open(q) });
        if (match("timeline", "history", "today", "what did i do")) out.push({ k: "Action", t: "Show today's timeline", s: "Reopen anything you used", go: openTimeline });
        if (match("pip", "picture in picture", "float window")) out.push({ k: "Action", t: "Float the active window (picture in picture)", s: "", go: () => { const a = apps().find(x => x.focused); if (a) pip.toggle(a.id); } });
        return out;
    });

    /* ======================= the assistant ======================= */

    const WALLS = { paradise: "default", default: "default", aqua: "american-aqua", grass: "green-grass", meadow: "green-grass", fish: "fish-family", sunset: "sunset-meadow", night: "night-bay", sakura: "sakura-sky", winter: "winter-glass", deep: "deep-aqua", cyberpunk: "cyberpunk", vaporwave: "vaporwave" };
    const THEME_NAMES = ["aqua", "meadow", "sunset", "night", "sakura", "winter", "cyberpunk", "vaporwave"];
    const JOKES = ["Why did the window go to therapy? Too many panes.", "Frosted glass is just clear glass with a secret.", "I'd tell you a UDP joke, but you might not get it.", "Aero never crashes. It just goes translucent."];
    const timers = [];

    const MATH = q => {
        if (!/^[\d\s+\-*/%().,^]+$/.test(q) || !/\d/.test(q) || !/[+\-*/%^]/.test(q)) return null;
        try { const v = Function(`"use strict";return (${q.replace(/\^/g, "**").replace(/,/g, ".")})`)(); return typeof v === "number" && isFinite(v) ? Math.round(v * 1e10) / 1e10 : null; } catch { return null; }
    };

    function parseTime(s) {
        const m = String(s).match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
        if (!m) return null;
        let h = +m[1]; const mi = +(m[2] || 0);
        if (m[3]) { const pm = m[3].toLowerCase() === "pm"; if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
        if (h > 23 || mi > 59) return null;
        return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
    }

    function ask(raw) {
        const text = String(raw || "").trim();
        const t = text.toLowerCase().replace(/[?!.]+$/g, "").replace(/^(please|can you|could you|hey aero|aero)[, ]+/, "").trim();
        let m;
        if (!t) return "Ask me anything, or say help.";
        const A = window.aeroApps;

        if ((m = t.match(/^(?:open|launch|start|run|show me|take me to|go to)\s+(?:the\s+)?(.+)$/))) {
            const id = A?.resolve?.(m[1]); if (id) { window.openApplication?.(id); return `Opening ${titleOf(id)}.`; }
            return `I couldn't find an app called "${m[1]}".`;
        }
        if ((m = t.match(/^(?:close|quit|exit)\s+(?:the\s+)?(.+)$/))) {
            if (/^(all|everything|all windows)$/.test(m[1])) { apps().filter(a => a.open).forEach(a => A.close(a.id)); return "Closed everything."; }
            const id = A?.resolve?.(m[1]); if (id) { A.close(id); return `Closed ${titleOf(id)}.`; }
        }
        if (/^(show (the )?desktop|minimi[sz]e (all|everything))$/.test(t)) { document.getElementById("show-desktop")?.click(); return "Here's your desktop."; }
        if (/^(lock|lock (the )?(screen|computer))$/.test(t)) { window.aeroSystem?.lock?.(); return "Locking."; }
        if (/^(tile|tiling|tile (my )?windows|tiling (on|mode))$/.test(t)) { window.aeroTile?.set(true); return "Windows are tiled. Say \"tiling off\" to free them."; }
        if (/^(tiling off|untile|stop tiling|float windows)$/.test(t)) { window.aeroTile?.set(false); return "Tiling is off."; }
        if ((m = t.match(/^(?:save|store) (?:this )?workspace (?:as |called )?(.+)$/))) { window.aeroWorkspaces?.save(m[1]); return `Saved workspace "${m[1]}".`; }
        if ((m = t.match(/^(?:load|switch to|go to|use) workspace (.+)$/))) { return window.aeroWorkspaces?.load(m[1]) ? `Loaded "${m[1]}".` : `I don't have a workspace called "${m[1]}".`; }
        if (/^(mission control|overview|show all windows|show everything)$/.test(t)) { window.aeroMission?.open(); return "Mission Control."; }
        if (/(what did i do|timeline|history|recent)/.test(t) && /today|timeline|history|what did i do/.test(t)) { openTimeline(); return "Here's today's timeline."; }
        if ((m = t.match(/^(?:set )?theme (?:to )?(\w+)$/)) && THEME_NAMES.includes(m[1])) { window.aeroRun?.execute?.(`theme ${m[1]}`); return `Theme: ${m[1]}.`; }
        if ((m = t.match(/^(?:set )?(?:wallpaper|background) (?:to )?(\w+)$/)) && WALLS[m[1]]) { setSetting({ wallpaper: `assets/wallpapers/${WALLS[m[1]]}.webp` }); return `Wallpaper: ${m[1]}.`; }
        if ((m = t.match(/^glass (high|balanced|light)$/)) || (m = t.match(/^(?:set )?glass quality (?:to )?(high|balanced|light)$/))) { window.aeroGlass?.set("glassQuality", m[1]); return `Glass quality: ${m[1]}.`; }
        if ((m = t.match(/^(?:set )?(?:glass )?(?:softness|soft) (?:to )?(\d{1,3})$/))) { window.aeroGlass?.set("glassSoft", Math.min(100, +m[1])); return `Glass softness: ${m[1]}.`; }
        if ((m = t.match(/^season (\w+)$/))) { window.aeroSeason?.set?.(m[1] === "auto" ? undefined : m[1]); return `Season: ${m[1]}.`; }
        if ((m = t.match(/^(?:set )?(?:the )?volume (?:to )?(\d{1,3})(?:%)?$/))) { setSetting({ soundVolume: Math.min(100, +m[1]), sounds: true }); return `Volume ${m[1]}%.`; }
        if (/^(mute|silence|turn (the )?sound off)$/.test(t)) { setSetting({ sounds: false }); return "Muted."; }
        if (/^(unmute|turn (the )?sound on)$/.test(t)) { setSetting({ sounds: true }); return "Sound on."; }
        if ((m = t.match(/^focus mode (on|off)$/)) || (m = t.match(/^(?:turn )?(on|off) focus mode$/))) { window.aeroFocus?.set(m[1] === "on"); return `Focus mode ${m[1]}.`; }
        if ((m = t.match(/^(?:set (?:a )?)?timer (?:for )?(\d+)\s*(second|sec|s|minute|min|m|hour|h)s?$/))) {
            const n = +m[1], ms = n * (/^(s|sec)/.test(m[2]) ? 1000 : /^h/.test(m[2]) ? 3600000 : 60000);
            timers.push(setTimeout(() => notify("Timer done", `${m[1]} ${m[2]} is up.`), ms)); return `Timer set for ${m[1]} ${m[2]}.`;
        }
        if ((m = t.match(/^remind me to (.+?) (?:at|by) (.+)$/))) {
            const tm = parseTime(m[2]); if (!tm) return "What time? Try \"remind me to call Sam at 15:30\".";
            const ev = read("aeroEventsV1", []); ev.push({ id: Date.now(), title: m[1], date: new Date().toISOString().slice(0, 10), time: tm, remind: 0, done: false }); write("aeroEventsV1", ev);
            return `Okay, I'll remind you to ${m[1]} at ${tm}.`;
        }
        if (/^(what('?s| is) the )?(time|time now)$|^what time is it$/.test(t)) return `It's ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`;
        if (/(what('?s| is) )?(the )?(date|day) (today|is it)|^today'?s date$|^what day is it$/.test(t)) return new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + ".";
        if (/weather/.test(t)) { const w = root.dataset.weather || "clear", d = root.dataset.tod || "day"; return `Right now it's ${w === "clear" ? "clear" : w} and the sky looks like ${d}. (Simulated weather unless you've connected a live feed.)`; }
        if (/joke/.test(t)) return JOKES[Math.floor(Math.random() * JOKES.length)];
        if (/^(who are you|what are you)$/.test(t)) return "I'm the Aero Assistant. I run offline on built-in rules: I open apps, change looks, set timers and reminders, tile windows and search your stuff.";
        if (/^(help|what can you do|commands)$/.test(t)) return "Try: open notes · close all · tile windows · save workspace coding · theme sunset · wallpaper night · glass light · volume 30 · focus mode on · timer 5 minutes · remind me to stretch at 15:30 · what did I do today · 12*7 · 5 km in miles.";
        const expr = text.replace(/^(?:what(?:'s| is)|calculate|calc|compute|how much is|whats)\s+/i, "").replace(/\?$/, "").replace(/\bx\b/gi, "*"); const math = MATH(expr); if (math !== null) return `${expr} = ${math}`;
        const conv = convert(text); if (conv) return `${text} = ${conv}`;
        const id = A?.resolve?.(t); if (id) { window.openApplication?.(id); return `Opening ${titleOf(id)}.`; }

        // fall back to searching everything you own
        const hits = [];
        const ql = t;
        (read("aeroFileSystemV1", []) || []).filter(f => f?.name && !["folder", "drive"].includes(f.type) && f.name.toLowerCase().includes(ql)).slice(0, 3).forEach(f => hits.push(`file "${f.name}"`));
        (read("aeroNotebookV1", {}).notes || []).filter(n => `${n.title} ${n.body}`.toLowerCase().includes(ql)).slice(0, 2).forEach(n => hits.push(`note "${n.title || "Untitled"}"`));
        read("aeroNotesPlusV1", { notes: [] }).notes.filter(n => `${n.title} ${n.body}`.toLowerCase().includes(ql)).slice(0, 2).forEach(n => hits.push(`Notes+ "${n.title}"`));
        if (hits.length) return `I found: ${hits.join(", ")}. Press Ctrl+K to open them.`;
        return `I'm not sure what "${text}" means yet. Say "help" for things I can do.`;
    }

    const orb = document.createElement("button");
    orb.id = "assist-orb"; orb.type = "button"; orb.title = "Aero Assistant (Ctrl+Space)"; orb.setAttribute("aria-label", "Open the Aero Assistant");
    orb.innerHTML = `<i></i>`;
    const panel = document.createElement("div");
    panel.id = "assist"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Aero Assistant");
    panel.innerHTML = `<div class="as-head"><b>Aero Assistant</b><small>offline</small><button type="button" class="as-x" aria-label="Close assistant">×</button></div><div class="as-log" aria-live="polite"></div><form class="as-form"><input type="text" placeholder="Try: tile windows, open notes, 5 km in miles…" aria-label="Ask the assistant" autocomplete="off"><button type="button" class="as-mic" title="Speak" aria-label="Speak">🎙</button><button type="submit" class="gel">Go</button></form>`;
    document.body.append(orb, panel);
    const log = $(".as-log", panel), input = $("input", panel);
    const say = (txt, me) => { const d = document.createElement("div"); d.className = "as-m" + (me ? " me" : ""); d.textContent = txt; log.appendChild(d); log.scrollTop = log.scrollHeight; };

    const assistant = {
        open(prefill) {
            panel.hidden = false; orb.classList.add("on");
            if (!log.children.length) say("Hi! I run offline. Say help to see what I can do.");
            if (prefill) { say(prefill, true); say(ask(prefill)); input.value = ""; } else input.focus();
        },
        close() { panel.hidden = true; orb.classList.remove("on"); },
        toggle() { panel.hidden ? assistant.open() : assistant.close(); },
        ask: q => { say(q, true); const r = ask(q); say(r); return r; },
        parse: ask
    };
    window.aeroAssistant = assistant;
    orb.onclick = () => assistant.toggle();
    $(".as-x", panel).onclick = assistant.close;
    $("form", panel).onsubmit = e => { e.preventDefault(); const q = input.value.trim(); if (!q) return; input.value = ""; assistant.ask(q); };
    $(".as-mic", panel).onclick = () => { if (window.aeroVoice?.supported) window.aeroVoice.start(); else say("Your browser has no speech recognition. Try typing instead."); };
    addEventListener("keydown", e => { if (e.ctrlKey && e.code === "Space") { e.preventDefault(); assistant.toggle(); } if (e.key === "Escape" && !panel.hidden && panel.contains(document.activeElement)) assistant.close(); if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "y") { e.preventDefault(); openTimeline(); } });

    /* ======================= Run words ======================= */

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^ask\s+(.+)$/))) { assistant.open(m[1]); return true; }
        if (l === "assistant" || l === "ai") { assistant.open(); return true; }
        if (l === "timeline" || l === "today") { openTimeline(); return true; }
        if (l === "pip") { const a = apps().find(x => x.focused); if (a) pip.toggle(a.id); return true; }
        return prev ? prev(l) : false;
    };

    /* ======================= boot ======================= */

    function boot() {
        applyA11y(); paintCtx(); decorateWindows(); decorateIcons(); renderWidgets();
        new MutationObserver(() => { decorateWindows(); decorateIcons(); }).observe(document.body, { childList: true, subtree: true });
    }
    window.aeroMind = { suggestions, track, convert, ask, usage: () => read(UKEY, { apps: {} }), ctx: ctxState, renderWidgets, setSetting };
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot); else boot();
})();
