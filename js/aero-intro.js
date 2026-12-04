/* AERO OS v3.6 startup film: ribbons of light swirl in, form an orb, flare, and resolve into the AERO wordmark.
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
            const RIB = Array.from({ length: 3 }, (_, i) => ({ ph: i * 2.1, fx: 1, fy: 1.5, hue: 150 + i * 22, w: 1.6, off: i / 3 }));
            const dust = Array.from({ length: 60 }, () => ({ a: Math.random() * 6.283, r: .2 + Math.random() * .9, s: .3 + Math.random() * 1, d: Math.random() }));
            let t0 = 0, done = false, raf = 0;
            const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); removeEventListener("resize", fit); removeEventListener("keydown", key, true); stopSound(); host.classList.add("ai-out"); setTimeout(() => { host.remove(); playing = null; resolve(true); }, 420); };
            const key = e => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } };
            host.addEventListener("pointerdown", finish); addEventListener("keydown", key, true);

            function ribbon(r, T, conv) {
                const N = 60, amp = (1 - conv) * .62 + .02, spin = T * 1.6 + r.ph;
                ctx.beginPath();
                for (let i = 0; i <= N; i++) {
                    const u = i / N, a = u * 6.283 * 1.15 + spin, k = (1 - u * .35) * amp;
                    const x = cx + Math.cos(a * r.fx) * S * k * 1.15 * (1 - conv * .6) + Math.sin(a * .5 + r.ph) * S * .06 * (1 - conv);
                    const y = cy + Math.sin(a * r.fy) * S * k * .8 * (1 - conv * .6) + Math.cos(a * .7) * S * .05 * (1 - conv);
                    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
                }
                const g = ctx.createLinearGradient(cx - S * .5, cy, cx + S * .5, cy);
                g.addColorStop(0, `hsla(${r.hue},95%,60%,0)`); g.addColorStop(.35, `hsla(${r.hue},95%,62%,.85)`); g.addColorStop(.65, `hsla(${r.hue + 25},100%,75%,.9)`); g.addColorStop(1, `hsla(${r.hue},95%,60%,0)`);
                ctx.strokeStyle = g; ctx.lineWidth = S * .02 * r.w * (1 - conv * .5); ctx.stroke();
                ctx.lineWidth = S * .003 * r.w; ctx.strokeStyle = `hsla(${r.hue + 20},100%,92%,.85)`; ctx.stroke();
            }

            function frame(now) {
                if (done) return; raf = requestAnimationFrame(frame); if (!t0) t0 = now; const ms = window.__introT != null ? window.__introT : now - t0, T = ms / 1000;
                if (ms > DUR) return finish();
                // background: deep teal into bright aqua as the orb forms
                const lit = ease(seg(T, 2.7, 4.2));
                const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * .9);
                bg.addColorStop(0, `rgb(${10 + 30 * lit | 0},${34 + 120 * lit | 0},${46 + 150 * lit | 0})`); bg.addColorStop(1, `rgb(2,${8 + 30 * lit | 0},${14 + 60 * lit | 0})`);
                ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
                ctx.globalCompositeOperation = "lighter";
                const conv = ease(seg(T, .5, 2.8)), fadeIn = out(seg(T, 0, 1));
                ctx.globalAlpha = fadeIn * (1 - seg(T, 3.0, 3.8) * .75);
                RIB.forEach(r => ribbon(r, T * (1 + conv * 1.4), conv));
                // dust drawn into the centre
                ctx.globalAlpha = fadeIn * (1 - seg(T, 3.2, 4.4));
                dust.forEach(p => {
                    const k = 1 - ((T * .25 * p.s + p.d) % 1), a = p.a + T * .8 * p.s, r = k * p.r * S * .6 * (1 - conv * .35);
                    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .75; ctx.fillStyle = `rgba(190,255,230,${(1 - k) * .9})`; ctx.fillRect(x, y, 2.2 * dpr, 2.2 * dpr);
                });
                // the orb
                const ob = out(seg(T, 2.0, 3.2)), pulse = 1 + Math.sin(T * 7) * .02 * seg(T, 3.2, 5);
                if (ob > 0) {
                    const R = S * .115 * ob * pulse; ctx.globalAlpha = 1;
                    const glow = ctx.createRadialGradient(cx, cy, R * .2, cx, cy, R * 4.2); glow.addColorStop(0, "rgba(150,255,220,.7)"); glow.addColorStop(.4, "rgba(40,190,200,.25)"); glow.addColorStop(1, "rgba(0,80,120,0)");
                    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 4.2, 0, 6.283); ctx.fill();
                    const o = ctx.createRadialGradient(cx - R * .3, cy - R * .35, R * .08, cx, cy, R); o.addColorStop(0, "#ffffff"); o.addColorStop(.35, "#b6ffe2"); o.addColorStop(.75, "#36c98a"); o.addColorStop(1, "#0a6a63");
                    ctx.fillStyle = o; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
                }
                // shockwave and flare
                const sw = seg(T, 2.9, 4.1);
                if (sw > 0 && sw < 1) { ctx.globalAlpha = (1 - sw) * .9; ctx.strokeStyle = "#d8fff0"; ctx.lineWidth = S * .008 * (1 - sw) + 1; ctx.beginPath(); ctx.arc(cx, cy, S * .12 + out(sw) * S * .75, 0, 6.283); ctx.stroke(); }
                const fl = Math.sin(clamp(seg(T, 2.85, 3.9)) * Math.PI);
                if (fl > 0) {
                    ctx.globalAlpha = fl * .95; const L = S * (.35 + fl * .6);
                    const h = ctx.createLinearGradient(cx - L, cy, cx + L, cy); h.addColorStop(0, "rgba(120,255,220,0)"); h.addColorStop(.5, "rgba(255,255,255,1)"); h.addColorStop(1, "rgba(120,255,220,0)");
                    ctx.fillStyle = h; ctx.fillRect(cx - L, cy - S * .004 * fl - 1, L * 2, S * .008 * fl + 2);
                    const v = ctx.createLinearGradient(cx, cy - L * .35, cx, cy + L * .35); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(.5, "rgba(210,255,240,.8)"); v.addColorStop(1, "rgba(255,255,255,0)");
                    ctx.fillStyle = v; ctx.fillRect(cx - 1.5, cy - L * .35, 3, L * .7);
                }
                // wordmark
                const wt = out(seg(T, 3.3, 4.5));
                if (wt > 0) {
                    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = wt;
                    const fs = S * .15, ty = cy + S * .28 + (1 - wt) * S * .03; ctx.font = `200 ${fs}px "Segoe UI","Inter",system-ui,sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    const sp = fs * (.5 - .32 * wt); const word = "AERO", wdt = [...word].map(c => ctx.measureText(c).width + sp), tot = wdt.reduce((a, b) => a + b, 0) - sp; let x = cx - tot / 2;
                    ctx.shadowColor = "rgba(120,255,220,.9)"; ctx.shadowBlur = S * .03 * wt;
                    const grad = ctx.createLinearGradient(cx - tot / 2, 0, cx + tot / 2, 0); const sh = seg(T, 4.1, 5.3), hp = clamp(sh * 1.4 - .2); grad.addColorStop(0, "#c4f7ea"); grad.addColorStop(clamp(hp - .18), "#c4f7ea"); grad.addColorStop(hp, "#ffffff"); grad.addColorStop(clamp(hp + .18), "#aef0ff"); grad.addColorStop(1, "#aef0ff"); ctx.fillStyle = grad;
                    [...word].forEach((c, i) => { ctx.textAlign = "left"; ctx.fillText(c, x, ty); x += wdt[i]; });
                    ctx.shadowBlur = 0;
                    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = wt * .8; ctx.font = `300 ${S * .026}px "Segoe UI","Inter",system-ui,sans-serif`; ctx.fillStyle = "#bff7ff"; ctx.textAlign = "center";
                    ctx.fillText("O P E R A T I N G   S Y S T E M", cx, ty + fs * .75);
                }
                // wash to white at the end
                const wash = seg(T, 5.3, 6.0); if (wash > 0) { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = wash; ctx.fillStyle = "#e9fbff"; ctx.fillRect(0, 0, W, H); }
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
