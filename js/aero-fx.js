/* ========================================
   AERO OS - FX ENGINE (v2)
   One canvas replaces hundreds of animated DOM nodes:
   iridescent soap bubbles that drift, dodge the cursor
   and pop when clicked. Pauses itself when hidden,
   when a screen covers the desktop, and downgrades
   itself on slow machines.
   ======================================== */

(() => {

    "use strict";

    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) return;

    /* ====================================
       CANVAS LAYER
       ==================================== */

    const layer = document.createElement("div");

    layer.className = "aero-bubble-layer";

    layer.setAttribute("aria-hidden", "true");

    const canvas = document.createElement("canvas");

    layer.appendChild(canvas);

    desktop.prepend(layer);

    const ctx = canvas.getContext("2d", { alpha: true });

    let width = 0;
    let height = 0;
    let dpr = 1;

    let quality = "high";

    function resize() {

        const rect = desktop.getBoundingClientRect();

        width = Math.max(1, Math.round(rect.width));
        height = Math.max(1, Math.round(rect.height));

        dpr = Math.min(
            window.devicePixelRatio || 1,
            quality === "high" ? 1.5 : 1
        );

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    }

    new ResizeObserver(resize).observe(desktop);

    /* ====================================
       BUBBLE SPRITE (drawn once, reused)
       ==================================== */

    function makeSprite(size) {

        const sprite = document.createElement("canvas");

        sprite.width = size;
        sprite.height = size;

        const g = sprite.getContext("2d");

        const c = size / 2;

        // Body: clear centre, tinted glassy rim

        let grad = g.createRadialGradient(c, c, size * 0.18, c, c, c);

        grad.addColorStop(0, "rgba(180, 240, 255, 0)");
        grad.addColorStop(0.72, "rgba(170, 235, 255, 0.10)");
        grad.addColorStop(0.9, "rgba(200, 250, 255, 0.34)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0.78)");

        g.fillStyle = grad;
        g.beginPath();
        g.arc(c, c, c - 1, 0, Math.PI * 2);
        g.fill();

        // Iridescence: lime on one side, violet on the other

        grad = g.createRadialGradient(
            c * 0.55, c * 0.6, 0,
            c * 0.55, c * 0.6, c * 1.05
        );

        grad.addColorStop(0, "rgba(170, 255, 140, 0.30)");
        grad.addColorStop(1, "rgba(170, 255, 140, 0)");

        g.fillStyle = grad;
        g.beginPath();
        g.arc(c, c, c - 1, 0, Math.PI * 2);
        g.fill();

        grad = g.createRadialGradient(
            c * 1.5, c * 1.45, 0,
            c * 1.5, c * 1.45, c * 1.05
        );

        grad.addColorStop(0, "rgba(255, 150, 235, 0.26)");
        grad.addColorStop(1, "rgba(255, 150, 235, 0)");

        g.fillStyle = grad;
        g.beginPath();
        g.arc(c, c, c - 1, 0, Math.PI * 2);
        g.fill();

        // Main specular highlight

        g.save();
        g.translate(c * 0.64, c * 0.5);
        g.rotate(-0.6);
        g.scale(1, 0.55);

        grad = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.42);

        grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");

        g.fillStyle = grad;
        g.beginPath();
        g.arc(0, 0, c * 0.42, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Soft bounce light

        g.save();
        g.translate(c * 1.4, c * 1.5);
        g.scale(1, 0.5);

        grad = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.3);

        grad.addColorStop(0, "rgba(255, 255, 255, 0.5)");
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");

        g.fillStyle = grad;
        g.beginPath();
        g.arc(0, 0, c * 0.3, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Rim line

        g.strokeStyle = "rgba(255, 255, 255, 0.55)";
        g.lineWidth = Math.max(1, size / 80);
        g.beginPath();
        g.arc(c, c, c - 1.5, 0, Math.PI * 2);
        g.stroke();

        return sprite;

    }

    const sprite = makeSprite(128);

    /* ====================================
       SIMULATION
       ==================================== */

    const bubbles = [];
    const droplets = [];

    let target = 18;

    function updateTarget() {

        const base = Math.round((width * height) / 65000);

        target = quality === "high"
            ? Math.max(10, Math.min(26, base))
            : Math.max(5, Math.min(9, Math.round(base / 2.5)));

    }

    function spawnBubble(fromBottom = true, tiny = false) {

        const r = tiny
            ? 4 + Math.random() * 6
            : 14 + Math.pow(Math.random(), 2.2) * 62;

        bubbles.push({

            x: Math.random() * width,

            y: fromBottom
                ? height + r + Math.random() * 120
                : Math.random() * height,

            r,

            vy: tiny
                ? -(30 + Math.random() * 30)
                : -(10 + (90 - r) * 0.28 + Math.random() * 10),

            vx: 0,

            phase: Math.random() * Math.PI * 2,

            sway: 8 + Math.random() * 26,

            alpha: tiny ? 0.85 : 0.45 + Math.random() * 0.45,

            life: tiny ? 1.6 : Infinity

        });

    }

    function pop(bubble) {

        const count = Math.min(16, Math.round(6 + bubble.r / 5));

        for (let i = 0; i < count; i++) {

            const angle = Math.random() * Math.PI * 2;

            const speed = 40 + Math.random() * 120;

            droplets.push({

                x: bubble.x + Math.cos(angle) * bubble.r * 0.9,
                y: bubble.y + Math.sin(angle) * bubble.r * 0.9,

                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 20,

                r: 1 + Math.random() * 2.2,

                life: 0.5 + Math.random() * 0.4,
                max: 0.9

            });

        }

        const index = bubbles.indexOf(bubble);

        if (index > -1) bubbles.splice(index, 1);

    }

    const pointer = { x: -9999, y: -9999, active: false };

    function step(dt, time) {

        while (bubbles.filter(b => b.life === Infinity).length < target) {

            spawnBubble(bubbles.length >= 3);

            if (bubbles.length > 80) break;

        }

        for (let i = bubbles.length - 1; i >= 0; i--) {

            const b = bubbles[i];

            // Dodge the cursor

            if (pointer.active) {

                const dx = b.x - pointer.x;
                const dy = b.y - pointer.y;
                const reach = b.r + 70;
                const d2 = dx * dx + dy * dy;

                if (d2 < reach * reach && d2 > 1) {

                    const d = Math.sqrt(d2);
                    const push = (1 - d / reach) * 420;

                    b.vx += (dx / d) * push * dt;
                    b.vy += (dy / d) * push * dt * 0.5;

                }

            }

            b.vx *= Math.pow(0.12, dt);

            b.x += (b.vx + Math.sin(time * 0.0007 + b.phase) * b.sway * 0.5) * dt;
            b.y += b.vy * dt;

            if (b.life !== Infinity) {

                b.life -= dt;

                if (b.life <= 0) bubbles.splice(i, 1);

            } else if (b.y < -b.r - 20) {

                bubbles.splice(i, 1);

            }

        }

        for (let i = droplets.length - 1; i >= 0; i--) {

            const d = droplets[i];

            d.vy += 260 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.life -= dt;

            if (d.life <= 0) droplets.splice(i, 1);

        }

    }

    function draw() {

        ctx.clearRect(0, 0, width, height);

        for (const b of bubbles) {

            const fade = b.life === Infinity
                ? Math.min(1, Math.max(0, (b.y + b.r) / 90)) * 1
                : Math.min(1, b.life);

            ctx.globalAlpha = b.alpha * Math.min(1, fade + 0.15);

            ctx.drawImage(
                sprite,
                b.x - b.r,
                b.y - b.r,
                b.r * 2,
                b.r * 2
            );

        }

        ctx.fillStyle = "#ffffff";

        for (const d of droplets) {

            ctx.globalAlpha = Math.max(0, d.life / d.max) * 0.9;

            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();

        }

        ctx.globalAlpha = 1;

    }

    /* ====================================
       LOOP (self-pausing, self-tuning)
       ==================================== */

    let frame = 0;
    let last = 0;
    let slowFrames = 0;
    let sampleFrames = 0;
    let sampleTime = 0;
    let running = false;

    function covered() {

        return desktop.inert ||
            desktop.classList.contains("flip3d-active");

    }

    function loop(now) {

        frame = 0;

        if (document.hidden) {

            running = false;

            return;

        }

        if (covered()) {

            ctx.clearRect(0, 0, width, height);

            last = 0;

            frame = window.setTimeout(
                () => requestAnimationFrame(loop),
                300
            );

            return;

        }

        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;

        // Quality governor: judge average frame time over ~1.5s

        if (last) {

            sampleFrames++;
            sampleTime += now - last;

            if (sampleTime > 1500) {

                const average = sampleTime / sampleFrames;

                if (average > 30 && quality === "high") {

                    slowFrames++;

                    if (slowFrames >= 2) setQuality("low");

                } else {

                    slowFrames = 0;

                }

                sampleFrames = 0;
                sampleTime = 0;

            }

        }

        last = now;

        step(dt, now);
        draw();

        frame = requestAnimationFrame(loop);

    }

    function start() {

        if (running) return;

        running = true;

        last = 0;

        frame = requestAnimationFrame(loop);

    }

    function setQuality(level) {

        quality = level;

        document.documentElement.dataset.quality = level;

        resize();
        updateTarget();

    }

    document.addEventListener("visibilitychange", () => {

        if (!document.hidden) start();

    });

    /* ====================================
       POINTER INTERACTION
       ==================================== */

    let lastTrail = 0;

    desktop.addEventListener("pointermove", event => {

        const rect = desktop.getBoundingClientRect();

        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active = true;

        // Little trail bubbles, only over the bare desktop

        if (event.target !== desktop) return;

        const now = performance.now();

        if (now - lastTrail < 140 || bubbles.length > 70) return;

        lastTrail = now;

        spawnBubble(false, true);

        const tiny = bubbles[bubbles.length - 1];

        tiny.x = pointer.x;
        tiny.y = pointer.y;

    }, { passive: true });

    desktop.addEventListener("pointerleave", () => {

        pointer.active = false;

    });

    // Click a bubble to pop it

    desktop.addEventListener("pointerdown", event => {

        if (event.target !== desktop) return;

        const rect = desktop.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        for (let i = bubbles.length - 1; i >= 0; i--) {

            const b = bubbles[i];

            if (Math.hypot(b.x - x, b.y - y) <= b.r) {

                pop(b);

                break;

            }

        }

    });

    /* ====================================
       GO
       ==================================== */

    resize();
    updateTarget();

    for (let i = 0; i < target; i++) spawnBubble(false);

    start();

    window.aeroFX = { setQuality, pop: () => bubbles[0] && pop(bubbles[0]) };

})();
