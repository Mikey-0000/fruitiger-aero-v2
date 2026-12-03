/* ========================================
   AERO OS v2.6.5 - GLASS PHYSICS
   Wobble and inertia when dragging windows, throw to an edge to snap,
   depth of field behind maximised windows, layered parallax.
   ======================================== */
(() => {
    "use strict";
    const desktop = document.getElementById("desktop");
    if (!desktop) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const settings = () => { try { return JSON.parse(localStorage.getItem("aeroSystemSettingsV1") || "{}") || {}; } catch { return {}; } };
    const on = () => !reduced.matches && settings().physics !== false && !document.documentElement.dataset.a11y?.includes("flat");

    let drag = null, free = null, raf = 0;
    const samples = [];

    const winById = el => el?.closest?.(".app-window");
    const clampPos = (w, x, y) => ({ x: Math.max(0, Math.min(x, innerWidth - w.offsetWidth)), y: Math.max(0, Math.min(y, innerHeight - w.offsetHeight - 48)) });

    function loop() {
        raf = 0; let again = false;
        if (drag) {
            // spring the tilt toward the horizontal velocity
            const w = drag.win;
            drag.target = Math.max(-7, Math.min(7, drag.vx * 0.45));
            drag.ang += (drag.target - drag.ang) * 0.18;
            w.style.rotate = `${drag.ang.toFixed(2)}deg`;
            again = true;
        } else if (free) {
            const w = free.win; let { x, y, vx, vy } = free;
            x += vx; y += vy; vx *= 0.92; vy *= 0.92;
            const c = clampPos(w, x, y);
            if (c.x !== x) { vx *= -0.45; x = c.x; } if (c.y !== y) { vy *= -0.45; y = c.y; }
            free.x = x; free.y = y; free.vx = vx; free.vy = vy;
            w.style.left = `${x}px`; w.style.top = `${y}px`;
            free.ang *= 0.86; w.style.rotate = `${free.ang.toFixed(2)}deg`;
            if (Math.hypot(vx, vy) < 0.35 && Math.abs(free.ang) < 0.15) { w.style.rotate = ""; const land = free; free = null; landed(w, land); } else again = true;
        }
        if (again) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }

    function landed(w, f) {
        if (!f.moved) return;
        const r = w.getBoundingClientRect();
        window.aeroFX?.burst?.(r.left + r.width / 2, r.bottom - 4, 6);   // bubbles pop where it lands
    }

    document.addEventListener("pointerdown", e => {
        if (e.button !== 0 || !on()) return;
        const bar = e.target.closest?.(".window-titlebar"); if (!bar || e.target.closest(".window-controls")) return;
        const w = winById(bar); if (!w || w.classList.contains("maximised")) return;
        if (free) { free.win.style.rotate = ""; free = null; }
        drag = { win: w, ang: 0, vx: 0, vy: 0 }; samples.length = 0; kick();
    }, true);

    function release() {
        if (!drag) return;
        const d = drag; drag = null; const w = d.win;
        const speed = Math.hypot(d.vx, d.vy);
        if (speed > 24) {                                   // a proper throw: snap to the edge it was thrown at
            const id = w.id.replace(/-window$/, "");
            if (Math.abs(d.vx) > Math.abs(d.vy)) { const cell = d.vx < 0 ? [0, 0, .5, 1] : [.5, 0, .5, 1]; w.style.rotate = ""; window.aeroSnapLayout?.(id, cell); window.aeroFX?.burst?.(d.vx < 0 ? 8 : innerWidth - 8, innerHeight / 2, 10); return; }
            if (d.vy < 0) { w.style.rotate = ""; typeof maximiseApplication === "function" && !w.classList.contains("maximised") && maximiseApplication(id); return; }
        }
        if (speed > 2) { free = { win: w, x: parseFloat(w.style.left) || w.getBoundingClientRect().left, y: parseFloat(w.style.top) || w.getBoundingClientRect().top, vx: d.vx * 0.55, vy: d.vy * 0.55, ang: d.ang, moved: true }; kick(); }
        else w.style.rotate = "";
    }
    document.addEventListener("pointermove", e => {
        if (!drag) return;
        const now = performance.now(); samples.push({ t: now, x: e.clientX, y: e.clientY });
        while (samples.length > 8 || (samples.length && now - samples[0].t > 140)) samples.shift();
        if (samples.length > 1) { const b = samples[samples.length - 1]; let a = samples[samples.length - 2]; for (let i = samples.length - 2; i >= 0 && b.t - samples[i].t <= 70; i--) a = samples[i]; const dt = Math.max(8, b.t - a.t); drag.vx = (b.x - a.x) / dt * 16; drag.vy = (b.y - a.y) / dt * 16; }
    }, true);
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);

    // grabbing a drifting window stops it
    // (handled in pointerdown above)

    /* ---------- Depth of field + layered parallax ---------- */
    let dof = false;
    function checkDof() {
        const max = [...document.querySelectorAll(".app-window.maximised")].some(w => w.style.display !== "none" && !w.classList.contains("vd-hidden"));
        if (max !== dof) { dof = max; document.documentElement.classList.toggle("has-maximised", max); }
    }
    setInterval(checkDof, 350);
    window.aeroPhysics = { release, enabled: on, fling(w, vx, vy) { drag = { win: w, ang: 0, vx, vy }; release(); } };
})();
