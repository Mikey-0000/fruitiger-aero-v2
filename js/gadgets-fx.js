/* ========================================
   AERO OS - ANIMATED GADGETS (v2)
   Aquarium, Orb Weather and CPU Gauge.
   Each one is a small self-contained canvas that
   stops animating when the gadget is removed or
   the tab is hidden.
   ======================================== */

(() => {

    "use strict";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Runs `draw(dt, t)` every frame while the gadget exists

    function animate(gadget, draw) {

        let last = 0;

        function frame(now) {

            if (!gadget.isConnected) return;

            if (!document.hidden) {

                const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;

                draw(dt, now / 1000);

            }

            last = now;

            requestAnimationFrame(frame);

        }

        if (reduced.matches) {

            draw(0.016, 0);

            return;

        }

        requestAnimationFrame(frame);

    }

    function setupCanvas(canvas) {

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const w = canvas.clientWidth || Number(canvas.getAttribute("width"));
        const h = canvas.clientHeight || Number(canvas.getAttribute("height"));

        canvas.width = w * dpr;
        canvas.height = h * dpr;

        const ctx = canvas.getContext("2d");

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        return { ctx, w, h };

    }

    /* ====================================
       AQUARIUM
       ==================================== */

    function aquarium(gadget) {

        const canvas = gadget.querySelector("canvas");

        if (!canvas) return;

        const { ctx, w, h } = setupCanvas(canvas);

        const palette = [
            ["#ffb347", "#ff6a3d"],
            ["#7be7ff", "#2f9bff"],
            ["#c8ff7a", "#43c25a"],
            ["#ff9ad5", "#c04bd4"]
        ];

        const fish = Array.from({ length: 5 }, (_, i) => ({
            x: Math.random() * w,
            y: 20 + Math.random() * (h - 55),
            dir: Math.random() < 0.5 ? -1 : 1,
            speed: 14 + Math.random() * 18,
            size: 9 + Math.random() * 7,
            colours: palette[i % palette.length],
            phase: Math.random() * 6
        }));

        const bubbles = [];
        const food = [];

        canvas.addEventListener("pointerdown", event => {

            const rect = canvas.getBoundingClientRect();

            for (let i = 0; i < 4; i++) {

                food.push({
                    x: event.clientX - rect.left + (Math.random() - 0.5) * 14,
                    y: 4,
                    vy: 10 + Math.random() * 10
                });

            }

        });

        animate(gadget, (dt, t) => {

            const sky = ctx.createLinearGradient(0, 0, 0, h);

            sky.addColorStop(0, "#7ee6ff");
            sky.addColorStop(0.6, "#2b9ad8");
            sky.addColorStop(1, "#0b4c86");

            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, w, h);

            // Light shafts

            for (let i = 0; i < 3; i++) {

                const x = ((i * 70 + t * 6) % (w + 80)) - 40;

                const shaft = ctx.createLinearGradient(x, 0, x + 40, h);

                shaft.addColorStop(0, "rgba(255,255,255,0.28)");
                shaft.addColorStop(1, "rgba(255,255,255,0)");

                ctx.fillStyle = shaft;

                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x + 24, 0);
                ctx.lineTo(x + 70, h);
                ctx.lineTo(x + 20, h);
                ctx.fill();

            }

            // Sand + weed

            ctx.fillStyle = "#e9d49a";

            ctx.beginPath();
            ctx.ellipse(w / 2, h + 8, w * 0.7, 20, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#5fd36a";
            ctx.lineWidth = 3;
            ctx.lineCap = "round";

            [18, 30, w - 28, w - 40].forEach((x, i) => {

                ctx.beginPath();
                ctx.moveTo(x, h - 6);
                ctx.quadraticCurveTo(x + Math.sin(t * 1.5 + i) * 8, h - 24, x + Math.sin(t * 1.2 + i) * 4, h - 40 - (i % 2) * 8);
                ctx.stroke();

            });

            // Fish

            for (const f of fish) {

                f.x += f.dir * f.speed * dt;
                f.y += Math.sin(t * 1.3 + f.phase) * 6 * dt;

                // Swim toward food if any

                const target = food[0];

                if (target) {

                    f.dir = target.x > f.x ? 1 : -1;
                    f.y += (target.y - f.y) * 0.8 * dt;
                    f.x += f.dir * 20 * dt;

                }

                if (f.x > w + 20) { f.dir = -1; }
                if (f.x < -20) { f.dir = 1; }

                f.y = Math.max(12, Math.min(h - 26, f.y));

                const wag = Math.sin(t * 9 + f.phase) * 0.35;

                ctx.save();
                ctx.translate(f.x, f.y);
                ctx.scale(f.dir, 1);

                const body = ctx.createLinearGradient(0, -f.size, 0, f.size);

                body.addColorStop(0, f.colours[0]);
                body.addColorStop(1, f.colours[1]);

                ctx.fillStyle = body;

                ctx.beginPath();
                ctx.ellipse(0, 0, f.size, f.size * 0.6, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.translate(-f.size * 0.9, 0);
                ctx.rotate(wag);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-f.size * 0.7, -f.size * 0.55);
                ctx.lineTo(-f.size * 0.7, f.size * 0.55);
                ctx.closePath();
                ctx.fill();
                ctx.restore();

                ctx.fillStyle = "rgba(255,255,255,0.55)";
                ctx.beginPath();
                ctx.ellipse(f.size * 0.1, -f.size * 0.25, f.size * 0.55, f.size * 0.16, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#06233d";
                ctx.beginPath();
                ctx.arc(f.size * 0.55, -f.size * 0.1, f.size * 0.11, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();

                if (Math.random() < 0.01) bubbles.push({ x: f.x, y: f.y - 4, r: 1.5 + Math.random() * 2 });

            }

            // Food flakes

            ctx.fillStyle = "#ffe08a";

            for (let i = food.length - 1; i >= 0; i--) {

                const p = food[i];

                p.y += p.vy * dt;

                ctx.beginPath();
                ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                ctx.fill();

                const eaten = fish.some(f => Math.hypot(f.x - p.x, f.y - p.y) < f.size);

                if (eaten || p.y > h - 8) food.splice(i, 1);

            }

            // Bubbles

            ctx.strokeStyle = "rgba(255,255,255,0.8)";
            ctx.lineWidth = 1;

            for (let i = bubbles.length - 1; i >= 0; i--) {

                const b = bubbles[i];

                b.y -= 22 * dt;
                b.x += Math.sin(t * 3 + b.y) * 4 * dt;

                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.stroke();

                if (b.y < -4) bubbles.splice(i, 1);

            }

        });

    }

    /* ====================================
       ORB WEATHER
       ==================================== */

    function orbWeather(gadget) {

        const canvas = gadget.querySelector("canvas");

        if (!canvas) return;

        const { ctx, w, h } = setupCanvas(canvas);

        const cx = w / 2;
        const cy = h / 2;
        const R = Math.min(w, h) / 2 - 4;

        const clouds = Array.from({ length: 5 }, (_, i) => ({
            x: Math.random() * w,
            y: cy - R * 0.5 + Math.random() * R,
            s: 0.6 + Math.random() * 0.7,
            v: 6 + Math.random() * 8
        }));

        const temp = gadget.querySelector(".orb-temp");

        function cloud(x, y, s) {

            ctx.beginPath();
            ctx.arc(x, y, 14 * s, 0, Math.PI * 2);
            ctx.arc(x + 14 * s, y - 6 * s, 17 * s, 0, Math.PI * 2);
            ctx.arc(x + 32 * s, y, 13 * s, 0, Math.PI * 2);
            ctx.rect(x, y, 32 * s, 13 * s);
            ctx.fill();

        }

        animate(gadget, (dt, t) => {

            const hour = new Date().getHours() + new Date().getMinutes() / 60;

            const night = hour < 6 || hour > 20;

            ctx.clearRect(0, 0, w, h);

            ctx.save();

            ctx.beginPath();
            ctx.arc(cx, cy, R, 0, Math.PI * 2);
            ctx.clip();

            const sky = ctx.createLinearGradient(0, cy - R, 0, cy + R);

            if (night) {

                sky.addColorStop(0, "#0a1f55");
                sky.addColorStop(1, "#2c5aa8");

            } else {

                sky.addColorStop(0, "#2b8fe0");
                sky.addColorStop(1, "#aee9ff");

            }

            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, w, h);

            // Sun or moon

            const bob = Math.sin(t * 0.8) * 3;

            if (night) {

                ctx.fillStyle = "#fff6d0";
                ctx.beginPath();
                ctx.arc(cx + R * 0.4, cy - R * 0.35 + bob, 13, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#0a1f55";
                ctx.beginPath();
                ctx.arc(cx + R * 0.4 + 6, cy - R * 0.35 + bob - 3, 11, 0, Math.PI * 2);
                ctx.fill();

            } else {

                const glow = ctx.createRadialGradient(cx + R * 0.35, cy - R * 0.35 + bob, 2, cx + R * 0.35, cy - R * 0.35 + bob, 40);

                glow.addColorStop(0, "rgba(255,250,200,1)");
                glow.addColorStop(0.3, "rgba(255,225,120,0.9)");
                glow.addColorStop(1, "rgba(255,225,120,0)");

                ctx.fillStyle = glow;
                ctx.fillRect(0, 0, w, h);

            }

            // Clouds

            ctx.fillStyle = night ? "rgba(190,210,255,0.8)" : "rgba(255,255,255,0.92)";

            for (const c of clouds) {

                c.x += c.v * dt;

                if (c.x > w + 20) c.x = -50;

                cloud(c.x, c.y, c.s);

            }

            ctx.restore();

            // Glass highlight + rim

            const gloss = ctx.createLinearGradient(0, cy - R, 0, cy);

            gloss.addColorStop(0, "rgba(255,255,255,0.55)");
            gloss.addColorStop(1, "rgba(255,255,255,0)");

            ctx.fillStyle = gloss;

            ctx.beginPath();
            ctx.ellipse(cx, cy - R * 0.5, R * 0.78, R * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "rgba(255,255,255,0.85)";
            ctx.lineWidth = 2.5;

            ctx.beginPath();
            ctx.arc(cx, cy, R, 0, Math.PI * 2);
            ctx.stroke();

            if (temp) temp.textContent = night ? "16°" : "24°";

        });

    }

    /* ====================================
       CPU GAUGE (simulated load)
       ==================================== */

    function cpuGauge(gadget) {

        const canvas = gadget.querySelector("canvas");

        if (!canvas) return;

        const { ctx, w, h } = setupCanvas(canvas);

        const label = gadget.querySelector(".gauge-value");

        let load = 30;
        let target = 30;
        let needle = 0;
        let velocity = 0;
        let nextPick = 0;

        animate(gadget, (dt, t) => {

            if (t > nextPick) {

                target = 12 + Math.random() * 58;

                nextPick = t + 1 + Math.random() * 2;

            }

            load += (target - load) * Math.min(1, dt * 1.5);

            // Spring-damped needle

            const goal = load / 100;

            velocity += (goal - needle) * 60 * dt;
            velocity *= Math.pow(0.02, dt);
            needle += velocity * dt;

            const cx = w / 2;
            const cy = h - 14;
            const R = Math.min(w / 2, h) - 12;

            ctx.clearRect(0, 0, w, h);

            // Dial

            const dial = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy, R + 6);

            dial.addColorStop(0, "rgba(255,255,255,0.95)");
            dial.addColorStop(1, "rgba(190,225,245,0.9)");

            ctx.fillStyle = dial;

            ctx.beginPath();
            ctx.arc(cx, cy, R + 6, Math.PI, 0);
            ctx.closePath();
            ctx.fill();

            // Coloured arc

            const arc = ctx.createLinearGradient(cx - R, 0, cx + R, 0);

            arc.addColorStop(0, "#4cd964");
            arc.addColorStop(0.6, "#ffd23f");
            arc.addColorStop(1, "#ff5a3d");

            ctx.strokeStyle = arc;
            ctx.lineWidth = 9;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.arc(cx, cy, R - 6, Math.PI, 0);
            ctx.stroke();

            // Ticks

            ctx.strokeStyle = "rgba(10,60,90,0.55)";
            ctx.lineWidth = 1.5;

            for (let i = 0; i <= 10; i++) {

                const a = Math.PI + (i / 10) * Math.PI;

                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16));
                ctx.lineTo(cx + Math.cos(a) * (R - 22), cy + Math.sin(a) * (R - 22));
                ctx.stroke();

            }

            // Needle

            const angle = Math.PI + Math.max(0, Math.min(1, needle)) * Math.PI;

            ctx.strokeStyle = "#c0261b";
            ctx.lineWidth = 3;

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(angle) * (R - 8), cy + Math.sin(angle) * (R - 8));
            ctx.stroke();

            const hub = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);

            hub.addColorStop(0, "#fff");
            hub.addColorStop(1, "#5b8fb0");

            ctx.fillStyle = hub;

            ctx.beginPath();
            ctx.arc(cx, cy, 7, 0, Math.PI * 2);
            ctx.fill();

            // Glass shine

            const shine = ctx.createLinearGradient(0, cy - R, 0, cy);

            shine.addColorStop(0, "rgba(255,255,255,0.6)");
            shine.addColorStop(1, "rgba(255,255,255,0)");

            ctx.fillStyle = shine;

            ctx.beginPath();
            ctx.ellipse(cx, cy - R * 0.55, R * 0.8, R * 0.38, 0, Math.PI, 0);
            ctx.fill();

            if (label) label.textContent = `${Math.round(load)}%`;

        });

    }

    window.aeroGadgetFX = { aquarium, orbweather: orbWeather, cpu: cpuGauge };

})();
