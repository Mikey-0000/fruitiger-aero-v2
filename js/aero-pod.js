/* AERO OS v4.1: AERO pod. Run words: pod / ipod on|off. Turning it on opens pod.html (the glossy player with the OS in its 300x400 screen).
   Inside the screen this file is the pod's own interface: Now Playing home, wheel menu, Music list, visualiser, sleep + lock screen.
   One hidden Aero Media Player (apps/media-player) does the playing; this file talks to it with messages. Styles: css/pod.css */
(() => {
    "use strict";
    const root = document.documentElement, SK = "aeroSystemSettingsV1";
    const inPod = window !== window.top && /[?&]inpod=1\b/.test(location.search);
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const store = v => { const s = read(); s.podMode = v ? "on" : "off"; try { localStorage.setItem(SK, JSON.stringify(s)); } catch { /* ignore */ } };
    const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const $ = (sel, el = document) => el.querySelector(sel);
    if (inPod) { root.dataset.inpod = "1"; document.getElementById("welcome-screen")?.remove(); try { localStorage.setItem("aeroTourDoneV1", "1"); } catch { /* ignore */ } }

    function set(v) {
        store(v);
        if (v && !inPod) location.href = "pod.html";
        else if (!v && inPod) { try { window.top.location.href = "index.html"; } catch { /* ignore */ } }
    }

    window.aeroPod = { on: () => inPod, set, toggle: () => set(!inPod) };
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:i?pod|aero pod)(?: mode)?(?:\s+(on|off))?$/))) { set(m[1] ? m[1] === "on" : !inPod); return true; }
        if (inPod && (m = l.match(/^(?:i?pod|aero pod) (?:colou?r )?(aqua|lime|pink|silver|auto)$/))) { tell({ aero: "pod-colour", name: m[1] }); return true; }
        return prev ? prev(l) : false;
    };
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql) => /^(i?pod|aero pod)/.test(ql) ? [{ k: "Mode", t: inPod ? "Leave the AERO pod" : "Open in the AERO pod", s: "Fit the whole OS inside a glossy music player", go: () => set(!inPod) }] : []);

    function tell(o) { try { window.parent.postMessage(o, location.origin); } catch { /* ignore */ } }
    if (!inPod) return;

    /* ================= pod interface ================= */
    const T = { id: null, title: "", artist: "", cover: "", pos: 0, dur: 0, playing: false, vol: 1 };
    let songs = [], stack = ["now"], sel = { menu: 0, music: 0 }, asleep = false, locked = false, player = null, ready = false, volShow = 0;
    const MENU = [["Now Playing", "now"], ["Music", "music"], ["Apps", "apps"], ["Visualiser", "viz"], ["Settings", "settings"], ["Sleep", "sleep"]];
    const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

    const ui = document.createElement("div");
    ui.id = "pod-ui"; ui.hidden = true;
    ui.innerHTML = '<div class="pu-bg"></div><div class="pu-bar"><b id="pu-title">AERO pod</b><span id="pu-clock"></span><i id="pu-play"></i></div><div class="pu-body" id="pu-body"></div><div class="pu-vol" id="pu-vol"><i></i></div>';
    document.body.appendChild(ui);
    const body = $("#pu-body", ui), bg = $(".pu-bg", ui);
    let vizOn = false, bins = new Array(16).fill(0), raf = 0;

    const screen = () => stack[stack.length - 1];
    function clock() { const d = new Date(); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
    setInterval(() => { const c = $("#pu-clock", ui); if (c) c.textContent = clock(); const lc = $("#pu-lockclock"); if (lc) lc.textContent = clock(); }, 4000);

    function setBg() {
        bg.style.backgroundImage = T.cover ? `url("${T.cover.replace(/"/g, "%22")}")` : "";
        bg.classList.toggle("has", !!T.cover);
    }
    function render() {
        const s = asleep ? "sleep" : locked ? "lock" : screen();
        ui.dataset.s = s;
        $("#pu-title", ui).textContent = { now: "Now Playing", menu: "AERO pod", music: "Music", viz: "Visualiser", sleep: "", lock: "" }[s] || "AERO pod";
        $("#pu-clock", ui).textContent = clock(); $("#pu-play", ui).dataset.on = T.playing ? "1" : "";
        if (s === "now") {
            const pct = T.dur ? (T.pos / T.dur * 100) : 0;
            body.innerHTML = `<div class="pn-cover"><img alt="" src="${esc(T.cover)}" onerror="this.style.opacity=0"><i class="pn-refl"></i></div><div class="pn-t">${esc(T.title || "Nothing playing")}</div><div class="pn-a">${esc(T.artist || "Press the centre to play")}</div><div class="pn-bar" id="pn-bar"><i style="width:${pct}%"></i></div><div class="pn-tm"><span id="pn-pos">${fmt(T.pos)}</span><span id="pn-dur">-${fmt(Math.max(0, T.dur - T.pos))}</span></div>`;
            stopViz();
        } else if (s === "menu") {
            body.innerHTML = `<ul class="pm">${MENU.map((m, i) => `<li data-i="${i}" class="${i === sel.menu ? "on" : ""}"><span>${m[0]}</span><em>›</em></li>`).join("")}</ul>`; stopViz();
        } else if (s === "music") {
            body.innerHTML = songs.length ? `<ul class="pm pm-songs">${songs.map((x, i) => `<li data-i="${i}" class="${i === sel.music ? "on" : ""}${x.id === T.id ? " cur" : ""}"><img alt="" src="${esc(x.cover)}"><span><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></span></li>`).join("")}</ul>` : '<div class="pn-a" style="margin-top:40px">Loading your music…</div>';
            stopViz();
        } else if (s === "viz") {
            body.innerHTML = `<canvas id="pv" width="280" height="250"></canvas><div class="pn-t pv-t">${esc(T.title || "Nothing playing")}</div><div class="pn-a">${esc(T.artist)}</div>`; startViz();
        } else if (s === "sleep") { body.innerHTML = ""; stopViz(); }
        else if (s === "lock") { body.innerHTML = `<div class="pl-clock" id="pu-lockclock">${clock()}</div><div class="pl-date">${new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</div><div class="pl-hint">Press the centre to unlock</div>`; stopViz(); }
        const cur = $(".pm .on", body); if (cur) cur.scrollIntoView({ block: "nearest" });
    }
    function progressOnly() {
        if (screen() !== "now" || asleep || locked || ui.hidden) return;
        const bar = $("#pn-bar i", ui); if (!bar) return;
        bar.style.width = (T.dur ? T.pos / T.dur * 100 : 0) + "%"; $("#pn-pos").textContent = fmt(T.pos); $("#pn-dur").textContent = "-" + fmt(Math.max(0, T.dur - T.pos));
    }
    function startViz() {
        vizOn = true; cmd("fft", { on: true });
        cancelAnimationFrame(raf);
        const c = $("#pv", ui); if (!c) return; const g = c.getContext("2d");
        const draw = () => {
            if (!vizOn) return;
            g.clearRect(0, 0, c.width, c.height); const w = c.width / 16;
            for (let i = 0; i < 16; i++) {
                const h = Math.max(4, (bins[i] / 255) * (c.height - 20)), x = i * w + 3, y = c.height - h;
                const gr = g.createLinearGradient(0, y, 0, c.height); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(80,200,255,.55)");
                g.fillStyle = gr; g.beginPath(); g.roundRect ? g.roundRect(x, y, w - 6, h, 6) : g.rect(x, y, w - 6, h); g.fill();
            }
            raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
    }
    function stopViz() { if (!vizOn) return; vizOn = false; cancelAnimationFrame(raf); cmd("fft", { on: false }); }

    /* ---------- player ---------- */
    function cmd(op, extra = {}) { try { player?.contentWindow?.postMessage({ aero: "pod-cmd", op, ...extra }, location.origin); } catch { /* not ready */ } }
    function startPlayer() {
        if (player) return;
        player = document.createElement("iframe"); player.id = "pod-player"; player.title = "Music"; player.hidden = true; player.setAttribute("allow", "autoplay");
        player.src = "apps/media-player/index.html"; document.body.appendChild(player);
        player.addEventListener("load", () => { cmd("state"); cmd("list"); setTimeout(() => { cmd("list"); cmd("state"); }, 1500); });
    }
    addEventListener("message", e => {
        if (e.origin !== location.origin) return; const d = e.data || {};
        if (d.aero === "pod-state") {
            const was = T.cover; Object.assign(T, { id: d.id, title: d.title, artist: d.artist, cover: d.cover, pos: d.pos, dur: d.dur, playing: d.playing, vol: d.vol });
            if (T.cover !== was) { setBg(); tell({ aero: "pod-bg", cover: T.cover }); }
            const key = d.id + "|" + d.playing; if (key !== render.k) { render.k = key; if (!ui.hidden) render(); } else progressOnly();
            $("#pu-play", ui).dataset.on = T.playing ? "1" : "";
        } else if (d.aero === "pod-list") { songs = d.songs || []; if (screen() === "music" && !ui.hidden) render(); }
        else if (d.aero === "pod-fft") bins = d.bins || bins;
        else if (d.aero === "pod-nav") nav(d.op, d.d);
    });

    /* ---------- visibility + navigation ---------- */
    function show(name) {
        if (name) { if (name === "menu") stack = ["now", "menu"]; else if (name === "now") stack = ["now"]; else stack = ["now", "menu", name]; }
        window.aeroPhone?.closeLauncher?.(); closeWindows();
        ui.hidden = false; render();
    }
    function hide() { ui.hidden = true; stopViz(); }
    const openWins = () => [...document.querySelectorAll(".app-window")].filter(w => getComputedStyle(w).display !== "none");
    function closeWindows() { openWins().forEach(w => w.querySelector('[id$="-minimise"]')?.click()); }
    const launcherOpen = () => { const L = document.getElementById("phone-launcher"); return !!L && !L.hidden; };
    function activate() {
        const s = screen();
        if (s === "menu") {
            const k = MENU[sel.menu][1];
            if (k === "now") show("now");
            else if (k === "music") { cmd("list"); stack.push("music"); render(); }
            else if (k === "viz") { stack.push("viz"); render(); }
            else if (k === "apps") { hide(); window.aeroPhone?.launcher?.(); }
            else if (k === "settings") { hide(); window.openApplication?.("settings"); }
            else if (k === "sleep") sleep();
        } else if (s === "music") { const x = songs[sel.music]; if (x) { cmd("play", { id: x.id }); show("now"); } }
        else cmd("toggle");
    }
    function sleep() { asleep = true; render(); tell({ aero: "pod-sleep", on: true }); }
    function wake() { asleep = false; locked = true; render(); tell({ aero: "pod-sleep", on: false }); }
    function nav(op, d) {
        if (asleep) { if (op === "home" || op === "back" || op === "scroll" || op === "power" || op === "play" || op === "next" || op === "prev") wake(); return; }
        if (op === "power") { sleep(); return; }
        if (locked) { if (op === "home") { locked = false; render(); } return; }
        if (op === "play") { cmd("toggle"); return; } if (op === "next") { cmd("next"); return; } if (op === "prev") { cmd("prev"); return; }
        if (ui.hidden) {
            if (op === "back") { if (launcherOpen() || openWins().length) show("menu"); else show("menu"); }
            else if (op === "home") { const L = launcherOpen(); if (L) window.aeroPhone?.closeLauncher?.(); else window.aeroPhone?.launcher?.(); }
            else if (op === "scroll") scrollApp((+d || 0) * 46);
            return;
        }
        const s = screen();
        if (op === "scroll") {
            const n = Math.sign(+d || 0);
            if (s === "menu") { sel.menu = (sel.menu + n + MENU.length) % MENU.length; render(); }
            else if (s === "music" && songs.length) { sel.music = Math.max(0, Math.min(songs.length - 1, sel.music + n)); render(); }
            else { cmd("volume", { d: n * 0.05 }); showVol(Math.max(0, Math.min(1, T.vol + n * 0.05))); }
        } else if (op === "home") activate();
        else if (op === "back") { if (stack.length > 1) { stack.pop(); render(); } else { stack = ["now", "menu"]; render(); } }
    }
    function showVol(v) { const el = $("#pu-vol", ui); el.firstChild.style.width = Math.round(v * 100) + "%"; el.classList.add("show"); clearTimeout(volShow); volShow = setTimeout(() => el.classList.remove("show"), 900); T.vol = v; }
    function scrollApp(d) {
        const L = document.getElementById("phone-launcher");
        if (L && !L.hidden) { const b = $(".pl-body", L); if (b) b.scrollTop += d; return; }
        const w = openWins()[0], f = w?.querySelector("iframe");
        if (f) { try { f.contentWindow.scrollBy({ top: d }); } catch { /* ignore */ } } else document.getElementById("desktop-icons")?.scrollBy?.({ top: d });
    }
    // touching the screen works too
    ui.addEventListener("click", e => {
        if (asleep) { wake(); return; } if (locked) { locked = false; render(); return; }
        const li = e.target.closest("li[data-i]"); if (li) { const i = +li.dataset.i; if (screen() === "menu") sel.menu = i; else sel.music = i; activate(); return; }
        const bar = e.target.closest("#pn-bar"); if (bar) { const r = bar.getBoundingClientRect(); cmd("seek", { f: (e.clientX - r.left) / r.width }); return; }
        if (screen() === "now" && e.target.closest(".pn-cover")) cmd("toggle");
    });
    addEventListener("keydown", e => {
        if (ui.hidden || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
        const m = { ArrowUp: ["scroll", -1], ArrowDown: ["scroll", 1], ArrowLeft: ["prev"], ArrowRight: ["next"], Enter: ["home"], Escape: ["back"], Backspace: ["back"], " ": ["play"] }[e.key];
        if (m) { e.preventDefault(); e.stopImmediatePropagation(); nav(m[0], m[1]); }
    }, true);

    /* ---------- hook into the OS ---------- */
    const wrapOpen = () => {
        const o = window.openApplication; if (typeof o !== "function" || o.__pod) return;
        const w = function (id, ...rest) { if (id === "media-player") { show("now"); return; } hide(); return o.call(this, id, ...rest); }; w.__pod = true; window.openApplication = w;
    };
    addEventListener("aero:window-open", () => hide());
    addEventListener("aero:window-close", () => { setTimeout(() => { if (!openWins().length && !launcherOpen() && ui.hidden) show("menu"); }, 120); });
    const accent = () => { const m = /hsl\((\d+)/.exec(getComputedStyle(root).getPropertyValue("--lm-accent") || ""); return m ? +m[1] : null; };
    setInterval(() => { const h = accent(); if (h != null && h !== accent.l) { accent.l = h; tell({ aero: "pod-hue", hue: h }); } }, 3000);
    const boot = setInterval(() => {
        const dsk = document.getElementById("desktop"); if (!dsk || dsk.inert || ready) return;
        ready = true; clearInterval(boot); wrapOpen(); startPlayer(); show("now");
    }, 400);
    tell({ aero: "pod-ready" });
})();
