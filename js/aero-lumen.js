/* AERO OS v3.4 Lumen: title-bar reflections, focus rim, depth of field, wallpaper accent,
   genie open/minimise, taskbar magnify, sun rays, ambient sound, glass cards, login polish. */
(() => {
    "use strict";
    const SK = "aeroSystemSettingsV1", root = document.documentElement;
    const $ = id => document.getElementById(id);
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const save = (k, v) => { const s = read(); s[k] = v; try { localStorage.setItem(SK, JSON.stringify(s)); } catch {} };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const on = k => read()[k] !== false;
    const heavy = () => reduced.matches || +(root.dataset.gov || 0) >= 1 || root.dataset.perf === "on" || root.dataset.quality === "low";
    const touch = () => root.dataset.phone === "on";

    /* ---------- 1. reflections slide across the title bar while dragging ---------- */
    let dragWin = null;
    let reflRaf = 0;
    const setRefl = w => { if (!w || reflRaf || heavy()) return; reflRaf = requestAnimationFrame(() => { reflRaf = 0; w.style.setProperty("--lm-x", (parseFloat(w.style.left) / Math.max(1, innerWidth - 200) || .5).toFixed(2)); }); };
    document.addEventListener("pointerdown", e => { const t = e.target.closest?.(".window-titlebar"); if (t) { dragWin = t.closest(".window"); setRefl(dragWin); } }, true);
    document.addEventListener("pointermove", () => { if (dragWin) setRefl(dragWin); }, true);
    document.addEventListener("pointerup", () => { dragWin = null; }, true);

    /* ---------- 2. depth of field behind start menu / launcher / palette ---------- */
    const dofEls = () => ["start-menu", "phone-launcher", "palette", "mission-control"].map($).filter(Boolean);
    const shown = el => { if (el.hidden) return false; const c = getComputedStyle(el); return c.display !== "none" && c.visibility !== "hidden" && +c.opacity > 0.05; };
    let dofRaf = 0;
    const checkDof = () => { cancelAnimationFrame(dofRaf); dofRaf = requestAnimationFrame(() => root.classList.toggle("lm-dof", on("lumenDof") && !heavy() && dofEls().some(shown))); };
    const dofObs = new MutationObserver(() => { checkDof(); setTimeout(checkDof, 400); });
    const watchDof = () => dofEls().forEach(el => { if (!el._lm) { el._lm = 1; dofObs.observe(el, { attributes: true, attributeFilter: ["class", "style", "hidden"] }); } });

    /* ---------- 3. accent colour from the wallpaper ---------- */
    function accent() {
        const el = $("wallpaper-layer"); if (!el) return;
        const m = /url\(["']?([^"')]+)/.exec(getComputedStyle(el).backgroundImage); if (!m) return;
        const img = new Image(); img.onload = () => {
            try {
                const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d"); x.drawImage(img, 0, 0, 16, 16);
                const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, wsum = 0;
                for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), w = (mx - mn) / 255 + 0.05; r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; wsum += w; }
                r /= wsum; g /= wsum; b /= wsum;
                const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l0 = (mx + mn) / 2; let h = 0;
                const dd = mx - mn; if (dd) { h = mx === r / 255 ? ((g - b) / 255 / dd) % 6 : mx === g / 255 ? (b - r) / 255 / dd + 2 : (r - g) / 255 / dd + 4; h *= 60; if (h < 0) h += 360; }
                const s = Math.min(0.9, Math.max(0.55, dd / (1 - Math.abs(2 * l0 - 1) || 1)));
                root.style.setProperty("--lm-accent", `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 62%)`);
                root.style.setProperty("--lm-accent-a", `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 62% / .55)`);
                root.style.setProperty("--lm-accent-deep", `hsl(${h.toFixed(0)} ${(s * 100).toFixed(0)}% 38%)`);
                root.dataset.lmAccent = "on";
            } catch {}
        }; img.src = m[1];
    }

    /* ---------- 4. genie open and minimise ---------- */
    const taskOf = w => $((w.id || "").replace(/-window$/, "-task"));
    function origin(w) {
        const t = taskOf(w), r = w.getBoundingClientRect(); if (!t) return null; const tr = t.getBoundingClientRect(); if (!tr.width) return null;
        return { dx: tr.left + tr.width / 2 - (r.left + r.width / 2), dy: tr.top + tr.height / 2 - (r.top + r.height / 2) };
    }
    const seen = new WeakMap();
    const winObs = new MutationObserver(list => list.forEach(m => {
        const w = m.target, open = w.style.display === "flex", was = seen.get(w); seen.set(w, open);
        if (open && was === false && on("lumenGenie") && !heavy() && !touch() && !w.classList.contains("maximised")) {
            const o = origin(w); if (!o) return;
            w.animate([{ transform: `translate(${o.dx}px,${o.dy}px) scale(.12,.06)`, opacity: 0, filter: "blur(8px)" }, { transform: "translate(0,0) scale(1.02)", opacity: 1, filter: "blur(0)", offset: .7 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" });
        }
    }));
    const attach = () => document.querySelectorAll(".window").forEach(w => { if (!seen.has(w)) { seen.set(w, w.style.display === "flex"); winObs.observe(w, { attributes: true, attributeFilter: ["style"] }); } });
    window.addEventListener("aero:window-minimise", e => {
        if (!on("lumenGenie") || heavy() || touch()) return;
        const w = $(`${e.detail}-window`); if (!w || w.style.display !== "flex") return; const o = origin(w); if (!o) return;
        const r = w.getBoundingClientRect(), g = document.createElement("div"); g.className = "lm-ghost";
        g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; document.body.appendChild(g);
        g.animate([{ transform: "none", opacity: .9 }, { transform: `translate(${o.dx}px,${o.dy}px) scale(.1,.05)`, opacity: 0 }], { duration: 320, easing: "cubic-bezier(.5,0,.8,.4)" }).onfinish = () => g.remove();
    });

    /* ---------- 5. taskbar magnify ---------- */
    let mRaf = 0, mx = -1;
    function magnify() {
        mRaf = 0; const bar = $("taskbar"); if (!bar) return;
        bar.querySelectorAll(".taskbar-app").forEach(b => {
            if (!b.offsetParent) return;
            if (mx < 0) { b.style.removeProperty("--lm-s"); b.style.removeProperty("--lm-y"); return; }
            const r = b.getBoundingClientRect(), d = Math.abs(mx - (r.left + r.width / 2)), k = Math.max(0, 1 - d / 110);
            b.style.setProperty("--lm-s", (1 + 0.26 * k * k).toFixed(3)); b.style.setProperty("--lm-y", (-7 * k * k).toFixed(1) + "px");
        });
    }
    document.addEventListener("pointermove", e => {
        if (e.pointerType === "touch" || touch() || heavy() || !on("lumenMagnify")) return;
        const bar = $("taskbar"); if (!bar) return; const r = bar.getBoundingClientRect();
        const inside = e.clientY >= r.top - 4 && e.clientY <= r.bottom;
        const nx = inside ? e.clientX : -1; if (nx === mx) return; mx = nx; if (!mRaf) mRaf = requestAnimationFrame(magnify);
    }, { passive: true });

    /* ---------- 6. sun rays (follow the real weather when it is on) ---------- */
    const rays = document.createElement("div"); rays.id = "lm-rays"; rays.setAttribute("aria-hidden", "true");
    function raysSync() {
        const w = root.dataset.weather, h = new Date().getHours(), day = h >= 7 && h < 19;
        const want = on("lumenRays") && !heavy() && (w ? w === "clear" || w === "cloudy" : day) && root.dataset.theme !== "night";
        rays.dataset.mood = w === "cloudy" ? "soft" : "full"; rays.hidden = !want;
    }

    /* ---------- 7. ambient sound ---------- */
    let ac, master, nodes = [], timer = 0, mode = "off";
    const PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    function noise(c) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 3; } const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s; }
    function layer(c, type, freq, q, lfoHz, depth, base) {
        const n = noise(c), f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = c.createGain(); g.gain.value = base; const o = c.createOscillator(), og = c.createGain(); o.frequency.value = lfoHz; og.gain.value = depth;
        o.connect(og).connect(g.gain); n.connect(f).connect(g).connect(master); n.start(); o.start(); nodes.push(n, o);
    }
    function ping() {
        if (!ac || ac.state !== "running") return; const t = ac.currentTime, f = PENT[Math.random() * PENT.length | 0] * (Math.random() < .3 ? .5 : 1);
        const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + 2.6);
        o.connect(g).connect(master); o.start(t); o.stop(t + 2.7);
    }
    function drip() {
        if (!ac || ac.state !== "running") return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(900 + Math.random() * 700, t); o.frequency.exponentialRampToValueAtTime(260, t + .12);
        g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(master); o.start(t); o.stop(t + .2);
    }
    function stopAmbient() { clearInterval(timer); nodes.forEach(n => { try { n.stop(); } catch {} }); nodes = []; if (master) master.gain.value = 0; }
    function setAmbient(m, persist = true) {
        stopAmbient(); mode = m; if (persist) save("lumenAmbient", m); if (m === "off") return mode;
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return mode;
        if (!ac) { ac = new C(); master = ac.createGain(); master.connect(ac.destination); }
        master.gain.value = .07; ac.resume?.();
        if (m === "water" || m === "mix") layer(ac, "lowpass", 700, .7, .13, .35, .55);
        if (m === "wind" || m === "mix") layer(ac, "bandpass", 420, .9, .07, .45, .5);
        timer = setInterval(() => { if (document.hidden) return; if ((m === "water" || m === "mix") && Math.random() < .45) drip(); if ((m === "chimes" || m === "mix") && Math.random() < .3) ping(); }, 900);
        return mode;
    }
    document.addEventListener("visibilitychange", () => { if (!ac) return; document.hidden ? ac.suspend() : (mode !== "off" && ac.resume()); });
    const resumeOnTap = () => { const m = read().lumenAmbient; if (m && m !== "off" && mode === "off") setAmbient(m, false); };
    document.addEventListener("pointerdown", resumeOnTap, { once: true });

    /* ---------- 8. glass cards: clock, calendar, now playing ---------- */
    let cards, cardTimer = 0;
    function mediaNow() {
        for (const f of document.querySelectorAll("iframe")) {
            try { const d = f.contentDocument; if (!d) continue; for (const m of d.querySelectorAll("audio,video")) if (!m.paused && !m.ended && m.currentTime > 0) return (d.title || "").replace(/^AERO\s*/i, "") || "Playing"; } catch {}
        }
        return "";
    }
    function drawCards() {
        if (!cards) return; const n = new Date(), p = v => String(v).padStart(2, "0");
        cards.querySelector(".lc-t").textContent = `${p(n.getHours())}:${p(n.getMinutes())}`;
        cards.querySelector(".lc-d").textContent = n.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
        const first = (new Date(n.getFullYear(), n.getMonth(), 1).getDay() + 6) % 7, days = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
        let h = "<b>M</b><b>T</b><b>W</b><b>T</b><b>F</b><b>S</b><b>S</b>" + "<i></i>".repeat(first);
        for (let d = 1; d <= days; d++) h += `<span${d === n.getDate() ? ' class="today"' : ""}>${d}</span>`;
        cards.querySelector(".lm-cal-g").innerHTML = h; cards.querySelector(".lm-cal-h").textContent = n.toLocaleDateString(undefined, { month: "long", year: "numeric" });
        const np = mediaNow(); const el = cards.querySelector(".lm-np"); el.dataset.on = np ? "1" : "0"; el.querySelector("b").textContent = np || "Nothing playing"; el.querySelector("small").textContent = np ? "Now playing" : "Start music or a video";
    }
    function setCards(v, persist = true) {
        if (persist) save("lumenCards", !!v);
        if (!v) { cards?.remove(); cards = null; clearInterval(cardTimer); return false; }
        if (cards) return true;
        cards = document.createElement("aside"); cards.id = "lm-cards"; cards.setAttribute("aria-label", "Desktop cards");
        cards.innerHTML = '<div class="lm-card lm-clock"><div class="lc-t"></div><div class="lc-d"></div></div><div class="lm-card lm-cal"><div class="lm-cal-h"></div><div class="lm-cal-g"></div></div><div class="lm-card lm-np"><span class="lm-eq"><i></i><i></i><i></i></span><div><b></b><small></small></div></div>';
        ($("wallpaper-layer") || document.body).after(cards); drawCards(); cardTimer = setInterval(drawCards, 5000); return true;
    }

    /* ---------- 9. login screen ---------- */
    function login() {
        const s = $("login-screen"); if (!s || s.dataset.lm) return; s.dataset.lm = "1";
        const rays2 = document.createElement("div"); rays2.className = "lg-rays"; s.prepend(rays2);
        const hello = document.createElement("div"); hello.className = "lg-hello";
        const h = new Date().getHours(); hello.textContent = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; s.querySelector(".login-panel")?.prepend(hello);
        const panel = s.querySelector(".login-panel"), av = s.querySelector(".login-avatar");
        if (av) av.insertAdjacentHTML("beforeend", '<i class="lg-ring r1"></i><i class="lg-ring r2"></i>');
        s.addEventListener("pointermove", e => {
            if (heavy() || touch()) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
            s.style.setProperty("--lg-x", x.toFixed(3)); s.style.setProperty("--lg-y", y.toFixed(3));
        }, { passive: true });
        const btn = $("login-button");
        btn?.addEventListener("click", () => {
            if (heavy() || btn.disabled) return; const r = (av || btn).getBoundingClientRect();
            const b = document.createElement("div"); b.id = "lg-burst"; b.style.left = r.left + r.width / 2 + "px"; b.style.top = r.top + r.height / 2 + "px"; document.body.appendChild(b); setTimeout(() => b.remove(), 900);
        }, true);
    }

    /* ---------- wiring ---------- */
    function apply() {
        root.dataset.lumen = on("lumen") ? "on" : "off";
        raysSync(); checkDof();
        if (read().lumenCards === true) setCards(true, false); else setCards(false, false);
    }
    function init() {
        document.body.appendChild(rays); attach(); watchDof(); accent(); login(); apply();
        const wl = $("wallpaper-layer"); if (wl) new MutationObserver(accent).observe(wl, { attributes: true, attributeFilter: ["style", "class"] });
        new MutationObserver(() => { attach(); watchDof(); }).observe(document.body, { childList: true });
        new MutationObserver(raysSync).observe(root, { attributes: true, attributeFilter: ["data-weather", "data-theme", "data-gov", "data-perf"] });
        window.addEventListener("storage", e => { if (!e.key || e.key === SK) apply(); });
        setInterval(raysSync, 600000);
    }
    window.aeroLumen = { accent, ambient: setAmbient, cards: setCards, rays: v => { save("lumenRays", !!v); raysSync(); }, dof: v => { save("lumenDof", !!v); checkDof(); }, genie: v => save("lumenGenie", !!v), magnify: v => save("lumenMagnify", !!v), mode: () => mode };

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^ambient(?: sound)?\s*(off|water|wind|chimes|mix)?$/))) { setAmbient(m[1] || "mix"); return true; }
        if ((m = l.match(/^(cards|glass cards)\s*(on|off)?$/))) { setCards(m[2] ? m[2] === "on" : !cards); return true; }
        if ((m = l.match(/^(rays|sun rays|genie|magnify|dof|lumen)\s+(on|off)$/))) { const k = { rays: "lumenRays", "sun rays": "lumenRays", genie: "lumenGenie", magnify: "lumenMagnify", dof: "lumenDof", lumen: "lumen" }[m[1]]; save(k, m[2] === "on"); apply(); return true; }
        return prev ? prev(l) : false;
    };
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const rows = [["Ambient sound: water", "ambient water"], ["Ambient sound: wind", "ambient wind"], ["Ambient sound: chimes", "ambient chimes"], ["Ambient sound: off", "ambient off"], ["Desktop glass cards on/off", "cards"], ["Sun rays on", "rays on"], ["Sun rays off", "rays off"]];
        return rows.filter(r => ql.length > 1 && (r[0] + " " + r[1]).toLowerCase().includes(ql)).map(r => ({ k: "Lumen", t: r[0], s: "Run: " + r[1], go: () => window.aeroRunExtra3(r[1]) }));
    });

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
