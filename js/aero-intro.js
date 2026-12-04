/* AERO OS v3.6 startup film (v4.6 reworked as a fluid animatic): ribbons of light spiral in as comet trails with motion blur, drifting bubbles and a slow camera push, form an orb, flare, and resolve into the AERO wordmark.
   An original animation in the spirit of a console boot sequence. Click or press Esc/Enter to skip. */
(() => {
    "use strict";
    const SK = "aeroSystemSettingsV1", DUR = 6200;
    const settings = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const heavy = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const out = t => 1 - Math.pow(1 - t, 3);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const seg = (t, a, b) => clamp((t - a) / (b - a));
    let playing = null;

    function sound() {
        try {
            const C = window.AudioContext || window.webkitAudioContext; if (!C) return () => {};
            const ac = new C(); ac.resume?.(); const m = ac.createGain(); m.gain.value = .0; m.connect(ac.destination);
            const t = ac.currentTime; m.gain.linearRampToValueAtTime(.16, t + .4); m.gain.setValueAtTime(.16, t + 4.2); m.gain.linearRampToValueAtTime(0, t + 6);
            const tone = (f, at, len, type = "sine", v = .5) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(v, t + at + .05); g.gain.exponentialRampToValueAtTime(.001, t + at + len); o.connect(g).connect(m); o.start(t + at); o.stop(t + at + len + .1); };
            const sw = ac.createOscillator(), sg = ac.createGain(); sw.type = "sawtooth"; sw.frequency.setValueAtTime(110, t); sw.frequency.exponentialRampToValueAtTime(880, t + 2.8); sg.gain.setValueAtTime(.05, t); sg.gain.linearRampToValueAtTime(.12, t + 2.7); sg.gain.linearRampToValueAtTime(0, t + 3.1);
            const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(5000, t + 2.8); sw.connect(lp).connect(sg).connect(m); sw.start(t); sw.stop(t + 3.2);
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 2.9 + i * .06, 3, "sine", .32));
            tone(130.81, 2.9, 3, "triangle", .4); tone(2093, 3.0, 2.4, "sine", .12);
            return () => { try { ac.close(); } catch {} };
        } catch { return () => {}; }
    }

    function play(force = false) {
        if (playing) return playing;
        if (!force && (settings().bootIntro === false || heavy() || navigator.webdriver)) return Promise.resolve(false);
        playing = new Promise(resolve => {
            const host = document.createElement("div"); host.id = "aero-intro";
            const cv = document.createElement("canvas"); host.appendChild(cv);
            const hint = document.createElement("div"); hint.className = "ai-skip"; hint.textContent = "Click to skip"; host.appendChild(hint);
            document.body.appendChild(host);
            const dpr = Math.min(2, devicePixelRatio || 1); const ctx = cv.getContext("2d");
            let W, H, cx, cy, S; const fit = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); cx = W / 2; cy = H * .47; S = Math.min(W, H); };
            fit(); addEventListener("resize", fit);
            const stopSound = sound();
            const sm = t => t * t * t * (t * (t * 6 - 15) + 10);
            const back = t => { const c = 2.70158; return 1 + c * Math.pow(t - 1, 3) + (c - 1) * Math.pow(t - 1, 2); };
            const RIB = Array.from({ length: 6 }, (_, i) => ({ ph: i * 1.05, fx: 1 + (i % 3) * .5, fy: 1.5 - (i % 2) * .4, hue: 140 + i * 14, w: 1 + (i % 3) * .3, lag: 1.1 + i * .08, tilt: (i - 2.5) * .18 }));
            const dust = Array.from({ length: 70 }, () => ({ a: Math.random() * 6.283, r: .2 + Math.random() * .9, s: .3 + Math.random() * 1, d: Math.random() }));
            const bub = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), r: .015 + Math.random() * .05, s: .02 + Math.random() * .05, p: Math.random() * 6.283, z: .4 + Math.random() * .6 }));
            let t0 = 0, done = false, raf = 0, first = true;
            const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); removeEventListener("resize", fit); removeEventListener("keydown", key, true); stopSound(); host.classList.add("ai-out"); setTimeout(() => { host.remove(); playing = null; resolve(true); }, 420); };
            const key = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } };
            host.addEventListener("pointerdown", finish); addEventListener("keydown", key, true);

            // Each ribbon is the recent path of one light moving on a spiral that tightens toward the centre,
            // so every curve is continuous in time (no jumps) and the speed builds smoothly.
            const conv = t => sm(seg(t, .3, 2.9)), phi = t => 1.6 * t + .85 * t * t;
            function pos(r, t) {
                const c = conv(t), a = phi(t) + r.ph, k = (1 - c) * .5 + .012, z = 1 + .28 * Math.sin(a * .5 + r.ph);
                const x = Math.cos(a * r.fx) * k * 1.2 * z, y = Math.sin(a * r.fy) * k * .78 * z + Math.sin(a * .4 + r.ph) * .05 * (1 - c);
                const cs = Math.cos(r.tilt), sn = Math.sin(r.tilt);
                return [cx + (x * cs - y * sn) * S, cy + (x * sn + y * cs) * S, z];
            }
            function ribbon(r, T, vis) {
                const N = 70; let px = 0, py = 0; ctx.lineCap = "butt";
                for (let pass = 0; pass < 2; pass++) {
                    for (let i = 0; i <= N; i++) {
                        const u = i / N, [x, y, z] = pos(r, Math.max(0, T - u * r.lag));
                        if (i) {
                            const w = 1 - u; ctx.globalAlpha = vis * w * w * (pass ? .9 : .75);
                            ctx.strokeStyle = pass ? `hsl(${r.hue + 25},100%,92%)` : `hsl(${r.hue + u * 30},95%,${62 + w * 22}%)`;
                            ctx.lineWidth = (pass ? S * .004 : S * .024) * r.w * z * w + 1;
                            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
                        }
                        px = x; py = y;
                    }
                }
            }

            function frame(now) {
                if (done) return; raf = requestAnimationFrame(frame); if (!t0) t0 = now; const ms = window.__introT != null ? window.__introT : now - t0, T = ms / 1000;
                if (ms > DUR) return finish();
                // background: deep teal into bright aqua as the orb forms; a translucent fill leaves soft motion trails
                const lit = sm(seg(T, 2.7, 4.4));
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * .9);
                bg.addColorStop(0, `rgb(${10 + 30 * lit | 0},${34 + 120 * lit | 0},${46 + 150 * lit | 0})`); bg.addColorStop(1, `rgb(2,${8 + 30 * lit | 0},${14 + 60 * lit | 0})`);
                ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = first || window.__introT != null ? 1 : T < 2.9 ? .3 : .55; first = false; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
                // camera: slow push-in with a gentle drift, then a rush through the light at the end
                const zm = 1.1 - .1 * sm(seg(T, 0, 3)) + .02 * seg(T, 3, 5.2) + .75 * Math.pow(sm(seg(T, 5.2, 6.2)), 2), dx = Math.sin(T * .5) * S * .008 * (1 - seg(T, 2.5, 3.5)), dy = Math.cos(T * .4) * S * .006 * (1 - seg(T, 2.5, 3.5));
                ctx.setTransform(zm, 0, 0, zm, cx - cx * zm + dx, cy - cy * zm + dy);
                ctx.globalCompositeOperation = "lighter";
                const fadeIn = out(seg(T, 0, 1.1));
                // aero bubbles drifting up
                bub.forEach(b => {
                    const yy = ((b.y - T * b.s) % 1 + 1) % 1, x = b.x * W + Math.sin(T * .6 + b.p) * S * .02, y = yy * H, r = b.r * S * b.z;
                    ctx.globalAlpha = .2 * b.z * fadeIn * (1 - seg(T, 4.6, 5.4));
                    const g = ctx.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); g.addColorStop(0, "rgba(220,255,250,.35)"); g.addColorStop(.8, "rgba(120,240,230,.08)"); g.addColorStop(1, "rgba(200,255,250,.6)");
                    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
                });
                const vis = fadeIn * (1 - sm(seg(T, 2.9, 3.7)));
                if (vis > 0) RIB.forEach(r => ribbon(r, T, vis));
                // dust drawn into the centre
                const cv2 = conv(T); ctx.globalAlpha = fadeIn * (1 - seg(T, 3.2, 4.4));
                dust.forEach(p => {
                    const k = 1 - ((T * .25 * p.s + p.d) % 1), a = p.a + T * .8 * p.s, r = k * p.r * S * .6 * (1 - cv2 * .35);
                    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .75; ctx.fillStyle = `rgba(190,255,230,${(1 - k) * .9})`; ctx.fillRect(x, y, 2.2 * dpr, 2.2 * dpr);
                });
                // the orb, popping in with a little overshoot
                const os = seg(T, 1.9, 3.1), ob = os > 0 ? back(os) : 0, pulse = 1 + Math.sin(T * 6) * .018 * seg(T, 3.2, 5);
                if (ob > 0) {
                    const R = S * .115 * ob * pulse; ctx.globalAlpha = Math.min(1, os * 3);
                    const glow = ctx.createRadialGradient(cx, cy, R * .2, cx, cy, R * 4.2); glow.addColorStop(0, "rgba(150,255,220,.7)"); glow.addColorStop(.4, "rgba(40,190,200,.25)"); glow.addColorStop(1, "rgba(0,80,120,0)");
                    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 4.2, 0, 6.283); ctx.fill();
                    const o = ctx.createRadialGradient(cx - R * .3, cy - R * .35, R * .08, cx, cy, R); o.addColorStop(0, "#ffffff"); o.addColorStop(.35, "#b6ffe2"); o.addColorStop(.75, "#36c98a"); o.addColorStop(1, "#0a6a63");
                    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = o; ctx.beginPath(); ctx.arc(cx, cy, Math.max(0, R), 0, 6.283); ctx.fill();
                    const gl = ctx.createLinearGradient(0, cy - R, 0, cy); gl.addColorStop(0, "rgba(255,255,255,.7)"); gl.addColorStop(1, "rgba(255,255,255,0)");
                    ctx.fillStyle = gl; ctx.beginPath(); ctx.ellipse(cx, cy - R * .5, R * .68, R * .42, 0, 0, 6.283); ctx.fill();
                    ctx.globalCompositeOperation = "lighter";
                }
                // two shockwaves and the flare
                [[2.9, 4.1], [3.1, 4.4]].forEach(([a, b]) => {
                    const s = seg(T, a, b);
                    if (s > 0 && s < 1) { ctx.globalAlpha = (1 - s) * (1 - s) * .9; ctx.strokeStyle = "#d8fff0"; ctx.lineWidth = S * .008 * (1 - s) + 1; ctx.beginPath(); ctx.arc(cx, cy, S * .12 + out(s) * S * .75, 0, 6.283); ctx.stroke(); }
                });
                const fl = Math.sin(seg(T, 2.85, 3.9) * Math.PI);
                if (fl > 0) {
                    ctx.globalAlpha = fl * .95; const L = S * (.35 + fl * .6);
                    const h = ctx.createLinearGradient(cx - L, cy, cx + L, cy); h.addColorStop(0, "rgba(120,255,220,0)"); h.addColorStop(.5, "rgba(255,255,255,1)"); h.addColorStop(1, "rgba(120,255,220,0)");
                    ctx.fillStyle = h; ctx.fillRect(cx - L, cy - S * .004 * fl - 1, L * 2, S * .008 * fl + 2);
                    const v = ctx.createLinearGradient(cx, cy - L * .35, cx, cy + L * .35); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(.5, "rgba(210,255,240,.8)"); v.addColorStop(1, "rgba(255,255,255,0)");
                    ctx.fillStyle = v; ctx.fillRect(cx - 1.5, cy - L * .35, 3, L * .7);
                }
                // wordmark: letters rise in one after another while the spacing tightens
                const wt = out(seg(T, 3.2, 4.6));
                if (wt > 0) {
                    ctx.globalCompositeOperation = "source-over";
                    const fs = S * .15, ty = cy + S * .28; ctx.font = `200 ${fs}px "Segoe UI","Inter",system-ui,sans-serif`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
                    const sp = fs * (.5 - .32 * wt), word = [..."AERO"], wdt = word.map(c => ctx.measureText(c).width + sp), tot = wdt.reduce((a, b) => a + b, 0) - sp; let x = cx - tot / 2;
                    ctx.shadowColor = "rgba(120,255,220,.9)"; ctx.shadowBlur = S * .03 * wt;
                    const grad = ctx.createLinearGradient(cx - tot / 2, 0, cx + tot / 2, 0); const sh = seg(T, 4.1, 5.3), hp = clamp(sh * 1.4 - .2); grad.addColorStop(0, "#c4f7ea"); grad.addColorStop(clamp(hp - .18), "#c4f7ea"); grad.addColorStop(hp, "#ffffff"); grad.addColorStop(clamp(hp + .18), "#aef0ff"); grad.addColorStop(1, "#aef0ff"); ctx.fillStyle = grad;
                    word.forEach((c, i) => {
                        const lt = sm(seg(T, 3.25 + i * .12, 4.35 + i * .12)); ctx.globalAlpha = lt;
                        if (lt > 0) { const k = 1.18 - .18 * lt; ctx.save(); ctx.translate(x + wdt[i] / 2 - sp / 2, ty + (1 - lt) * S * .045); ctx.scale(k, k); ctx.fillText(c, -(wdt[i] - sp) / 2, 0); ctx.restore(); }
                        x += wdt[i];
                    });
                    ctx.shadowBlur = 0;
                    ctx.globalAlpha = sm(seg(T, 4.0, 5.0)) * .8; ctx.font = `300 ${S * .026}px "Segoe UI","Inter",system-ui,sans-serif`; ctx.fillStyle = "#bff7ff"; ctx.textAlign = "center";
                    ctx.fillText("O P E R A T I N G   S Y S T E M", cx, ty + fs * .75 + (1 - sm(seg(T, 4.0, 5.0))) * S * .01);
                }
                // smooth wash to white as the camera pushes through
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                const wash = sm(seg(T, 5.3, 6.05)); if (wash > 0) { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = wash; ctx.fillStyle = "#e9fbff"; ctx.fillRect(0, 0, W, H); }
                ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
            }
            raf = requestAnimationFrame(frame);
        });
        return playing;
    }
    window.aeroIntro = { play, duration: DUR };
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if (l === "intro" || l === "startup film" || l === "boot film") { play(true); return true; }
        if ((m = l.match(/^quick start\s+(on|off)$/))) { const s = settings(); s.quickStart = m[1] === "on"; try { localStorage.setItem(SK, JSON.stringify(s)); } catch {} return true; }
        if ((m = l.match(/^(?:intro|boot intro|startup film)\s+(on|off)$/))) { const s = settings(); s.bootIntro = m[1] === "on"; try { localStorage.setItem(SK, JSON.stringify(s)); } catch {} return true; }
        return prev ? prev(l) : false;
    };
})();
