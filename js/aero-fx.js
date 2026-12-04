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

    // Dandelion seed: a fluffy tuft of fine hairs

    function makeSeed(size) {

        const c = document.createElement("canvas");

        c.width = size;
        c.height = size;

        const g = c.getContext("2d");

        const m = size / 2;

        g.strokeStyle = "rgba(255,255,255,0.85)";
        g.lineWidth = 1;
        g.lineCap = "round";

        for (let i = 0; i < 22; i++) {

            const a = (i / 22) * Math.PI * 2;

            const len = m * (0.78 + (i % 3) * 0.08);

            g.beginPath();
            g.moveTo(m, m);
            g.lineTo(m + Math.cos(a) * len, m + Math.sin(a) * len);
            g.stroke();

            g.fillStyle = "rgba(255,255,255,0.95)";
            g.beginPath();
            g.arc(m + Math.cos(a) * len, m + Math.sin(a) * len, 1.3, 0, Math.PI * 2);
            g.fill();

        }

        g.fillStyle = "rgba(255,240,200,0.95)";
        g.beginPath();
        g.arc(m, m, 2.2, 0, Math.PI * 2);
        g.fill();

        return c;

    }

    // One butterfly wing, drawn once and mirrored

    function makeWing(hue) {

        const c = document.createElement("canvas");

        c.width = 64;
        c.height = 64;

        const g = c.getContext("2d");

        const grad = g.createLinearGradient(0, 0, 60, 40);

        grad.addColorStop(0, `hsla(${hue}, 90%, 75%, 0.95)`);
        grad.addColorStop(1, `hsla(${hue + 50}, 90%, 60%, 0.75)`);

        g.fillStyle = grad;

        g.beginPath();
        g.moveTo(2, 32);
        g.bezierCurveTo(10, 0, 58, 2, 60, 22);
        g.bezierCurveTo(60, 34, 36, 34, 2, 32);
        g.fill();

        g.beginPath();
        g.moveTo(2, 33);
        g.bezierCurveTo(26, 36, 50, 40, 46, 56);
        g.bezierCurveTo(40, 66, 12, 52, 2, 33);
        g.fillStyle = `hsla(${hue + 20}, 90%, 70%, 0.8)`;
        g.fill();

        g.strokeStyle = "rgba(255,255,255,0.7)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(2, 32);
        g.bezierCurveTo(10, 0, 58, 2, 60, 22);
        g.stroke();

        g.fillStyle = "rgba(255,255,255,0.8)";

        [[40, 14, 3], [30, 20, 2], [26, 44, 2.4]].forEach(([x, y, r]) => {

            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();

        });

        return c;

    }

    // Firefly glow + cherry-blossom petal sprites

    function makeGlow() {

        const c = document.createElement("canvas");

        c.width = 64;
        c.height = 64;

        const g = c.getContext("2d");

        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);

        grad.addColorStop(0, "rgba(255,255,200,1)");
        grad.addColorStop(0.18, "rgba(220,255,120,0.85)");
        grad.addColorStop(0.5, "rgba(170,255,100,0.25)");
        grad.addColorStop(1, "rgba(170,255,100,0)");

        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);

        return c;

    }

    function makePetal() {

        const c = document.createElement("canvas");

        c.width = 32;
        c.height = 32;

        const g = c.getContext("2d");

        const grad = g.createLinearGradient(4, 4, 28, 28);

        grad.addColorStop(0, "rgba(255,236,244,0.98)");
        grad.addColorStop(1, "rgba(255,160,198,0.9)");

        g.fillStyle = grad;

        g.beginPath();
        g.moveTo(16, 2);
        g.bezierCurveTo(30, 6, 30, 24, 16, 30);
        g.bezierCurveTo(2, 24, 2, 6, 16, 2);
        g.fill();

        g.strokeStyle = "rgba(255,120,170,0.55)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(16, 6);
        g.lineTo(16, 26);
        g.stroke();

        return c;

    }

    const glowSprite = makeGlow();
    const petalSprite = makePetal();

    const fireflies = [];
    const petals = [];

    let mood = { night: false, sakura: false };

    function syncMood() {

        const d = document.documentElement.dataset;

        mood.night = d.tod === "night" || d.theme === "night";
        mood.sakura = d.theme === "sakura";

        while (mood.night && fireflies.length < 22) {

            fireflies.push({
                x: Math.random() * width,
                y: height * (0.3 + Math.random() * 0.65),
                p: Math.random() * 6.28,
                s: 8 + Math.random() * 18,
                r: 10 + Math.random() * 14
            });

        }

        if (!mood.night) fireflies.length = 0;

        while (mood.sakura && petals.length < 34) {

            petals.push({
                x: Math.random() * width,
                y: Math.random() * height,
                v: 28 + Math.random() * 40,
                sway: 20 + Math.random() * 40,
                p: Math.random() * 6.28,
                a: Math.random() * 6.28,
                spin: (Math.random() - 0.5) * 2.4,
                size: 10 + Math.random() * 12
            });

        }

        if (!mood.sakura) petals.length = 0;

    }

    setInterval(syncMood, 1000);

    const seedSprite = makeSeed(40);

    const wingSprites = [makeWing(150), makeWing(190)];

    let nature = true;

    const seeds = [];
    const flies = [];
    const ripples = [];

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

    function spawnSeed(initial) {

        seeds.push({

            x: initial ? Math.random() * width : -30,
            y: Math.random() * height * 0.8,
            size: 12 + Math.random() * 12,
            speed: 14 + Math.random() * 22,
            bob: 18 + Math.random() * 30,
            phase: Math.random() * 6.28,
            spin: (Math.random() - 0.5) * 0.8,
            angle: Math.random() * 6.28,
            alpha: 0.55 + Math.random() * 0.4

        });

    }

    function spawnFly(index) {

        flies.push({

            x: Math.random() * width,
            y: height * (0.25 + Math.random() * 0.4),
            t: Math.random() * 100,
            size: 22 + Math.random() * 10,
            sprite: wingSprites[index % wingSprites.length],
            speed: 0.18 + Math.random() * 0.12,
            ox: Math.random() * 1000,
            oy: Math.random() * 1000

        });

    }

    function setNature(on) {

        nature = on;

        if (on && !seeds.length) {

            for (let i = 0; i < 5; i++) spawnSeed(true);

            spawnFly(0);
            spawnFly(1);

        }

        if (!on) {

            seeds.length = 0;
            flies.length = 0;

        }

    }

    // Open windows, cached: bubbles bounce off their edges

    let windowRects = [];
    let rectStamp = 0;

    function refreshWindowRects(now) {

        if (now - rectStamp < 250) return;

        rectStamp = now;

        const base = desktop.getBoundingClientRect();

        windowRects = [...desktop.querySelectorAll(".app-window")]
            .filter(el => el.style.display === "flex" && !el.classList.contains("is-leaving"))
            .map(el => {

                const r = el.getBoundingClientRect();

                return { l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top };

            });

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

        // Bounce bubbles off window edges

        refreshWindowRects(time);

        for (const b of bubbles) {

            for (const w of windowRects) {

                if (b.x + b.r < w.l || b.x - b.r > w.r || b.y + b.r < w.t || b.y - b.r > w.b) continue;

                const overlapLeft = b.x + b.r - w.l;
                const overlapRight = w.r - (b.x - b.r);
                const overlapTop = b.y + b.r - w.t;
                const overlapBottom = w.b - (b.y - b.r);

                const smallest = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

                if (smallest === overlapBottom) { b.y += overlapBottom; b.vy = Math.abs(b.vy) * 0.5 + 8; }
                else if (smallest === overlapTop) { b.y -= overlapTop; b.vy = -Math.abs(b.vy) - 6; }
                else if (smallest === overlapLeft) { b.x -= overlapLeft; b.vx = -Math.abs(b.vx) - 60; }
                else { b.x += overlapRight; b.vx = Math.abs(b.vx) + 60; }

            }

        }

        if (nature) {

            for (let i = seeds.length - 1; i >= 0; i--) {

                const sd = seeds[i];

                sd.x += sd.speed * dt;
                sd.y += Math.sin(time * 0.0006 + sd.phase) * sd.bob * dt - 3 * dt;
                sd.angle += sd.spin * dt;

                if (sd.x > width + 40 || sd.y < -40) {

                    seeds.splice(i, 1);

                    spawnSeed(false);

                }

            }

            for (const f of flies) {

                f.t += dt * f.speed;

                const nx = f.x + Math.cos(f.t * 2.1 + f.ox) * 70 * dt + 22 * dt;
                const ny = f.y + Math.sin(f.t * 3.3 + f.oy) * 55 * dt;

                f.x = nx > width + 60 ? -60 : nx;
                f.y = Math.max(40, Math.min(height - 120, ny));

            }

        }

        for (const ff of fireflies) {

            ff.x += Math.sin(time * 0.0004 + ff.p) * ff.s * dt;
            ff.y += Math.cos(time * 0.0003 + ff.p * 2) * ff.s * 0.6 * dt;

            if (ff.x < -20) ff.x = width + 20;
            if (ff.x > width + 20) ff.x = -20;

            ff.y = Math.max(40, Math.min(height - 60, ff.y));

        }

        for (const pt of petals) {

            pt.y += pt.v * dt;
            pt.x += (Math.sin(time * 0.0008 + pt.p) * pt.sway + 14) * dt;
            pt.a += pt.spin * dt;

            if (pt.y > height + 20) { pt.y = -20; pt.x = Math.random() * width; }
            if (pt.x > width + 20) pt.x = -20;

        }

        for (let i = ripples.length - 1; i >= 0; i--) {

            ripples[i].age += dt;

            if (ripples[i].age > 1.3) ripples.splice(i, 1);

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

        if (nature) {

            for (const sd of seeds) {

                ctx.globalAlpha = sd.alpha;

                ctx.save();
                ctx.translate(sd.x, sd.y);
                ctx.rotate(sd.angle);
                ctx.drawImage(seedSprite, -sd.size / 2, -sd.size / 2, sd.size, sd.size);
                ctx.restore();

            }

            const clock = performance.now() / 1000;

            for (const f of flies) {

                const flap = Math.abs(Math.cos(clock * 9 + f.ox));

                const heading = Math.cos(f.t * 2.1 + f.ox) > -0.3 ? 1 : -1;

                ctx.globalAlpha = 0.92;

                ctx.save();
                ctx.translate(f.x, f.y);
                ctx.scale(heading, 1);
                ctx.rotate(Math.sin(f.t * 3.3 + f.oy) * 0.25);

                // Two wings, mirrored, squashing as they flap

                ctx.save();
                ctx.scale(flap * 0.8 + 0.2, 1);
                ctx.drawImage(f.sprite, 0, -f.size / 2, f.size, f.size);
                ctx.scale(-1, 1);
                ctx.drawImage(f.sprite, 0, -f.size / 2, f.size, f.size);
                ctx.restore();

                ctx.globalAlpha = 1;
                ctx.strokeStyle = "rgba(20,70,90,0.8)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, -f.size * 0.3);
                ctx.lineTo(0, f.size * 0.3);
                ctx.stroke();

                ctx.restore();

            }

        }

        for (const pt of petals) {

            ctx.globalAlpha = 0.85;

            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.a);
            ctx.scale(1, 0.55 + Math.abs(Math.sin(pt.a * 1.3)) * 0.45);
            ctx.drawImage(petalSprite, -pt.size / 2, -pt.size / 2, pt.size, pt.size);
            ctx.restore();

        }

        if (fireflies.length) {

            const clock = performance.now() / 1000;

            ctx.globalCompositeOperation = "lighter";

            for (const ff of fireflies) {

                ctx.globalAlpha = 0.25 + Math.max(0, Math.sin(clock * 1.6 + ff.p)) * 0.75;

                ctx.drawImage(glowSprite, ff.x - ff.r, ff.y - ff.r, ff.r * 2, ff.r * 2);

            }

            ctx.globalCompositeOperation = "source-over";

        }

        for (const rp of ripples) {

            const t = rp.age / 1.3;

            const radius = 8 + t * 150;

            ctx.globalAlpha = (1 - t) * 0.7;

            ctx.lineWidth = 2.5 * (1 - t) + 0.5;

            for (let ring = 0; ring < 3; ring++) {

                const rr = radius - ring * 16;

                if (rr <= 2) continue;

                ctx.strokeStyle = ring === 0 ? "rgba(255,255,255,0.95)" : "rgba(170,240,255,0.7)";

                ctx.beginPath();
                ctx.ellipse(rp.x, rp.y, Math.max(0.01, rr), Math.max(0.01, rr) * 0.55, 0, 0, Math.PI * 2);
                ctx.stroke();

            }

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

            // Cursor-trail bubbles are decoration, not targets

            if (b.life !== Infinity) continue;

            if (Math.hypot(b.x - x, b.y - y) <= b.r) {

                pop(b);

                window.dispatchEvent(new CustomEvent("aero:bubble-pop"));

                return;

            }

        }

        // Empty water: drop a ripple

        if (ripples.length < 8) {

            ripples.push({ x, y, age: 0 });

            window.aeroSound?.play("bloop");

        }

    });

    /* ====================================
       GO
       ==================================== */

    resize();
    updateTarget();

    for (let i = 0; i < target; i++) spawnBubble(false);

    start();

    setNature(true);

    // A pop of bubbles + droplets from a screen point (icon launches)

    function burst(clientX, clientY, count = 9) {

        const rect = desktop.getBoundingClientRect();

        const x = clientX - rect.left;
        const y = clientY - rect.top;

        for (let i = 0; i < count; i++) {

            const a = Math.random() * Math.PI * 2;

            bubbles.push({
                x: x + Math.cos(a) * 8,
                y: y + Math.sin(a) * 8,
                r: 4 + Math.random() * 9,
                vy: -(60 + Math.random() * 90),
                vx: Math.cos(a) * (40 + Math.random() * 80),
                phase: Math.random() * 6.28,
                sway: 6 + Math.random() * 14,
                alpha: 0.9,
                life: 1.1 + Math.random() * 0.5
            });

            droplets.push({
                x, y,
                vx: Math.cos(a) * (60 + Math.random() * 110),
                vy: Math.sin(a) * (60 + Math.random() * 110) - 40,
                r: 1 + Math.random() * 2,
                life: 0.5 + Math.random() * 0.3,
                max: 0.8
            });

        }

    }

    // Tiny bubbles shed behind a dragged window

    let lastShed = 0;

    function trail(clientX, clientY) {

        const now = performance.now();

        if (now - lastShed < 45 || bubbles.length > 90) return;

        lastShed = now;

        const rect = desktop.getBoundingClientRect();

        spawnBubble(false, true);

        const b = bubbles[bubbles.length - 1];

        b.x = clientX - rect.left + (Math.random() - 0.5) * 26;
        b.y = clientY - rect.top + (Math.random() - 0.5) * 26;
        b.r = 3 + Math.random() * 6;
        b.vy = -(20 + Math.random() * 30);
        b.life = 1.2;

    }

    syncMood();

    window.aeroFX = { state: { bubbles, ripples, seeds, flies, fireflies, petals }, burst, trail, syncMood, setQuality, setNature, pop: () => bubbles[0] && pop(bubbles[0]) };

})();
