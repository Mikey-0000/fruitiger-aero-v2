/* ========================================
   AERO OS - AQUARIUM SCREENSAVER (v2)
   Starts after a minute of no input (or Alt + S).
   Any movement, key or click wakes the desktop.
   ======================================== */

(() => {

    "use strict";

    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function settings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    const overlay = document.createElement("div");

    overlay.id = "screensaver";

    overlay.hidden = true;

    overlay.setAttribute("aria-hidden", "true");

    overlay.innerHTML = `
        <canvas></canvas>
        <div class="ss-clock"><strong></strong><span></span></div>
        <div class="ss-hint">Move the mouse to wake</div>
    `;

    document.body.appendChild(overlay);

    const canvas = overlay.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const clockTime = overlay.querySelector(".ss-clock strong");
    const clockDate = overlay.querySelector(".ss-clock span");

    let width = 0;
    let height = 0;
    let running = false;
    let frame = 0;
    let startedAt = 0;
    let idleTimer = 0;

    const fish = [];
    const bubbles = [];
    const jellies = [];

    const PALETTE = [
        ["#ffcf6a", "#ff7a3d"],
        ["#8cf1ff", "#2b8cff"],
        ["#d2ff8a", "#3fbf5a"],
        ["#ffa6dc", "#b04bd8"],
        ["#fff1a8", "#ffb300"]
    ];

    function populate() {

        fish.length = 0;
        bubbles.length = 0;
        jellies.length = 0;

        const count = Math.max(14, Math.min(34, Math.round(width / 55)));

        for (let i = 0; i < count; i++) {

            const dir = Math.random() < 0.5 ? -1 : 1;

            fish.push({
                x: Math.random() * width,
                y: height * (0.12 + Math.random() * 0.72),
                dir,
                speed: 30 + Math.random() * 70,
                size: 12 + Math.random() * 26,
                colours: PALETTE[i % PALETTE.length],
                phase: Math.random() * 10,
                depth: 0.5 + Math.random() * 0.5
            });

        }

        for (let i = 0; i < 40; i++) {

            bubbles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: 2 + Math.random() * 8,
                v: 20 + Math.random() * 50,
                p: Math.random() * 6
            });

        }

        for (let i = 0; i < 3; i++) {

            jellies.push({
                x: width * (0.15 + Math.random() * 0.7),
                y: height * (0.2 + Math.random() * 0.5),
                r: 26 + Math.random() * 20,
                p: Math.random() * 6
            });

        }

    }

    function resize() {

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        populate();

    }

    function drawFish(f, t) {

        const wag = Math.sin(t * 8 + f.phase) * 0.35;

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.scale(f.dir, 1);
        ctx.globalAlpha = 0.55 + f.depth * 0.45;

        const body = ctx.createLinearGradient(0, -f.size, 0, f.size);

        body.addColorStop(0, f.colours[0]);
        body.addColorStop(1, f.colours[1]);

        ctx.fillStyle = body;

        ctx.beginPath();
        ctx.ellipse(0, 0, f.size, f.size * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(-f.size * 0.9, 0);
        ctx.rotate(wag);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-f.size * 0.8, -f.size * 0.6);
        ctx.lineTo(-f.size * 0.8, f.size * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath();
        ctx.ellipse(f.size * 0.1, -f.size * 0.25, f.size * 0.55, f.size * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#06233d";
        ctx.beginPath();
        ctx.arc(f.size * 0.55, -f.size * 0.1, f.size * 0.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

    }

    function drawJelly(j, t) {

        const pulse = 1 + Math.sin(t * 2 + j.p) * 0.08;

        ctx.save();
        ctx.translate(j.x, j.y + Math.sin(t * 0.8 + j.p) * 20);

        ctx.fillStyle = "rgba(255,190,240,0.35)";
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.ellipse(0, 0, j.r * pulse, j.r * 0.8 / pulse, 0, Math.PI, 0);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "rgba(255,210,245,0.55)";

        for (let i = -2; i <= 2; i++) {

            ctx.beginPath();
            ctx.moveTo(i * j.r * 0.35, 0);

            for (let s = 1; s <= 6; s++) {

                ctx.lineTo(i * j.r * 0.35 + Math.sin(t * 2 + s + i) * 6, s * j.r * 0.35);

            }

            ctx.stroke();

        }

        ctx.restore();

    }

    // Ribbons and Bubbles variants

    const altBubbles = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 8 + Math.random() * 46, v: 0.02 + Math.random() * 0.06, p: Math.random() * 6.28 }));

    function drawAlt(style, t, dt) {

        if (style === "starfield") {
            if (!drawAlt.stars) drawAlt.stars = Array.from({ length: 420 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
            ctx.fillStyle = "rgba(2, 8, 24, 0.35)"; ctx.fillRect(0, 0, width, height);
            const cx = width / 2, cy = height / 2, sp = 0.35 + Math.sin(t * 0.25) * 0.15;
            drawAlt.stars.forEach(st => {
                const pz = st.z; st.z -= dt * sp; if (st.z <= 0.01) { st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; st.z = 1; return; }
                const x = cx + st.x / st.z * cx * 0.5, y = cy + st.y / st.z * cy * 0.5, px = cx + st.x / pz * cx * 0.5, py = cy + st.y / pz * cy * 0.5;
                ctx.strokeStyle = `hsla(${200 + st.x * 40}, 90%, ${70 + (1 - st.z) * 25}%, ${Math.min(1, 1.2 - st.z)})`; ctx.lineWidth = 1 + (1 - st.z) * 2.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
            });
            return;
        }

        if (style === "matrix") {
            const cw = 18;
            if (!drawAlt.cols || drawAlt.cols.length !== Math.ceil(width / cw)) drawAlt.cols = Array.from({ length: Math.ceil(width / cw) }, () => ({ y: Math.random() * -50, v: 8 + Math.random() * 18 }));
            ctx.fillStyle = "rgba(0, 12, 20, 0.14)"; ctx.fillRect(0, 0, width, height); ctx.font = "16px monospace";
            drawAlt.cols.forEach((c, i) => {
                c.y += c.v * dt; const ch = String.fromCharCode(0x30A0 + Math.floor(Math.random() * 90));
                ctx.fillStyle = "#d8fff4"; ctx.fillText(ch, i * cw, c.y * cw / 2); ctx.fillStyle = "rgba(60, 255, 190, .85)"; ctx.fillText(String.fromCharCode(0x30A0 + Math.floor(Math.random() * 90)), i * cw, c.y * cw / 2 - cw);
                if (c.y * cw / 2 > height + 60 && Math.random() > 0.97) { c.y = Math.random() * -20; c.v = 8 + Math.random() * 18; }
            });
            return;
        }

        if (style === "pipes") {
            const cs = 34, cols = Math.floor(width / cs), rows = Math.floor(height / cs);
            if (!drawAlt.pipes || t - (drawAlt.pt || 0) > 40) { drawAlt.pt = t; drawAlt.pipes = Array.from({ length: 5 }, (_, i) => ({ x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows), d: Math.floor(Math.random() * 4), h: 170 + i * 36, acc: 0 })); ctx.fillStyle = "#04122e"; ctx.fillRect(0, 0, width, height); }
            ctx.fillStyle = "rgba(4, 18, 46, 0.015)"; ctx.fillRect(0, 0, width, height);
            const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
            drawAlt.pipes.forEach(p => {
                p.acc += dt * 9; while (p.acc >= 1) {
                    p.acc--; if (Math.random() < 0.3) p.d = (p.d + (Math.random() < 0.5 ? 1 : 3)) % 4;
                    const nx = p.x + DX[p.d], ny = p.y + DY[p.d]; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) { p.d = (p.d + 1) % 4; continue; }
                    const x1 = p.x * cs + cs / 2, y1 = p.y * cs + cs / 2, x2 = nx * cs + cs / 2, y2 = ny * cs + cs / 2;
                    const g = ctx.createLinearGradient(x1 - 8, y1 - 8, x1 + 8, y1 + 8); g.addColorStop(0, `hsla(${p.h}, 90%, 80%, .9)`); g.addColorStop(1, `hsla(${p.h}, 90%, 45%, .8)`);
                    ctx.strokeStyle = g; ctx.lineCap = "round"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                    ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1 - 2, y1 - 3); ctx.lineTo(x2 - 2, y2 - 3); ctx.stroke();
                    ctx.fillStyle = `hsla(${p.h}, 90%, 70%, .9)`; ctx.beginPath(); ctx.arc(x2, y2, 8, 0, 7); ctx.fill(); p.x = nx; p.y = ny; p.h = (p.h + 0.4) % 360;
                }
            });
            return;
        }

        if (style === "ribbons") {

            ctx.fillStyle = "rgba(4, 18, 46, 0.22)";
            ctx.fillRect(0, 0, width, height);

            ctx.globalCompositeOperation = "lighter";
            ctx.lineWidth = 3;

            for (let i = 0; i < 6; i++) {

                const hue = 170 + i * 22 + Math.sin(t * 0.3) * 20;

                ctx.strokeStyle = `hsla(${hue}, 90%, 62%, 0.5)`;
                ctx.shadowColor = `hsla(${hue}, 100%, 60%, 0.9)`;
                ctx.shadowBlur = 18;

                ctx.beginPath();

                for (let x = -20; x <= width + 20; x += 14) {

                    const y = height / 2
                        + Math.sin(x * 0.004 + t * (0.5 + i * 0.12) + i) * height * 0.22
                        + Math.sin(x * 0.011 - t * 0.7 + i * 2) * 30;

                    x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);

                }

                ctx.stroke();

            }

            ctx.shadowBlur = 0;
            ctx.globalCompositeOperation = "source-over";

            return;

        }

        // Bubbles: a deep sea gradient with big rising glass spheres

        const sea = ctx.createLinearGradient(0, 0, 0, height);

        sea.addColorStop(0, "#0b4f9c");
        sea.addColorStop(1, "#021a3d");

        ctx.fillStyle = sea;
        ctx.fillRect(0, 0, width, height);

        for (const b of altBubbles) {

            b.y -= b.v * dt;

            if (b.y < -0.1) { b.y = 1.1; b.x = Math.random(); }

            const x = b.x * width + Math.sin(t + b.p) * 18;
            const y = b.y * height;

            const glass = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.1, x, y, b.r);

            glass.addColorStop(0, "rgba(255,255,255,0.55)");
            glass.addColorStop(0.6, "rgba(160,225,255,0.12)");
            glass.addColorStop(1, "rgba(190,240,255,0.35)");

            ctx.fillStyle = glass;
            ctx.strokeStyle = "rgba(255,255,255,0.6)";
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.arc(x, y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

        }

    }

    let last = 0;

    function loop(now) {

        if (!running) return;

        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;

        last = now;

        const t = (now - startedAt) / 1000;

        const style = settings().screensaverStyle || "aquarium";

        if (style !== "aquarium") {

            drawAlt(style, t, dt);

            const clockNow = new Date();

            clockTime.textContent = clockNow.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
            clockDate.textContent = clockNow.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

            frame = requestAnimationFrame(loop);

            return;

        }

        const water = ctx.createLinearGradient(0, 0, 0, height);

        water.addColorStop(0, "#5fd6ff");
        water.addColorStop(0.45, "#1c86d6");
        water.addColorStop(1, "#06316b");

        ctx.fillStyle = water;
        ctx.fillRect(0, 0, width, height);

        // Caustic light bands drifting down from the surface

        for (let i = 0; i < 7; i++) {

            const x = ((i * width / 6 + t * 18) % (width + 200)) - 100;

            const shaft = ctx.createLinearGradient(x, 0, x + 120, height);

            shaft.addColorStop(0, "rgba(255,255,255,0.20)");
            shaft.addColorStop(1, "rgba(255,255,255,0)");

            ctx.fillStyle = shaft;

            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + 70, 0);
            ctx.lineTo(x + 260, height);
            ctx.lineTo(x + 60, height);
            ctx.fill();

        }

        for (const j of jellies) drawJelly(j, t);

        for (const f of fish) {

            f.x += f.dir * f.speed * f.depth * dt;
            f.y += Math.sin(t * 0.9 + f.phase) * 12 * dt;

            if (f.x > width + 80) { f.x = -80; f.y = height * (0.12 + Math.random() * 0.72); }
            if (f.x < -80) { f.x = width + 80; f.y = height * (0.12 + Math.random() * 0.72); }

            drawFish(f, t);

        }

        ctx.lineWidth = 1.5;

        for (const b of bubbles) {

            b.y -= b.v * dt;
            b.x += Math.sin(t * 2 + b.p) * 10 * dt;

            if (b.y < -10) { b.y = height + 10; b.x = Math.random() * width; }

            ctx.strokeStyle = "rgba(255,255,255,0.7)";
            ctx.fillStyle = "rgba(255,255,255,0.12)";

            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

        }

        // Sandy floor

        const sand = ctx.createLinearGradient(0, height - 70, 0, height);

        sand.addColorStop(0, "rgba(240,220,160,0)");
        sand.addColorStop(1, "rgba(240,220,160,0.9)");

        ctx.fillStyle = sand;
        ctx.fillRect(0, height - 70, width, 70);

        // Clock

        const nowDate = new Date();

        clockTime.textContent = nowDate.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
        clockDate.textContent = nowDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

        frame = requestAnimationFrame(loop);

    }

    function start(manual = false) {

        if (running || desktop.inert || document.hidden) return;

        // Someone is working inside an app window: input there never
        // reaches this page, so do not interrupt them.

        if (manual !== true && document.activeElement?.tagName === "IFRAME") {

            arm();

            return;

        }

        resize();

        overlay.hidden = false;

        void overlay.offsetWidth;

        overlay.classList.add("show");

        running = true;

        startedAt = performance.now();

        last = 0;

        frame = requestAnimationFrame(loop);

        window.aeroSound?.play("tink");

        // Ignore the tiny movement right after starting

        setTimeout(() => {

            window.addEventListener("pointermove", wake, { once: true });

        }, 700);

    }

    function wake() {

        if (!running) return;

        running = false;

        cancelAnimationFrame(frame);

        overlay.classList.remove("show");

        setTimeout(() => { overlay.hidden = true; }, 400);

        window.removeEventListener("pointermove", wake);

        arm();

    }

    function arm() {

        clearTimeout(idleTimer);

        const s = settings();

        if (s.screensaver === false || reduced.matches || document.documentElement.dataset.inpod) return; // the pod has its own sleep screen

        const minutes = Math.max(0.2, Number(s.screensaverMinutes) || 1);

        idleTimer = setTimeout(() => start(), minutes * 60 * 1000);

    }

    ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach(type => {

        window.addEventListener(type, () => {

            if (!running) arm();

        }, { passive: true });

    });

    window.addEventListener("keydown", event => {

        if (running) {

            wake();

        } else if (event.altKey && event.key.toLowerCase() === "s") {

            event.preventDefault();

            start(true);

        }

    });

    overlay.addEventListener("pointerdown", wake);

    window.addEventListener("resize", () => { if (running) resize(); });

    window.addEventListener("storage", event => {

        if (event.key === SETTINGS_KEY) arm();

    });

    arm();

    window.aeroScreensaver = { start: () => start(true), wake };

})();
