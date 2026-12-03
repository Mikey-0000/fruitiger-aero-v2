// ========================================
// AERO VISUALISER MODES: bubbles, ribbons, tunnel
// Each takes (ctx, w, h, bins, level, t) and paints a full frame.
// ========================================

(() => {

    "use strict";

    function backdrop(ctx, w, h, hueA, hueB) {

        const g = ctx.createLinearGradient(0, 0, w, h);

        g.addColorStop(0, `hsl(${hueA} 70% 14%)`);
        g.addColorStop(1, `hsl(${hueB} 75% 8%)`);

        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

    }

    // ---- Bubbles: one glass bubble per frequency band rises with the beat

    const bubbles = [];

    function bubbleMode(ctx, w, h, bins, level, t) {

        backdrop(ctx, w, h, 200, 230);

        if (bins && level > 0.05) {

            const spawn = Math.round(level * 3);

            for (let i = 0; i < spawn && bubbles.length < 90; i++) {

                const band = Math.floor(Math.random() * Math.min(48, bins.length));

                const power = bins[band] / 255;

                bubbles.push({
                    x: (band / 48) * w + (Math.random() - 0.5) * 30,
                    y: h + 20,
                    r: 8 + power * 38,
                    vy: 40 + power * 160,
                    hue: 170 + band * 3,
                    p: Math.random() * 6.28
                });

            }

        }

        ctx.globalCompositeOperation = "lighter";

        for (let i = bubbles.length - 1; i >= 0; i--) {

            const b = bubbles[i];

            b.y -= b.vy / 60;
            b.x += Math.sin(t / 700 + b.p) * 0.7;

            if (b.y < -60) { bubbles.splice(i, 1); continue; }

            const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 1, b.x, b.y, b.r);

            g.addColorStop(0, "rgba(255,255,255,0.75)");
            g.addColorStop(0.5, `hsla(${b.hue},90%,65%,0.18)`);
            g.addColorStop(1, `hsla(${b.hue},95%,70%,0.55)`);

            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, 6.2832);
            ctx.fill();

        }

        ctx.globalCompositeOperation = "source-over";

    }

    // ---- Ribbons: three flowing glass waves driven by bass, mid, treble

    function ribbonMode(ctx, w, h, bins, level, t) {

        backdrop(ctx, w, h, 215, 260);

        const n = bins ? bins.length : 0;

        const band = (from, to) => {

            if (!n) return 0.04;

            let sum = 0;

            for (let i = from; i < to; i++) sum += bins[i];

            return sum / ((to - from) * 255);

        };

        const energy = [band(0, 8), band(8, 40), band(40, 100)];

        ctx.globalCompositeOperation = "lighter";

        energy.forEach((e, r) => {

            const amp = 14 + e * h * 0.34;

            ctx.beginPath();

            for (let x = 0; x <= w; x += 6) {

                const y = h / 2 + (r - 1) * h * 0.14 +
                    Math.sin(x / (90 + r * 40) + t / (500 + r * 180)) * amp +
                    Math.sin(x / 47 - t / 330) * amp * 0.3;

                if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);

            }

            ctx.lineWidth = 6 + e * 16;
            ctx.lineCap = "round";
            ctx.strokeStyle = `hsla(${175 + r * 45},95%,${58 + e * 25}%,0.55)`;
            ctx.shadowColor = `hsl(${175 + r * 45},100%,65%)`;
            ctx.shadowBlur = 18;
            ctx.stroke();

        });

        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = "source-over";

    }

    // ---- Tunnel: glowing rings rush toward the viewer, pulsing with the beat

    let tunnelPhase = 0;

    function tunnelMode(ctx, w, h, bins, level, t) {

        backdrop(ctx, w, h, 190, 240);

        tunnelPhase = (tunnelPhase + 0.006 + level * 0.03) % 1;

        const cx = w / 2;
        const cy = h / 2;
        const max = Math.hypot(w, h) / 2;

        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < 14; i++) {

            const f = (i / 14 + tunnelPhase) % 1;

            const r = Math.pow(f, 2.2) * max;

            const sides = 6;

            ctx.beginPath();

            for (let s = 0; s <= sides; s++) {

                const a = (s / sides) * 6.2832 + t / 2500 + i * 0.05;

                const wobble = 1 + (bins ? (bins[(s * 9 + i) % bins.length] / 255) * 0.18 : 0);

                const x = cx + Math.cos(a) * r * wobble;
                const y = cy + Math.sin(a) * r * wobble;

                if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);

            }

            ctx.strokeStyle = `hsla(${180 + f * 90},95%,65%,${0.05 + f * 0.55})`;
            ctx.lineWidth = 1 + f * 5;
            ctx.stroke();

        }

        ctx.globalCompositeOperation = "source-over";

    }

    window.aeroViz = { bubbles: bubbleMode, ribbons: ribbonMode, tunnel: tunnelMode };

})();
