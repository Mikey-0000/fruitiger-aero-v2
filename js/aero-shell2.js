/* AERO OS shell v2.7: desktop cube, saved layouts, voice commands, link sharing, focus mode, install */
(() => {
    "use strict";
    const root = document.documentElement;
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const flat = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-flat");
    const extras = (window.aeroPaletteExtra = window.aeroPaletteExtra || []);

    /* ---------- 3D desktop cube ---------- */
    let prevDesk = 0;
    window.addEventListener("aero:desktop-switch", e => {
        const idx = Number(e.detail) || 0, dir = idx > prevDesk ? 1 : -1; prevDesk = idx; if (flat()) return;
        root.style.setProperty("--cube-dir", dir); root.classList.remove("cube-spin"); void root.offsetWidth; root.classList.add("cube-spin");
        setTimeout(() => root.classList.remove("cube-spin"), 700);
    });

    /* ---------- Saved layouts / workspaces ---------- */
    const LKEY = "aeroLayoutsV1";
    const openWins = () => [...document.querySelectorAll(".app-window")].filter(w => w.style.display === "flex" && !w.classList.contains("vd-hidden"));
    function saveLayout(name) {
        name = String(name || "").trim().slice(0, 24); if (!name) return false;
        const layouts = read(LKEY, {}); const dw = document.getElementById("desktop")?.clientWidth || innerWidth, dh = document.getElementById("desktop")?.clientHeight || innerHeight;
        layouts[name] = openWins().map(w => ({ app: w.id.replace(/-window$/, ""), l: parseFloat(w.style.left) / dw, t: parseFloat(w.style.top) / dh, w: parseFloat(w.style.width) / dw, h: parseFloat(w.style.height) / dh, max: w.classList.contains("maximised") }));
        write(LKEY, layouts); notify("Layout saved", `"${name}" remembers ${layouts[name].length} window${layouts[name].length === 1 ? "" : "s"}.`); return true;
    }
    function loadLayout(name) {
        const layouts = read(LKEY, {}), key = Object.keys(layouts).find(k => k.toLowerCase() === String(name).trim().toLowerCase()); if (!key) { notify("Layouts", `No layout called "${name}".`); return false; }
        const dw = document.getElementById("desktop")?.clientWidth || innerWidth, dh = document.getElementById("desktop")?.clientHeight || innerHeight, keep = new Set(layouts[key].map(x => x.app));
        openWins().forEach(w => { const id = w.id.replace(/-window$/, ""); if (!keep.has(id)) { try { w.querySelector(".window-controls button:last-child, .close-button, [data-act=close]")?.click(); } catch { /* ignore */ } } });
        layouts[key].forEach((x, i) => setTimeout(() => {
            try { window.openApplication?.(x.app); } catch { return; }
            const w = document.getElementById(x.app + "-window"); if (!w) return;
            if (w.classList.contains("maximised")) window.maximiseApplication?.(x.app);
            w.style.left = Math.round(x.l * dw) + "px"; w.style.top = Math.round(x.t * dh) + "px"; w.style.width = Math.round(x.w * dw) + "px"; w.style.height = Math.round(x.h * dh) + "px";
            if (x.max) setTimeout(() => window.maximiseApplication?.(x.app), 120);
        }, i * 140));
        notify("Layout", `Loaded "${key}".`); return true;
    }
    const delLayout = n => { const l = read(LKEY, {}); const k = Object.keys(l).find(x => x.toLowerCase() === n.toLowerCase()); if (k) { delete l[k]; write(LKEY, l); } };
    window.aeroLayouts = { save: saveLayout, load: loadLayout, remove: delLayout, list: () => Object.keys(read(LKEY, {})) };
    extras.push((q, ql, match) => {
        const out = [];
        Object.keys(read(LKEY, {})).forEach(n => { if (match("layout", "workspace", n)) out.push({ k: "Layout", t: `Layout: ${n}`, s: "Restore these windows", go: () => loadLayout(n) }); });
        if (match("save layout", "workspace")) out.push({ k: "Layout", t: "Save current windows as a layout…", s: "", go: () => { const n = prompt("Name this layout (for example coding or chill)"); if (n) saveLayout(n); } });
        if (match("voice", "speak", "microphone")) out.push({ k: "Action", t: "Voice commands", s: "Say \"open notepad\"", go: () => voice.start() });
        if (match("install", "app", "pwa")) out.push({ k: "Action", t: "Install AERO OS as an app", s: "", go: install });
        if (match("focus", "pomodoro", "timer")) out.push({ k: "Action", t: "Open Focus Timer", s: "", go: () => window.openApplication?.("focus") });
        if (ql.startsWith("share") || match("share link")) {
            const fs = read("aeroFileSystemV1", []); const term = ql.replace(/^share\s*/, "");
            (Array.isArray(fs) ? fs : []).filter(f => f.type === "text" && f.name && (!term || f.name.toLowerCase().includes(term))).slice(0, 6).forEach(f => out.push({ k: "Share", t: `Share link: ${f.name}`, s: "Copies a link containing the file", go: () => shareFile(f) }));
        }
        return out;
    });

    /* ---------- Voice commands ---------- */
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const pill = document.createElement("div"); pill.id = "voice-pill"; pill.hidden = true; document.body.appendChild(pill);
    let rec = null, listening = false;
    function handle(text) {
        const t = String(text || "").toLowerCase().replace(/[.,!?]/g, "").trim(); let m;
        const A = window.aeroApps;
        if ((m = t.match(/^(?:open|launch|start|run|show me)\s+(?:the\s+)?(.+)$/))) { const id = A?.resolve?.(m[1]); if (id) { window.openApplication?.(id); return `Opening ${m[1]}`; } return `I don't know an app called ${m[1]}`; }
        if ((m = t.match(/^(?:close|quit|exit)\s+(?:the\s+)?(.+)$/))) { const id = A?.resolve?.(m[1]); if (id) { A.close?.(id); return `Closing ${m[1]}`; } }
        if (/play (some )?(music|a song|songs|tunes)/.test(t)) { window.openApplication?.("media-player"); return "Opening the media player"; }
        if (/play (the )?radio/.test(t)) { window.openApplication?.("radio"); return "Opening Aero Radio"; }
        if (/play (a )?(video|youtube)/.test(t)) { window.openApplication?.("tube"); return "Opening Aero Tube"; }
        if (/lock( the)? (screen|computer)?$|^lock$/.test(t)) { window.aeroSystem?.lock?.(); return "Locking"; }
        if (/show( the)? desktop|minimi[sz]e (all|everything)/.test(t)) { document.getElementById("show-desktop")?.click(); return "Showing the desktop"; }
        if (/(show|flip) (the )?(windows|flip)/.test(t)) { document.getElementById("flip3d-button")?.click(); return "Flip 3D"; }
        if ((m = t.match(/(?:switch to |go to )?desktop (\d)/))) { window.aeroRun?.execute?.(`desktop ${m[1]}`); document.querySelectorAll("#desk-switcher button, .desk-btn")[+m[1] - 1]?.click(); return `Desktop ${m[1]}`; }
        if ((m = t.match(/theme (\w+)/))) { window.aeroRun?.execute?.(`theme ${m[1]}`); return `Theme ${m[1]}`; }
        if ((m = t.match(/season (\w+)/))) { window.aeroSeason?.set?.(m[1]); return `Season ${m[1]}`; }
        if (/focus( mode)?|pomodoro/.test(t)) { window.openApplication?.("focus"); return "Opening Focus Timer"; }
        if (/what('?s| is) the time|what time is it/.test(t)) { const n = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); notify("Time", n); return `It is ${n}`; }
        if ((m = t.match(/^load layout (.+)$/))) { loadLayout(m[1]); return `Layout ${m[1]}`; }
        if (/clipboard/.test(t)) { window.aeroClipboard?.open?.(); return "Clipboard history"; }
        if (/search|command palette/.test(t)) { window.aeroPalette?.open?.(); return "Search"; }
        return `Sorry, I didn't understand "${t}"`;
    }
    const voice = {
        handle,
        start() {
            if (!SR) { notify("Voice commands", "Your browser has no speech recognition. Try Chrome or Edge."); return; }
            if (listening) { rec?.stop(); return; }
            rec = new SR(); rec.lang = navigator.language || "en-GB"; rec.interimResults = true; rec.maxAlternatives = 1; listening = true; pill.hidden = false; pill.textContent = "🎙 Listening…";
            rec.onresult = e => { const r = e.results[e.results.length - 1]; pill.textContent = "🎙 " + r[0].transcript; if (r.isFinal) { const msg = handle(r[0].transcript); pill.textContent = "✔ " + msg; } };
            rec.onerror = () => { pill.textContent = "🎙 Couldn't hear that"; };
            rec.onend = () => { listening = false; setTimeout(() => { if (!listening) pill.hidden = true; }, 1800); };
            try { rec.start(); } catch { listening = false; pill.hidden = true; }
        }, supported: !!SR
    };
    window.aeroVoice = voice;
    addEventListener("keydown", e => { if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "m") { e.preventDefault(); voice.start(); } }, true);

    /* ---------- Share files through a link (no server) ---------- */
    const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    async function squeeze(text) { if (!window.CompressionStream) return new TextEncoder().encode(text); const cs = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")); return new Uint8Array(await new Response(cs).arrayBuffer()); }
    async function unsqueeze(u8) { if (!window.DecompressionStream || u8[0] !== 0x1f || u8[1] !== 0x8b) return new TextDecoder().decode(u8); const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip")); return await new Response(ds).text(); }
    async function shareFile(f) {
        const payload = JSON.stringify({ n: f.name, c: f.content }); const url = `${location.origin}${location.pathname}#share=${b64u(await squeeze(payload))}`;
        if (url.length > 60000) { notify("Share link", "That file is too big to fit in a link (about 40 KB of text is the limit)."); return null; }
        try { await navigator.clipboard.writeText(url); notify("Share link copied", `Anyone who opens it can import "${f.name}".`); } catch { /* clipboard blocked */ }
        return url;
    }
    async function importHash() {
        const h = location.hash; let m;
        if ((m = h.match(/^#share=([\w-]+)$/))) {
            try { const o = JSON.parse(await unsqueeze(unb64u(m[1]))); history.replaceHash?.(); history.replaceState(null, "", location.pathname + location.search);
                await window.aeroApps?.ensureFS?.(); const fs = read("aeroFileSystemV1", []); const docs = fs.find(f => f.name === "Documents" && f.type === "folder") || fs.find(f => f.type === "folder");
                if (!docs || !confirm(`Someone shared a file with you: "${String(o.n).slice(0, 60)}". Add it to your Documents?`)) return;
                fs.push({ id: "sh" + Date.now(), name: String(o.n).slice(0, 80), type: "text", parent: docs.id, content: String(o.c) }); write("aeroFileSystemV1", fs); window.aeroApps?.refreshExplorer?.(); notify("File received", String(o.n));
            } catch { notify("Share link", "That link could not be read."); }
        } else if ((m = h.match(/^#theme=([\w-]+)$/))) {
            try { const t = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))))); history.replaceState(null, "", location.pathname + location.search);
                if (!t.name || !/^#[0-9a-f]{6}$/i.test(t.colour || "") || !confirm(`Add the theme "${String(t.name).slice(0, 24)}" to your saved themes?`)) return;
                const list = read("aeroThemesV1", []).filter(x => x.name !== t.name); list.push({ name: String(t.name).slice(0, 24), colour: t.colour, opacity: Number(t.opacity) || 70, blur: Number(t.blur) || 15, windowRadius: Number(t.windowRadius) || 10, theme: String(t.theme || "aqua") }); write("aeroThemesV1", list.slice(-12)); notify("Theme added", `Open Settings > Theme editor to apply "${t.name}".`);
            } catch { /* ignore */ }
        }
    }
    window.aeroShare = { file: shareFile, import: importHash, encode: async s => b64u(await squeeze(s)), decode: async s => unsqueeze(unb64u(s)) };
    setTimeout(importHash, 2500);

    /* ---------- Focus mode (from the Focus Timer) ---------- */
    function focus(on) { window.__aeroFocusOn = !!on; root.classList.toggle("focus-dim", !!on); if (on) notify("Focus mode", "Notifications are muted until your session ends."); }
    window.addEventListener("message", e => { if (e.origin === location.origin && e.data?.aero === "focus") focus(e.data.on); });
    window.aeroFocus = { set: focus, on: () => !!window.__aeroFocusOn };

    /* ---------- Install as an app ---------- */
    let installEvent = null; window.addEventListener("beforeinstallprompt", e => { installEvent = e; });
    function install() { if (installEvent) { installEvent.prompt(); installEvent = null; } else notify("Install", "Use your browser's menu: Install AERO OS (Chrome/Edge) or Add to Home Screen. It then runs offline in its own window."); }

    /* ---------- Run-box words ---------- */
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^layout\s+(save|load|delete|list)\s*(.*)$/))) { const [, a, n] = m; if (a === "list") notify("Layouts", window.aeroLayouts.list().join(", ") || "None saved yet. Try: layout save coding"); else if (!n) notify("Layouts", "Give it a name, e.g. layout save coding"); else if (a === "save") saveLayout(n); else if (a === "load") loadLayout(n); else delLayout(n); return true; }
        if (l === "voice" || l === "listen") { voice.start(); return true; }
        if (l === "install") { install(); return true; }
        if (/^(say|voice)\s+.+/.test(l)) { notify("Voice", handle(l.replace(/^(say|voice)\s+/, ""))); return true; }
        return prev ? prev(l) : false;
    };
})();
