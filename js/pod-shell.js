/* AERO pod shell (pod.html): fits the player to the window, draws the backdrop, runs the click wheel, colours, clip and record.
   The OS and the pod's menus live in #pod-screen (js/aero-pod.js). */
(() => {
    "use strict";
    const root = document.documentElement, shell = document.getElementById("pod-shell"), screen = document.getElementById("pod-screen"), wheel = document.getElementById("pod-wheel");
    const SK = "aeroSystemSettingsV1", $ = id => document.getElementById(id);
    const coarse = matchMedia("(pointer: coarse)").matches;
    try { const s = JSON.parse(localStorage.getItem(SK)) || {}; if (s.podMode !== "on") { s.podMode = "on"; localStorage.setItem(SK, JSON.stringify(s)); } } catch { /* ignore */ }
    const lsGet = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

    /* ---------- fit (pocket mode on phones: bigger, no toolbar clutter) ---------- */
    let S = 1;
    function fit() {
        const cap = coarse ? 1.7 : 1, reserve = innerWidth < 520 && coarse ? 54 : 64;
        S = Math.max(.3, Math.min(cap, (innerHeight - reserve - 14) / 680, (innerWidth - 16) / 380));
        shell.style.transform = `translate(-50%,-50%) scale(${S.toFixed(3)})`;
        shell.style.top = `calc(50% - ${reserve / 2 - 4}px)`;
        document.getElementById("pod-floor").style.bottom = `${Math.max(2, (innerHeight - 680 * S) / 2 - 20 + 8)}px`;
    }
    shell.style.cssText += ";position:fixed;left:50%;margin:0;transform-origin:50% 50%";
    fit(); addEventListener("resize", fit);

    /* ---------- backdrop: bubbles ---------- */
    const bg = $("pod-bg");
    for (let i = 0; i < 14; i++) {
        const b = document.createElement("i"); b.className = "pod-bub";
        const sz = 18 + Math.random() * 70;
        b.style.cssText = `--x:${(Math.random() * 100).toFixed(1)}%;--s:${sz.toFixed(0)}px;--d:${(16 + Math.random() * 18).toFixed(1)}s;--w:${(-Math.random() * 30).toFixed(1)}s;--dx:${(Math.random() * 80 - 40).toFixed(0)}px`;
        bg.appendChild(b);
    }

    /* ---------- colours ---------- */
    const COL = { aqua: [199, "85%"], lime: [95, "75%"], pink: [330, "80%"], silver: [210, "8%"] };
    let colour = lsGet("aeroPodColour", "aqua"), autoHue = 199;
    function paint() {
        const c = colour === "auto" ? [autoHue, "80%"] : COL[colour] || COL.aqua;
        root.style.setProperty("--ph", c[0]); root.style.setProperty("--ps", c[1]);
        document.querySelectorAll("#pod-bar .sw").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.c === colour)));
    }
    function setColour(c) { colour = c; lsSet("aeroPodColour", c); paint(); }
    document.querySelectorAll("#pod-bar .sw").forEach(b => b.addEventListener("click", () => setColour(b.dataset.c)));
    paint();

    /* ---------- wheel: scroll steps, tick sound, finger glow ---------- */
    const send = (op, d) => { try { screen.contentWindow.postMessage({ aero: "pod-nav", op, d }, location.origin); } catch { /* not ready */ } };
    let snd = lsGet("aeroPodClicks", "1") === "1", ac = null;
    const sndBtn = $("pb-snd"); sndBtn.setAttribute("aria-pressed", String(snd));
    sndBtn.addEventListener("click", () => { snd = !snd; lsSet("aeroPodClicks", snd ? "1" : "0"); sndBtn.setAttribute("aria-pressed", String(snd)); });
    function tick(strong) {
        try { navigator.vibrate?.(strong ? 8 : 4); } catch { /* ignore */ }
        if (!snd) return;
        try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
            const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
            o.type = "square"; o.frequency.setValueAtTime(strong ? 1500 : 2100, t); o.frequency.exponentialRampToValueAtTime(strong ? 700 : 900, t + .018);
            g.gain.setValueAtTime(strong ? .07 : .045, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03);
            o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .035);
        } catch { /* ignore */ }
    }
    const glow = $("pod-glow");
    function glowAt(deg) { const r = 66, a = deg * Math.PI / 180; glow.style.left = `${85 + r * Math.cos(a)}px`; glow.style.top = `${85 + r * Math.sin(a)}px`; glow.classList.add("on"); }
    wheel.querySelector(".c").addEventListener("click", () => { tick(true); send("home"); });
    $("pod-pwr").addEventListener("click", () => { tick(true); send("power"); });
    let g = null;
    const ang = (e, r) => Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    wheel.addEventListener("pointerdown", e => {
        if (e.target.closest(".c")) return;
        const r = wheel.getBoundingClientRect(), a = ang(e, r); g = { a0: a, a, acc: 0, moved: false, r }; wheel.setPointerCapture?.(e.pointerId); glowAt(a);
    });
    wheel.addEventListener("pointermove", e => {
        if (!g) return;
        const a = ang(e, g.r); let d = a - g.a; if (d > 180) d -= 360; if (d < -180) d += 360; g.a = a; g.acc += d; glowAt(a);
        while (Math.abs(g.acc) > 16) { g.moved = true; const n = Math.sign(g.acc); g.acc -= n * 16; send("scroll", n); tick(false); }
    });
    const up = () => { glow.classList.remove("on"); if (!g) return; const s = g; g = null; if (s.moved) return; const a = s.a0; tick(true); send(a < -135 || a > 135 ? "prev" : a < -45 ? "back" : a <= 45 ? "next" : "play"); };
    wheel.addEventListener("pointerup", up); wheel.addEventListener("pointercancel", () => { g = null; glow.classList.remove("on"); });
    wheel.addEventListener("wheel", e => { e.preventDefault(); send("scroll", Math.sign(e.deltaY)); tick(false); }, { passive: false });
    addEventListener("keydown", e => {
        const m = { ArrowUp: ["scroll", -1], ArrowDown: ["scroll", 1], ArrowLeft: ["prev"], ArrowRight: ["next"], Enter: ["home"], Escape: ["back"], Backspace: ["back"], " ": ["play"] }[e.key];
        if (m && !/^(INPUT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); send(m[0], m[1]); }
    });

    /* ---------- messages from the screen ---------- */
    addEventListener("message", e => {
        if (e.origin !== location.origin || e.source !== screen.contentWindow) return; const d = e.data || {};
        if (d.aero === "pod-bg") { const t = $("pod-tint"); if (d.cover) { t.style.backgroundImage = `url("${String(d.cover).replace(/"/g, "%22")}")`; t.classList.add("on"); } else t.classList.remove("on"); }
        else if (d.aero === "pod-hue") { autoHue = +d.hue || 199; if (colour === "auto") paint(); }
        else if (d.aero === "pod-colour" && (COL[d.name] || d.name === "auto")) setColour(d.name);
    });

    /* ---------- clip: picture or 8 s recording of the pod (asks the browser for this tab) ---------- */
    async function stream() {
        if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("This browser can't capture the page.");
        const st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: false, preferCurrentTab: true, selfBrowserSurface: "include" });
        const v = document.createElement("video"); v.muted = true; v.srcObject = st; await v.play();
        await new Promise(r => setTimeout(r, 350)); return { st, v };
    }
    function crop(v, c) {
        const r = shell.getBoundingClientRect(), k = v.videoWidth / innerWidth, pad = 14;
        const x = Math.max(0, (r.left - pad) * k), y = Math.max(0, (r.top - pad) * k), w = Math.min(v.videoWidth - x, (r.width + pad * 2) * k), h = Math.min(v.videoHeight - y, (r.height + pad * 2) * k);
        if (c.width !== Math.round(w)) { c.width = Math.round(w); c.height = Math.round(h); }
        c.getContext("2d").drawImage(v, x, y, w, h, 0, 0, c.width, c.height);
    }
    const save = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    $("pb-shot").addEventListener("click", async () => {
        try { const { st, v } = await stream(); const c = document.createElement("canvas"); crop(v, c); st.getTracks().forEach(t => t.stop()); c.toBlob(b => b && save(b, `AERO pod ${stamp()}.png`), "image/png"); }
        catch (e) { flash(String(e.message || "Capture was cancelled.")); }
    });
    $("pb-rec").addEventListener("click", async () => {
        try {
            const { st, v } = await stream(), c = document.createElement("canvas"); crop(v, c);
            const rec = new MediaRecorder(c.captureStream(30), { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm", videoBitsPerSecond: 4e6 }), parts = [];
            rec.ondataavailable = e => e.data.size && parts.push(e.data);
            rec.onstop = () => { st.getTracks().forEach(t => t.stop()); save(new Blob(parts, { type: "video/webm" }), `AERO pod ${stamp()}.webm`); $("pb-rec").textContent = "⏺ 8 s"; };
            let on = true; (function loop() { if (on) { crop(v, c); requestAnimationFrame(loop); } })();
            rec.start(); const b = $("pb-rec"); let n = 8; b.textContent = `⏺ ${n}`; const iv = setInterval(() => { n--; b.textContent = `⏺ ${n}`; if (n <= 0) { clearInterval(iv); on = false; rec.stop(); } }, 1000);
        } catch (e) { flash(String(e.message || "Capture was cancelled.")); }
    });
    function flash(msg) { const b = $("pb-shot"); b.title = msg; b.animate([{ background: "#ffd0d0" }, { background: "" }], 900); }
    $("pb-full").addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.().catch(() => { /* ignore */ }); });
    if (coarse && innerWidth < 520) $("pb-rec").hidden = $("pb-shot").hidden = true; // phones: screenshots come from the phone itself
})();
