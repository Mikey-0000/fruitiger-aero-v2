/* AERO OS v3.1 frame governor.
   Watches real frame pacing and, if the desktop stutters, trims the costliest ambient effects in
   steps (1 ambient canvases, 2 lighter blur, 3 existing performance mode). Also quiets ambient
   layers while a window is being dragged. Styles: css/gov.css */
(() => {
    "use strict";
    const root = document.documentElement;
    const SK = "aeroSystemSettingsV1";
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const NAMES = ["full effects", "ambient layers paused", "lighter glass blur", "performance mode"];
    let tier = 0, floorTier = 0, enabled = true, frames = [], lastT = 0, lastEsc = 0, started = 0, stutter = 0, median = 0, raf = 0, pinned = null;

    function setTier(n, quiet) {
        n = Math.max(floorTier, Math.min(3, n));
        if (n === tier) return tier;
        tier = n; root.dataset.gov = String(n);
        if (n >= 3) root.dataset.perf = "on"; else if (root.dataset.perf === "on" && !(["on"].includes(read().perfMode))) root.dataset.perf = "off";
        if (!quiet && n > 0) notify("Smoothness", `AERO trimmed some effects (${NAMES[n]}) to keep frames steady. Turn this off in Settings.`);
        return tier;
    }

    function sample(now) {
        raf = requestAnimationFrame(sample);
        if (document.hidden) { lastT = 0; return; }
        if (!lastT) { lastT = now; return; }
        const d = now - lastT; lastT = now;
        if (d > 250) return;                       // tab switch or breakpoint, not stutter
        frames.push(d); if (frames.length > 600) frames.shift();
        if (!enabled || pinned !== null || frames.length < 40 || frames.reduce((a, b) => a + b, 0) < 3000) return;
        if (!started) started = now;
        if (now - started < 7000 || now - lastEsc < 9000) return;
        if (root.classList.contains("g-moving")) return;
        const s = frames.slice().sort((a, b) => a - b);
        median = s[s.length >> 1];
        let acc = 0, n = 0; for (let i = frames.length - 1; i >= 0 && acc < 3000; i--) { acc += frames[i]; n++; } const recent = frames.slice(-n);
        const limit = Math.max(20, median * 1.5);
        stutter = recent.filter(x => x > limit).length / recent.length;
        if ((stutter > 0.07 || median > 24) && tier < 3) { lastEsc = now; frames = []; setTier(tier + 1); }
    }

    function applyEnabled() { enabled = read().autoGov !== false; if (!enabled && pinned === null) setTier(0, true); }

    // quiet ambient layers while dragging or resizing
    let moving = 0;
    addEventListener("pointerdown", e => {
        if (e.target.closest?.(".window-titlebar:not(.window-controls *), [class*=resize], [class*=grip]") && e.target.closest?.(".app-window")) { clearTimeout(moving); root.classList.add("g-moving"); }
    }, true);
    const release = () => { clearTimeout(moving); moving = setTimeout(() => root.classList.remove("g-moving"), 180); };
    addEventListener("pointerup", release, true); addEventListener("pointercancel", release, true); addEventListener("blur", release);

    addEventListener("storage", e => { if (e.key === SK) applyEnabled(); });
    window.aeroGov = {
        tier: () => tier, enabled: () => enabled, names: () => NAMES.slice(),
        stats: () => ({ tier, stutter: +stutter.toFixed(3), medianMs: +median.toFixed(1), samples: frames.length }),
        set(n) { pinned = n === "auto" ? null : n; if (pinned !== null) setTier(pinned, true); else { started = 0; frames = []; } return tier; },
        disable() { const s = read(); s.autoGov = false; localStorage.setItem(SK, JSON.stringify(s)); enabled = false; setTier(0, true); },
        enable() { const s = read(); s.autoGov = true; localStorage.setItem(SK, JSON.stringify(s)); enabled = true; started = 0; frames = []; },
        reset() { pinned = null; started = 0; frames = []; setTier(0, true); },
        floor(n) { floorTier = Math.max(0, Math.min(2, n | 0)); if (tier < floorTier) setTier(floorTier, true); else if (floorTier === 0 && tier === 1 && pinned === null) setTier(0, true); return floorTier; }
    };

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:smooth|gov|governor)(?:\s+(off|on|reset|status|[0-3]))?$/))) {
            const a = m[1] || "status";
            if (a === "off") window.aeroGov.disable(); else if (a === "on") window.aeroGov.enable(); else if (a === "reset") window.aeroGov.reset(); else if (/^[0-3]$/.test(a)) window.aeroGov.set(+a);
            const st = window.aeroGov.stats(); notify("Smoothness", `Level ${tier} (${NAMES[tier]}). ${window.aeroGov.enabled() ? "Auto on" : "Auto off"}. Median frame ${st.medianMs || "?"} ms.`);
            return true;
        }
        return prev ? prev(l) : false;
    };

    applyEnabled(); raf = requestAnimationFrame(sample);
})();
