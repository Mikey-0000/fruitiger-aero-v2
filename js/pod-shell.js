/* AERO pod shell (pod.html): scales the player to the window and runs the click wheel. The OS lives in #pod-screen. */
(() => {
    "use strict";
    const root = document.documentElement, shell = document.getElementById("pod-shell"), screen = document.getElementById("pod-screen"), wheel = document.getElementById("pod-wheel");
    const SK = "aeroSystemSettingsV1";
    try { const s = JSON.parse(localStorage.getItem(SK)) || {}; if (s.podMode !== "on") { s.podMode = "on"; localStorage.setItem(SK, JSON.stringify(s)); } } catch { /* ignore */ }
    function fit() { const s = Math.max(.3, Math.min(1, (innerHeight - 20) / 680, (innerWidth - 20) / 380)); shell.style.transform = `translate(-50%,-50%) scale(${s.toFixed(3)})`; }
    shell.style.cssText += ";position:fixed;left:50%;top:50%;margin:0;transform-origin:50% 50%";
    fit(); addEventListener("resize", fit);
    const send = (op, d) => { try { screen.contentWindow.postMessage({ aero: "pod-nav", op, d }, location.origin); } catch { /* not ready */ } };
    wheel.querySelector(".c").addEventListener("click", () => send("home"));
    let g = null;
    const ang = (e, r) => Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    wheel.addEventListener("pointerdown", e => {
        if (e.target.closest(".c")) return;
        const r = wheel.getBoundingClientRect(); const a = ang(e, r); g = { a0: a, a, acc: 0, moved: false, r }; wheel.setPointerCapture?.(e.pointerId);
    });
    wheel.addEventListener("pointermove", e => {
        if (!g) return;
        const a = ang(e, g.r); let d = a - g.a; if (d > 180) d -= 360; if (d < -180) d += 360; g.a = a; g.acc += d;
        if (Math.abs(g.acc) > 14) { g.moved = true; send("scroll", Math.sign(g.acc) * 46); g.acc = 0; try { navigator.vibrate?.(4); } catch { /* ignore */ } }
    });
    wheel.addEventListener("pointerup", () => {
        if (!g) return; const s = g; g = null; if (s.moved) return; const a = s.a0;
        send(a < -135 || a > 135 ? "prev" : a < -45 ? "back" : a <= 45 ? "next" : "play");
    });
    wheel.addEventListener("pointercancel", () => { g = null; });
    addEventListener("keydown", e => { if (e.key === "Escape") send("back"); });
})();
