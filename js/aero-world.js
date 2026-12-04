/* AERO OS living world: real-calendar seasons, water ripples, and a pet that evolves with how you use the OS */
(() => {
    "use strict";
    const root = document.documentElement;
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
    const settings = () => read("aeroSystemSettingsV1", {});
    const flat = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root.classList.contains("a11y-flat");

    /* ---------- Seasons ---------- */
    function seasonFor(d = new Date()) {
        const m = d.getMonth() + 1, day = d.getDate();
        if (m === 12 && day === 31 || m === 1 && day === 1) return "newyear";
        if (m === 12 && day >= 24 && day <= 26) return "christmas";
        if (m === 10 && day >= 28 || m === 11 && day === 1 && false) return "halloween";
        if (m === 12 || m === 1 || m === 2) return "winter";
        if (m >= 3 && m <= 5) return "spring";
        if (m >= 6 && m <= 8) return "summer";
        return "autumn";
    }
    const forced = new URLSearchParams(location.search).get("season");
    const current = () => { const s = forced || settings().season || "auto"; return s === "auto" ? seasonFor() : s; };

    const cv = document.createElement("canvas"); cv.id = "season-fx"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    const g = cv.getContext("2d");
    let parts = [], rockets = [], season = "off", raf = 0, last = 0, lights = null;
    const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
    size(); addEventListener("resize", size);

    const LEAF = ["#d9531e", "#e8a23a", "#b5391b", "#f0c14b", "#8c4a1c"], PETAL = ["#ffc2d6", "#ffd9e6", "#fff0f5", "#ffaec9"];
    function spawn() {
        const w = cv.width, r = Math.random;
        switch (season) {
            case "autumn": return { x: r() * w, y: -20, vx: -10 + r() * 30, vy: 28 + r() * 40, s: 7 + r() * 8, rot: r() * 6, vr: -2 + r() * 4, c: LEAF[Math.floor(r() * LEAF.length)], k: "leaf", ph: r() * 6 };
            case "spring": return { x: r() * w, y: -20, vx: 15 + r() * 30, vy: 22 + r() * 30, s: 4 + r() * 4, rot: r() * 6, vr: -3 + r() * 6, c: PETAL[Math.floor(r() * PETAL.length)], k: "petal", ph: r() * 6 };
            case "summer": return { x: r() * w, y: cv.height * (.5 + r() * .5), vx: -8 + r() * 16, vy: -6 + r() * 12, s: 1.6 + r() * 2, c: "#fff7a8", k: "fly", ph: r() * 6, life: 4 + r() * 5 };
            case "halloween": return { x: -30, y: 40 + r() * cv.height * .5, vx: 60 + r() * 80, vy: 0, s: 9 + r() * 7, k: "bat", ph: r() * 6, c: "#1b0f2a" };
            case "winter": case "christmas": case "newyear": return { x: r() * w, y: -10, vx: -12 + r() * 24, vy: 30 + r() * 55, s: 1.5 + r() * 3, k: "snow", ph: r() * 6, c: "#fff" };
        }
    }
    const rate = () => ({ autumn: 7, spring: 6, summer: 5, halloween: 1.2, winter: 28, christmas: 40, newyear: 12 }[season] || 0);
    function firework() { const x = 120 + Math.random() * (cv.width - 240), hue = Math.floor(Math.random() * 360); rockets.push({ x, y: cv.height, ty: 80 + Math.random() * cv.height * .35, vy: -420, hue, boom: false }); }
    let acc = 0, fwT = 0;
    function drawLeaf(p) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.beginPath(); g.moveTo(0, -p.s); g.quadraticCurveTo(p.s * .9, -p.s * .2, 0, p.s); g.quadraticCurveTo(-p.s * .9, -p.s * .2, 0, -p.s); g.fill(); g.strokeStyle = "rgba(60,20,0,.4)"; g.beginPath(); g.moveTo(0, -p.s); g.lineTo(0, p.s); g.stroke(); g.restore(); }
    function frame(t) {
        raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; g.clearRect(0, 0, cv.width, cv.height);
        if (document.hidden) return;
        acc += dt * rate(); while (acc >= 1) { acc--; const p = spawn(); if (p && parts.length < 220) parts.push(p); }
        parts.forEach(p => {
            p.ph += dt * 2;
            if (p.k === "snow") { p.x += (p.vx + Math.sin(p.ph) * 14) * dt; p.y += p.vy * dt; g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); }
            else if (p.k === "leaf") { p.x += (p.vx + Math.sin(p.ph) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; drawLeaf(p); }
            else if (p.k === "petal") { p.x += (p.vx + Math.sin(p.ph) * 20) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.s, p.s * .55, 0, 0, 7); g.fill(); g.restore(); }
            else if (p.k === "fly") { p.x += (p.vx + Math.sin(p.ph) * 14) * dt; p.y += (p.vy + Math.cos(p.ph * .8) * 12) * dt; p.life -= dt; const a = Math.max(0, Math.min(1, p.life, 4 - p.life * 0)) * (.5 + .5 * Math.sin(p.ph * 3)); g.fillStyle = `rgba(255,247,168,${a * (root.dataset.tod === "night" || root.dataset.tod === "dusk" ? 1 : .45)})`; g.shadowColor = "#fff7a8"; g.shadowBlur = 10; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 7); g.fill(); g.shadowBlur = 0; }
            else if (p.k === "bat") { p.x += p.vx * dt; p.y += Math.sin(p.ph * 3) * 40 * dt; const f = Math.sin(p.ph * 9) * .6; g.fillStyle = p.c; g.beginPath(); g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x - p.s, p.y - p.s * (1 + f), p.x - p.s * 1.6, p.y); g.quadraticCurveTo(p.x - p.s, p.y + p.s * .3, p.x, p.y + p.s * .5); g.quadraticCurveTo(p.x + p.s, p.y + p.s * .3, p.x + p.s * 1.6, p.y); g.quadraticCurveTo(p.x + p.s, p.y - p.s * (1 + f), p.x, p.y); g.fill(); }
        });
        parts = parts.filter(p => p.y < cv.height + 30 && p.x < cv.width + 60 && p.x > -60 && !(p.life <= 0));
        if (season === "newyear") {
            fwT -= dt; if (fwT <= 0) { firework(); fwT = .5 + Math.random() * 1.1; }
            rockets.forEach(r => { if (!r.boom) { r.y += r.vy * dt; g.fillStyle = `hsl(${r.hue},100%,80%)`; g.fillRect(r.x - 1, r.y, 2, 10); if (r.y <= r.ty) { r.boom = true; r.sparks = Array.from({ length: 46 }, (_, i) => { const a = i / 46 * 6.283, s = 90 + Math.random() * 110; return { x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1 }; }); try { window.aeroSound?.play?.("pop"); } catch { /* ignore */ } } } else { r.sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; s.vx *= .985; s.l -= dt * .75; g.fillStyle = `hsla(${r.hue},100%,70%,${Math.max(0, s.l)})`; g.beginPath(); g.arc(s.x, s.y, 2.2, 0, 7); g.fill(); }); r.sparks = r.sparks.filter(s => s.l > 0); } });
            rockets = rockets.filter(r => !r.boom || r.sparks.length);
        }
    }
    function garland(on) {
        lights?.remove(); lights = null; if (!on) return;
        lights = document.createElement("div"); lights.id = "xmas-lights"; lights.setAttribute("aria-hidden", "true");
        const n = Math.ceil(innerWidth / 38); lights.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--c:${["#ff4d4d", "#ffd24a", "#5bd68a", "#59b8ff"][i % 4]};--d:${(i * .27) % 2}s;--y:${Math.abs(Math.sin(i / 3.2)) * 14}px"></i>`).join("");
        document.body.appendChild(lights);
    }
    function apply(name) {
        season = name || current(); root.dataset.season = season; parts = []; rockets = [];
        const off = season === "off" || settings().seasonFx === false || flat();
        if (off) { cancelAnimationFrame(raf); raf = 0; g.clearRect(0, 0, cv.width, cv.height); garland(false); return; }
        if (!raf) raf = requestAnimationFrame(frame); garland(season === "christmas" || season === "winter" && new Date().getDate() >= 20 && new Date().getMonth() === 11);
    }
    window.addEventListener("storage", e => { if (e.key === "aeroSystemSettingsV1") apply(); });
    apply();
    window.aeroSeason = { set: n => apply(n), current: () => season, count: () => parts.length, auto: () => apply() };

    /* ---------- Water ripples ---------- */
    const rc = document.createElement("canvas"); rc.id = "ripple-fx"; rc.setAttribute("aria-hidden", "true"); document.body.appendChild(rc);
    const rg = rc.getContext("2d"); let rings = [], rl = 0, lx = -999, ly = -999, rraf = 0;
    const rsize = () => { rc.width = innerWidth; rc.height = innerHeight; }; rsize(); addEventListener("resize", rsize);
    function ring(x, y, big) { if (rings.length > 40) rings.shift(); rings.push({ x, y, r: 4, a: big ? .6 : .38, max: big ? 90 : 56 }); if (!rraf) rraf = requestAnimationFrame(rdraw); }
    function rdraw() {
        rg.clearRect(0, 0, rc.width, rc.height);
        rings.forEach(o => { o.r += 1.7; o.a -= .0085 * (60 / o.max) * 1.2; rg.lineWidth = 2; rg.strokeStyle = `rgba(210,245,255,${Math.max(0, o.a)})`; rg.beginPath(); rg.arc(o.x, o.y, o.r, 0, 7); rg.stroke(); rg.strokeStyle = `rgba(120,200,240,${Math.max(0, o.a * .6)})`; rg.beginPath(); rg.arc(o.x, o.y, o.r * .72, 0, 7); rg.stroke(); });
        rings = rings.filter(o => o.a > 0 && o.r < o.max); rraf = rings.length ? requestAnimationFrame(rdraw) : 0; if (!rraf) rg.clearRect(0, 0, rc.width, rc.height);
    }
    let down = false;
    addEventListener("pointerdown", e => { down = !!e.target.closest?.(".window-titlebar"); }, true);
    addEventListener("pointerup", () => { down = false; }, true);
    addEventListener("pointermove", e => {
        if (flat() || settings().ripples === false) return;
        const t = e.target; const onGlass = down || t.id === "desktop" || t.id === "wallpaper-layer" || t.id === "desktop-icons" || t.classList?.contains("wallpaper") || t.id === "desktop-background";
        if (!onGlass) return; const d = Math.hypot(e.clientX - lx, e.clientY - ly); const now = performance.now();
        if (d < (down ? 38 : 56) || now - rl < 60) return; rl = now; lx = e.clientX; ly = e.clientY; ring(lx, ly, down);
    }, { passive: true });
    window.aeroRipples = { ring, count: () => rings.length };

    /* ---------- Pet evolution ---------- */
    const PKEY = "aeroPetV1";
    const CATS = { games: "gamer", terminal: "hacker", notepad: "writer", notes: "writer", mail: "writer", todo: "writer", paint: "artist", photolab: "artist", synth: "musician", blocks: "builder", "media-player": "listener", tube: "listener", radio: "listener", photos: "artist" };
    const BADGE = { gamer: "🎮", hacker: "💻", writer: "✒️", artist: "🎨", musician: "🎵", builder: "🧱", listener: "🎧", "night owl": "🦉", newcomer: "🥚" };
    const HUE = { gamer: 280, hacker: 110, writer: 30, artist: 330, musician: 200, builder: 50, listener: 170, "night owl": 240, newcomer: 0 };
    const pet = Object.assign({ opens: {}, hours: Array(24).fill(0), total: 0 }, read(PKEY, {}));
    const persona = () => {
        if (pet.total < 6) return "newcomer";
        const night = [22, 23, 0, 1, 2, 3, 4, 5].reduce((a, h) => a + (pet.hours[h] || 0), 0);
        if (night / Math.max(1, pet.total) > .35) return "night owl";
        const tally = {}; Object.entries(pet.opens).forEach(([a, n]) => { const k = CATS[a]; if (k) tally[k] = (tally[k] || 0) + n; });
        const best = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]; return best ? best[0] : "newcomer";
    };
    function stage() { const fed = Number((read("aeroTankV1", {}) || {}).fed) || 0; return fed >= 60 ? "Elder" : fed >= 20 ? "Adult" : fed >= 5 ? "Juvenile" : "Fry"; }
    function paintPet() {
        const head = document.querySelector("#fish-tank .ft-head span"); const p = persona();
        if (head) { head.textContent = `🐠 ${BADGE[p]} ${p[0].toUpperCase()}${p.slice(1)} · ${stage()}`; head.title = "Your fish changes with how you use AERO OS. Feed it to help it grow."; }
        const cvn = document.querySelector("#fish-tank canvas"); if (cvn) cvn.style.filter = p === "newcomer" ? "" : `hue-rotate(${HUE[p] % 360}deg) saturate(1.1)`;
    }
    window.addEventListener("aero:window-open", e => { const id = e.detail; if (typeof id !== "string") return; pet.opens[id] = (pet.opens[id] || 0) + 1; pet.hours[new Date().getHours()]++; pet.total++; try { localStorage.setItem(PKEY, JSON.stringify(pet)); } catch { /* ignore */ } paintPet(); });
    setTimeout(paintPet, 1500); setInterval(paintPet, 8000);
    window.aeroPet = { persona, stage, data: () => pet, paint: paintPet };

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        const m = l.match(/^season\s*(\w*)$/);
        if (m) { const n = m[1]; if (!n) window.aeroNotify?.("Season", `Now: ${season}. Try: season autumn | spring | summer | winter | christmas | newyear | halloween | off | auto`); else if (n === "auto") { apply(); } else apply(n === "off" ? "off" : n); return true; }
        if (l === "pet") { window.aeroNotify?.("Your fish", `${persona()} · ${stage()}`); return true; }
        return prev ? prev(l) : false;
    };
})();
