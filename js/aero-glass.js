/* AERO OS v2.8 soft glass: sun-driven light, backdrop tint, specular sweep, Aero Peek,
   taskbar glow, soft tooltips, bokeh + bloom, quality levels, glass login clock.
   Visual rules live in css/glass2.css. */
(() => {
    "use strict";

    const root = document.documentElement;
    const KEY = "aeroSystemSettingsV1";
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || /\bflat\b/.test(root.dataset.a11y || "");

    /* ---------------- quality + the single softness slider ---------------- */

    function quality() {
        const s = read();
        let q = s.glassQuality || "high";
        if (!["high", "balanced", "light"].includes(q)) q = "high";
        if (root.dataset.perf === "on" && q === "high") q = "balanced";
        return q;
    }

    function apply() {
        const s = read();
        root.dataset.glass = quality();
        const soft = clamp((s.glassSoft ?? 65) / 100, 0, 1);
        root.style.setProperty("--g-soft", soft.toFixed(2));
        if (s.glassSun === false) { root.style.setProperty("--g-lx", "0"); root.style.setProperty("--g-len", "1"); }
        else sun();
        bokehOn = s.glassBokeh !== false && quality() !== "light" && !reduced();
        if (!bokehOn) clearBokeh();
        else if (!raf) loop();
    }

    addEventListener("storage", e => { if (e.key === KEY) apply(); });
    new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ["data-perf", "data-a11y"] });

    /* ---------------- the sun (and moon) ---------------- */

    const PHASE_HOUR = { night: 1.5, dawn: 6.2, day: 12, golden: 17.3, dusk: 19.2 };

    function hourNow() {
        const forced = new URLSearchParams(location.search).get("tod");
        if (forced && PHASE_HOUR[forced] != null) return PHASE_HOUR[forced];
        const d = new Date();
        return d.getHours() + d.getMinutes() / 60;
    }

    function sunState(h = hourNow()) {
        const t = (h - 6) / 13;            // 6:00 sunrise → 19:00 sunset
        const day = t > 0 && t < 1;
        const height = day ? Math.sin(Math.PI * t) : 0;   // 0 horizon … 1 noon
        const x = day ? -1 + 2 * t : -0.55;               // −1 left … +1 right (moon sits left)
        const low = day ? 1 - height : 1;
        return { day, height, x, len: day ? 1 + low * 1.5 : 1.4, low };
    }

    function sun() {
        const s = read();
        if (s.glassSun === false) return;
        const st = sunState();
        root.style.setProperty("--g-lx", st.x.toFixed(2));
        root.style.setProperty("--g-len", st.len.toFixed(2));
        root.style.setProperty("--g-sun-angle", `${(112 + st.x * 38).toFixed(0)}deg`);
        const warm = st.day ? clamp((st.low - 0.55) / 0.45, 0, 1) * 0.16 : 0;
        root.style.setProperty("--g-warm", st.day ? `rgba(255,170,95,${warm.toFixed(3)})` : "rgba(110,140,255,0.07)");
        root.style.setProperty("--g-glow", st.day ? `rgba(${Math.round(120 + st.low * 120)},${Math.round(225 - st.low * 55)},255,0.34)` : "rgba(140,170,255,0.3)");
        root.style.setProperty("--g-bx", `${(50 + st.x * 40).toFixed(0)}%`);
        root.style.setProperty("--g-by", `${(st.day ? 40 - st.height * 34 : 14).toFixed(0)}%`);
        root.style.setProperty("--g-bloom", st.day ? (st.low > 0.6 ? "rgba(255,196,130,0.55)" : "rgba(255,247,215,0.5)") : "rgba(190,210,255,0.28)");
        root.dataset.sun = st.day ? (st.low > 0.6 ? "low" : "high") : "moon";
    }

    new MutationObserver(sun).observe(root, { attributes: true, attributeFilter: ["data-tod"] });
    setInterval(sun, 5 * 60 * 1000);

    /* ---------------- backdrop tint: sample the wallpaper under each window ---------------- */

    const GW = 16, GH = 9;
    let grid = null, gridSrc = "";

    function wallpaperUrl() {
        const el = document.getElementById("wallpaper-layer");
        const bg = el ? getComputedStyle(el).backgroundImage : "";
        const m = bg.match(/url\(["']?(.*?)["']?\)/);
        return m ? m[1] : "";
    }

    function sampleWallpaper() {
        const src = wallpaperUrl();
        if (!src || src === gridSrc) return;
        const img = new Image();
        img.onload = () => {
            try {
                const c = document.createElement("canvas");
                c.width = GW; c.height = GH;
                const x = c.getContext("2d", { willReadFrequently: true });
                // "cover" mapping so the grid lines up with what is on screen
                const ar = innerWidth / innerHeight, ir = img.width / img.height;
                let sw = img.width, sh = img.height, sx = 0, sy = 0;
                if (ir > ar) { sw = img.height * ar; sx = (img.width - sw) / 2; } else { sh = img.width / ar; sy = (img.height - sh) / 2; }
                x.drawImage(img, sx, sy, sw, sh, 0, 0, GW, GH);
                const d = x.getImageData(0, 0, GW, GH).data;
                grid = [];
                for (let i = 0; i < GW * GH; i++) grid.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
                gridSrc = src;
                tintAll(true);
            } catch { grid = null; }
        };
        img.src = src;
    }

    function colourAt(cx, cy, r = 1) {
        if (!grid) return null;
        const gx = clamp(Math.round(cx / innerWidth * (GW - 1)), 0, GW - 1), gy = clamp(Math.round(cy / innerHeight * (GH - 1)), 0, GH - 1);
        let R = 0, G = 0, B = 0, n = 0;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
            const p = grid[clamp(gy + dy, 0, GH - 1) * GW + clamp(gx + dx, 0, GW - 1)];
            R += p[0]; G += p[1]; B += p[2]; n++;
        }
        return [R / n, G / n, B / n];
    }

    const seen = new WeakMap();

    function tint(win, force) {
        if (!grid || win.style.display === "none") return;
        const r = win.getBoundingClientRect();
        const key = `${Math.round(r.left / 24)},${Math.round(r.top / 24)},${Math.round(r.width / 48)}`;
        if (!force && seen.get(win) === key) return;
        seen.set(win, key);
        const c = colourAt(r.left + r.width / 2, r.top + r.height / 2, 1);
        if (!c) return;
        const lum = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
        // boost saturation a touch so the tint reads as colour, not grey
        const mean = (c[0] + c[1] + c[2]) / 3, k = 1.35;
        const rgb = c.map(v => Math.round(clamp(mean + (v - mean) * k, 0, 255)));
        // bright backdrops get a slightly deeper tint, dark ones a lighter one
        const a = 0.1 + (lum > 0.55 ? 0.08 : 0) + (lum < 0.25 ? 0.04 : 0);
        win.style.setProperty("--g-bd", `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(2)})`);
        win.style.setProperty("--g-glow", `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.34)`);
    }

    function tintAll(force) {
        document.querySelectorAll(".app-window").forEach(w => tint(w, force));
    }

    /* ---------------- window enhancer (specular layer) ---------------- */

    function enhanceWindow(win) {
        if (win.querySelector(":scope > .g-spec")) return;
        const spec = document.createElement("i");
        spec.className = "g-spec";
        spec.setAttribute("aria-hidden", "true");
        win.appendChild(spec);
    }

    function scanWindows() { document.querySelectorAll(".app-window").forEach(enhanceWindow); }

    /* ---------------- taskbar: colour glow, peek, orb ring ---------------- */

    const colourCache = {};

    function iconColour(img, done) {
        const src = img.currentSrc || img.src;
        if (!src) return;
        if (colourCache[src]) return done(colourCache[src]);
        const probe = new Image();
        probe.onload = () => {
            try {
                const c = document.createElement("canvas");
                c.width = c.height = 12;
                const x = c.getContext("2d", { willReadFrequently: true });
                x.drawImage(probe, 0, 0, 12, 12);
                const d = x.getImageData(0, 0, 12, 12).data;
                let R = 0, G = 0, B = 0, n = 0;
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3] < 120) continue;
                    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
                    const w = 0.2 + (mx - mn) / 255;      // favour the colourful pixels
                    R += d[i] * w; G += d[i + 1] * w; B += d[i + 2] * w; n += w;
                }
                if (!n) return;
                const out = `rgba(${Math.round(R / n)},${Math.round(G / n)},${Math.round(B / n)},0.95)`;
                colourCache[src] = out;
                done(out);
            } catch { /* tainted or unreadable */ }
        };
        probe.src = src;
    }

    function dress(btn) {
        if (btn.querySelector(":scope > .g-under")) return;
        const under = document.createElement("i");
        under.className = "g-under";
        under.setAttribute("aria-hidden", "true");
        btn.appendChild(under);
        const img = btn.querySelector("img");
        if (img) iconColour(img, c => btn.style.setProperty("--g-app", c));
    }

    function scanTaskbar() {
        document.querySelectorAll("#taskbar .taskbar-app, #taskbar .pinned-app").forEach(dress);
    }

    /* Aero Peek: rest on a taskbar button and every other window turns to glass outlines */

    let peekTimer = 0, peeked = null;

    function peekEnd() {
        clearTimeout(peekTimer);
        root.classList.remove("g-peeking");
        if (peeked) peeked.classList.remove("g-peek-target");
        peeked = null;
    }

    function peekStart(btn) {
        clearTimeout(peekTimer);
        peekTimer = setTimeout(() => {
            const id = btn.dataset.app || (btn.id || "").replace(/-task$/, "");
            const win = id && document.getElementById(`${id}-window`);
            if (!win || win.style.display !== "flex") return;
            peeked = win;
            win.classList.add("g-peek-target");
            root.classList.add("g-peeking");
        }, 520);
    }

    document.addEventListener("pointerover", e => {
        const btn = e.target.closest?.("#taskbar .taskbar-app, #taskbar .pinned-app");
        if (btn) peekStart(btn);
    });
    document.addEventListener("pointerout", e => {
        const btn = e.target.closest?.("#taskbar .taskbar-app, #taskbar .pinned-app");
        if (btn && !btn.contains(e.relatedTarget)) peekEnd();
    });
    document.addEventListener("pointerdown", peekEnd, true);

    /* Start orb: a ring blooms outward on press */

    document.addEventListener("pointerdown", e => {
        const orb = e.target.closest?.("#start-button");
        if (!orb || reduced()) return;
        const r = orb.getBoundingClientRect();
        const ring = document.createElement("div");
        ring.className = "g-ring";
        Object.assign(ring.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
        document.body.appendChild(ring);
        const a = ring.animate([{ transform: "scale(1)", opacity: 0.95 }, { transform: "scale(2.3)", opacity: 0 }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
        a.onfinish = () => ring.remove();
    }, true);

    /* ---------------- soft tooltips ---------------- */

    const tip = document.createElement("div");
    tip.id = "g-tip";
    tip.hidden = true;
    tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
    let tipTimer = 0, tipFor = null;

    function tipHide() {
        clearTimeout(tipTimer);
        tip.hidden = true;
        if (tipFor && tipFor.dataset.gtitle != null) { tipFor.setAttribute("title", tipFor.dataset.gtitle); delete tipFor.dataset.gtitle; }
        tipFor = null;
    }

    document.addEventListener("pointerover", e => {
        const el = e.target.closest?.("#taskbar [title], #desktop-icons [title], .desktop-icon[title], .tray-orb[title]");
        if (!el || el === tipFor) return;
        tipHide();
        const text = el.getAttribute("title");
        if (!text) return;
        if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", text);
        el.dataset.gtitle = text;
        el.removeAttribute("title");        // stop the native tooltip competing
        tipFor = el;
        tipTimer = setTimeout(() => {
            tip.textContent = text;
            tip.hidden = false;
            const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
            tip.style.left = `${clamp(r.left + r.width / 2 - t.width / 2, 6, innerWidth - t.width - 6)}px`;
            const above = r.top > innerHeight / 2;
            tip.style.top = `${above ? r.top - t.height - 10 : r.bottom + 10}px`;
        }, 420);
    });
    document.addEventListener("pointerout", e => { if (tipFor && !tipFor.contains(e.relatedTarget)) tipHide(); });
    document.addEventListener("pointerdown", tipHide, true);

    /* ---------------- bloom + bokeh (behind the glass) ---------------- */

    let stage = null, cv = null, g = null, bloom = null, raf = 0, bokehOn = true, parts = [], lastDraw = 0, W = 0, H = 0;

    function mount() {
        stage = document.getElementById("wallpaper-stage") || document.getElementById("wallpaper-layer")?.parentNode;
        if (!stage || cv) return !!cv;
        bloom = document.createElement("div");
        bloom.id = "g-bloom";
        bloom.setAttribute("aria-hidden", "true");
        stage.appendChild(bloom);
        cv = document.createElement("canvas");
        cv.id = "g-bokeh";
        cv.setAttribute("aria-hidden", "true");
        stage.appendChild(cv);
        g = cv.getContext("2d");
        resize();
        return true;
    }

    function resize() {
        if (!cv) return;
        W = cv.width = Math.max(1, Math.round(innerWidth / 2));    // half resolution: they are soft anyway
        H = cv.height = Math.max(1, Math.round(innerHeight / 2));
        parts = [];
    }

    addEventListener("resize", () => { resize(); sampleWallpaper(); });

    const PAL = {
        night: ["170,190,255", "120,160,255", "210,220,255"],
        dawn: ["255,200,170", "255,170,200", "255,235,200"],
        day: ["255,255,255", "190,240,255", "200,255,230"],
        golden: ["255,225,160", "255,190,120", "255,250,220"],
        dusk: ["255,160,150", "200,150,255", "255,210,170"]
    };

    function seed() {
        const count = quality() === "balanced" ? 12 : 22, dust = quality() === "balanced" ? 16 : 34;
        parts = [];
        for (let i = 0; i < count; i++) parts.push({ k: "b", x: Math.random() * W, y: Math.random() * H, r: 10 + Math.random() * 34, vx: (Math.random() - 0.5) * 3, vy: -(2 + Math.random() * 5), a: 0.04 + Math.random() * 0.09, ph: Math.random() * 6, c: Math.floor(Math.random() * 3) });
        for (let i = 0; i < dust; i++) parts.push({ k: "d", x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 1.6, vx: 3 + Math.random() * 6, vy: -1 + Math.random() * 2, a: 0.25 + Math.random() * 0.4, ph: Math.random() * 6, c: 0 });
    }

    function clearBokeh() { if (g) g.clearRect(0, 0, W, H); if (bloom) bloom.style.display = quality() === "light" ? "none" : ""; }

    function loop(now = 0) {
        raf = 0;
        if (!bokehOn) return;
        if (!cv && !mount()) { raf = requestAnimationFrame(loop); return; }
        raf = requestAnimationFrame(loop);
        if (document.hidden || now - lastDraw < 66) return;           // ~15 fps is plenty for soft light
        const dt = Math.min(0.2, (now - lastDraw) / 1000 || 0.066);
        lastDraw = now;
        if (!parts.length) seed();
        const pal = PAL[root.dataset.tod] || PAL.day;
        g.clearRect(0, 0, W, H);
        g.globalCompositeOperation = "lighter";
        for (const p of parts) {
            p.ph += dt * 0.7;
            p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(p.ph) * 0.1;
            if (p.x > W + 40) p.x = -40;
            if (p.x < -40) p.x = W + 40;
            if (p.y < -60) { p.y = H + 60; p.x = Math.random() * W; }
            if (p.y > H + 60) p.y = -50;
            const tw = 0.6 + 0.4 * Math.sin(p.ph * 1.6);
            if (p.k === "b") {
                const col = pal[p.c % pal.length];
                const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                gr.addColorStop(0, `rgba(${col},${(p.a * 0.5 * tw).toFixed(3)})`);
                gr.addColorStop(0.75, `rgba(${col},${(p.a * tw).toFixed(3)})`);
                gr.addColorStop(0.9, `rgba(${col},${(p.a * 1.5 * tw).toFixed(3)})`);
                gr.addColorStop(1, `rgba(${col},0)`);
                g.fillStyle = gr;
                g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
            } else {
                g.fillStyle = `rgba(${pal[0]},${(p.a * tw).toFixed(3)})`;
                g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
            }
        }
        g.globalCompositeOperation = "source-over";
    }

    /* ---------------- hidden tab: pause everything ---------------- */

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) root.dataset.hidden = ""; else { delete root.dataset.hidden; if (bokehOn && !raf) loop(); }
    });

    /* ---------------- sounds for menus ---------------- */

    function watchMenus() {
        const sm = document.getElementById("start-menu");
        if (sm) {
            let was = sm.style.display;
            new MutationObserver(() => {
                const now = sm.style.display;
                if (now !== was) { if (now && now !== "none") window.aeroSound?.play("drip"); was = now; }
            }).observe(sm, { attributes: true, attributeFilter: ["style"] });
        }
        new MutationObserver(list => {
            for (const m of list) for (const n of m.addedNodes) {
                if (n.nodeType === 1 && (n.matches?.(".ctx-menu") || n.querySelector?.(".ctx-menu"))) window.aeroSound?.play("drip");
            }
            scanWindows();
            scanTaskbar();
        }).observe(document.body, { childList: true, subtree: true });
    }

    /* ---------------- boot ---------------- */

    function start() {
        apply();
        sun();
        scanWindows();
        scanTaskbar();
        watchMenus();
        sampleWallpaper();
        mount();
        if (bokehOn && !raf) loop();
        // follow window moves cheaply: 4 Hz, only changed windows do any work
        setInterval(() => { if (!document.hidden && quality() !== "light") { tintAll(false); sampleWallpaper(); } }, 250);
        const wl = document.getElementById("wallpaper-layer");
        if (wl) new MutationObserver(sampleWallpaper).observe(wl, { attributes: true, attributeFilter: ["style"] });
    }

    window.aeroGlass = {
        quality,
        sun: () => ({ ...sunState(), hour: hourNow() }),
        set(key, value) { const s = read(); s[key] = value; localStorage.setItem(KEY, JSON.stringify(s)); apply(); },
        state: () => ({ quality: quality(), soft: root.style.getPropertyValue("--g-soft"), grid: !!grid, bokeh: bokehOn, particles: parts.length, specs: document.querySelectorAll(".g-spec").length, unders: document.querySelectorAll(".g-under").length }),
        tint: () => tintAll(true),
        peek: id => { const w = document.getElementById(`${id}-window`); if (!w) return false; w.classList.add("g-peek-target"); peeked = w; root.classList.add("g-peeking"); return true; },
        unpeek: peekEnd
    };

    /* ---------------- Run + palette ---------------- */

    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const out = [];
        ["high", "balanced", "light"].forEach(l => { if (match("glass quality", "glass", l)) out.push({ k: "Glass", t: `Glass quality: ${l}`, s: l === "light" ? "Cheapest on slow machines" : l === "balanced" ? "Lower blur cost" : "Full soft glass", go: () => window.aeroGlass.set("glassQuality", l) }); });
        if (match("glass", "soft", "bokeh")) out.push({ k: "Glass", t: "Toggle floating bokeh", s: "Soft light drifting behind the glass", go: () => window.aeroGlass.set("glassBokeh", read().glassBokeh === false) });
        return out;
    });

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^glass\s+(high|balanced|light)$/))) { window.aeroGlass.set("glassQuality", m[1]); return true; }
        if ((m = l.match(/^glass\s+soft\s+(\d{1,3})$/))) { window.aeroGlass.set("glassSoft", clamp(+m[1], 0, 100)); return true; }
        if (l === "bokeh") { window.aeroGlass.set("glassBokeh", read().glassBokeh === false); return true; }
        return prev ? prev(l) : false;
    };

    if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();
