/* ========================================
   AERO OS v2.6.5 - ALIVE
   Rain running down the glass, lightning that lights the windows,
   a talkative desktop companion, and an ambient soundscape.
   ======================================== */
(() => {
    "use strict";
    const root = document.documentElement;
    const desktop = document.getElementById("desktop");
    if (!desktop) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
    const settings = () => read("aeroSystemSettingsV1", {});

    /* ---------- Rain on the glass ---------- */
    const cv = document.createElement("canvas"); cv.id = "glass-rain"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    const g = cv.getContext("2d"); let drops = [], raf = 0, last = 0;
    const raining = () => ["rain", "storm"].includes(root.dataset.weather) && settings().glassRain !== false;
    function resize() { cv.width = innerWidth; cv.height = innerHeight; }
    addEventListener("resize", resize); resize();
    function spawn(n) { for (let i = 0; i < n; i++) drops.push({ x: Math.random() * cv.width, y: Math.random() * cv.height * 0.9, r: 1.5 + Math.random() * 3.2, vy: 0, wait: 0.4 + Math.random() * 3, trail: [] }); }
    function frame(t) {
        raf = 0; if (!raining() && !drops.length) { g.clearRect(0, 0, cv.width, cv.height); return; }
        const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
        g.clearRect(0, 0, cv.width, cv.height);
        if (raining() && drops.length < (root.dataset.weather === "storm" ? 90 : 55) && Math.random() < 0.5) spawn(1);
        drops = drops.filter(d => {
            d.wait -= dt; if (d.wait <= 0) { d.vy = Math.min(220, d.vy + (60 + d.r * 25) * dt); d.y += d.vy * dt; d.x += Math.sin(d.y * 0.04) * 0.25; if (d.vy > 30) d.trail.push({ x: d.x, y: d.y }); if (Math.random() < 0.02) d.wait = 0.3 + Math.random(); if (d.vy > 60 && Math.random() < 0.015) { d.vy *= 0.2; d.wait = 0.4; } }
            if (d.trail.length > 24) d.trail.shift();
            if (d.y > cv.height + 10 || (!raining() && d.y > cv.height * 0.3 && Math.random() < 0.02)) return false;
            if (d.trail.length > 1) { g.strokeStyle = "rgba(225,243,255,.4)"; g.lineWidth = d.r * 0.7; g.beginPath(); g.moveTo(d.trail[0].x, d.trail[0].y); d.trail.forEach(p => g.lineTo(p.x, p.y)); g.stroke(); }
            const gr = g.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.3, 0.2, d.x, d.y, d.r * 1.4); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(0.4, "rgba(190,225,255,.55)"); gr.addColorStop(1, "rgba(120,170,220,.08)");
            g.fillStyle = gr; g.beginPath(); g.ellipse(d.x, d.y, Math.max(0.01, d.r), Math.max(0.01, d.r) * 1.25, 0, 0, 7); g.fill(); return true;
        });
        if (!document.hidden) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!reduced.matches && !raf && (raining() || drops.length)) raf = requestAnimationFrame(frame); }
    new MutationObserver(() => { kick(); ambience.update(); }).observe(root, { attributes: true, attributeFilter: ["data-weather", "data-tod"] });
    document.addEventListener("visibilitychange", kick);

    /* ---------- Lightning lights the windows ---------- */
    const veil = document.getElementById("weather-veil");
    if (veil) new MutationObserver(() => {
        if (!veil.classList.contains("flash")) return;
        document.querySelectorAll(".app-window").forEach(w => w.classList.add("lit")); setTimeout(() => document.querySelectorAll(".app-window.lit").forEach(w => w.classList.remove("lit")), 260);
        ambience.thunder();
    }).observe(veil, { attributes: true, attributeFilter: ["class"] });

    /* ---------- Ambient soundscape (Web Audio; no files) ---------- */
    const ambience = (() => {
        let ctx = null, master = null, layers = {}, birdsT = 0;
        const level = () => { const m = read("aeroMixerV1", {}); return (settings().sounds === false) ? 0 : (m.ambient ?? 0); };
        function noiseBuffer(c, seconds = 3, brown = false) { const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; }
        function loopNoise(c, brown, type, freq, q = 0.7) { const s = c.createBufferSource(); s.buffer = noiseBuffer(c, 4, brown); s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const gn = c.createGain(); gn.gain.value = 0; s.connect(f); f.connect(gn); gn.connect(master); s.start(); return { gain: gn, filter: f, src: s }; }
        function build() {
            const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ctx = new A(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
            layers.wind = loopNoise(ctx, true, "lowpass", 420); layers.water = loopNoise(ctx, false, "bandpass", 900, 0.5); layers.rain = loopNoise(ctx, false, "highpass", 3200, 0.4);
            const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 160; lfo.connect(lg); lg.connect(layers.wind.filter.frequency); lfo.start();
            return true;
        }
        function chirp() {
            if (!ctx || ctx.state !== "running" || level() <= 0) return;
            const o = ctx.createOscillator(), gn = ctx.createGain(), t = ctx.currentTime, base = 2200 + Math.random() * 1800;
            o.type = "sine"; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.5), t + 0.09); o.frequency.exponentialRampToValueAtTime(base * 0.9, t + 0.18);
            gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(0.05, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 0.22);
        }
        function cricket() { if (!ctx || ctx.state !== "running") return; const o = ctx.createOscillator(), gn = ctx.createGain(), t = ctx.currentTime; o.type = "triangle"; o.frequency.value = 4300 + Math.random() * 300; gn.gain.value = 0; for (let i = 0; i < 4; i++) { gn.gain.setValueAtTime(0.018, t + i * 0.07); gn.gain.setValueAtTime(0, t + i * 0.07 + 0.035); } o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 0.3); }
        function thunder() { if (!ctx || ctx.state !== "running" || level() <= 0) return; const t = ctx.currentTime + 0.4, s = ctx.createBufferSource(); s.buffer = noiseBuffer(ctx, 2.5, true); const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 180; const gn = ctx.createGain(); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(0.9, t + 0.15); gn.gain.exponentialRampToValueAtTime(0.001, t + 2.4); s.connect(f); f.connect(gn); gn.connect(master); s.start(t); s.stop(t + 2.5); }
        function update() {
            const lv = level();
            if (lv <= 0) { if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.3); clearInterval(birdsT); birdsT = 0; return; }
            if (!ctx && !build()) return; if (ctx.state === "suspended") ctx.resume().catch(() => {});
            const w = root.dataset.weather || "clear", night = ["night", "dusk", "dawn"].includes(root.dataset.tod) && root.dataset.tod !== "dawn", rainy = w === "rain" || w === "storm";
            const t = ctx.currentTime; master.gain.setTargetAtTime(lv * 0.9, t, 0.4);
            layers.wind.gain.gain.setTargetAtTime((w === "storm" ? 0.5 : w === "clear" ? 0.12 : 0.22), t, 1);
            layers.water.gain.gain.setTargetAtTime(rainy ? 0.02 : 0.1, t, 1);
            layers.rain.gain.gain.setTargetAtTime(rainy ? (w === "storm" ? 0.16 : 0.09) : 0, t, 1);
            clearInterval(birdsT); birdsT = setInterval(() => { if (document.hidden) return; if (night) { cricket(); } else if (!rainy && Math.random() < 0.6) { chirp(); if (Math.random() < 0.5) setTimeout(chirp, 180); } }, 1700);
        }
        return { update, thunder, state: () => ({ on: level() > 0, ctx: ctx?.state, weather: root.dataset.weather, tod: root.dataset.tod }) };
    })();
    // browsers only start audio after a gesture
    document.addEventListener("pointerdown", () => ambience.update(), { once: true, capture: true });
    addEventListener("storage", e => { if (e.key === "aeroMixerV1" || e.key === "aeroSystemSettingsV1") ambience.update(); });
    ambience.update();

    /* ---------- Desktop companion ---------- */
    const say = document.createElement("div"); say.id = "fish-say"; say.hidden = true; say.setAttribute("role", "status"); desktop.appendChild(say);
    let sayT = 0, lastSay = 0;
    function speak(text, ms = 4200) {
        if (settings().companion === false || reduced.matches && false) return;
        const tank = document.getElementById("fish-tank"); if (!tank || tank.hidden || getComputedStyle(tank).display === "none") return;
        if (Date.now() - lastSay < 2500) return; lastSay = Date.now();
        say.textContent = text; say.hidden = false; const r = tank.getBoundingClientRect(), d = desktop.getBoundingClientRect();
        say.style.left = `${Math.max(6, Math.min(desktop.clientWidth - 230, r.left - d.left + 8))}px`; say.style.top = `${Math.max(6, r.top - d.top - say.offsetHeight - 10)}px`;
        clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, ms);
    }
    const LINES = {
        games: ["Ooh, games! Try Chess against me. Well, the computer.", "Beat your Snake high score!"], tube: ["Popcorn time? 🍿", "Try the 3D tilt on Aero Tube!"], notes: ["Writing something good?"], calendar: ["Planning something fun?"],
        weather: ["Let's see if it's fish weather."], calc: ["Maths! I only count fish."], paint: ["Ooh, art! Draw me a nice coral."], terminal: ["Hacker mode on. Try the 'adventure' command."], mail: ["You've got mail? ✉"],
        radio: ["Tune in~ 📻"], synth: ["Drop the beat! 🥁"], blocks: ["Build something cool!"], photolab: ["Make it pop!"], clock: ["Tick tock."], todo: ["One thing at a time."], recorder: ["Say something nice!"], chat: ["Bloop bloop!"],
        explorer: ["Digging through your files?"], settings: ["Tweaking things? Try the theme editor!"], "media-player": ["Nice tunes!"], "aero-net": ["Surfing! Try aero://history."]
    };
    window.addEventListener("aero:window-open", e => { const l = LINES[e.detail]; if (l) setTimeout(() => speak(l[Math.floor(Math.random() * l.length)]), 600); });
    const IDLE = ["Press Ctrl+Alt+W for your widgets.", "Throw a window at the edge to snap it!", "Click the water to feed us.", "Ctrl+K opens the command palette.", "Hover a taskbar button for a live preview.", "Try the ambience slider in the volume mixer."];
    setInterval(() => { if (!document.hidden && !desktop.inert && Math.random() < 0.5) speak(IDLE[Math.floor(Math.random() * IDLE.length)]); }, 75000);
    window.addEventListener("aero:weather", e => { const k = root.dataset.weather; if (k === "rain" || k === "storm") speak("Rain! Perfect for fish. 🐟"); else if (k === "snow") speak("Snow! Brrr."); });
    window.aeroAlive = { speak, ambience, rain: () => ({ drops: drops.length, raining: raining() }) };
    // fun: Run box weather overrides
    window.aeroRunExtra2 = l => { const m = l.match(/^weather\s+(clear|cloudy|fog|rain|storm|snow)$/); if (!m) return false; root.dataset.weather = m[1] === "clear" ? "clear" : m[1]; return true; };
})();
