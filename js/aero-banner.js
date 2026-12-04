/* AERO OS v3.8: signature banner. Hangs from a pin, sways, and swings when the pointer brushes past it. */
(() => {
    "use strict";
    const tag = document.getElementById("developer-tag"); if (!tag) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    tag.insertAdjacentHTML("afterbegin", '<i class="bn-body"></i><i class="bn-cord l"></i><i class="bn-cord r"></i><i class="bn-pin"></i><i class="bn-shine"></i>');
    tag.insertAdjacentHTML("beforeend", '<span class="bn-tip">View the source on GitHub</span>');
    tag.setAttribute("aria-label", "Mikey-0000 on GitHub, opens in a new tab");
    if (!reduced.matches) tag.classList.add("bn-idle");
    let th = 0, w = 0, raf = 0, lastX = null, lastT = 0;
    const step = () => {
        w += -th * 0.06 - w * 0.045; th += w;
        if (Math.abs(th) < 0.03 && Math.abs(w) < 0.03) { th = 0; w = 0; tag.style.removeProperty("--bn-rot"); tag.classList.add("bn-idle"); raf = 0; return; }
        tag.style.setProperty("--bn-rot", th.toFixed(2) + "deg"); raf = requestAnimationFrame(step);
    };
    const kick = v => { if (reduced.matches) return; w = Math.max(-5, Math.min(5, w + v)); tag.classList.remove("bn-idle"); if (!raf) raf = requestAnimationFrame(step); };
    document.addEventListener("pointermove", e => {
        if (e.pointerType === "touch") return;
        const r = tag.getBoundingClientRect(), t = performance.now();
        if (e.clientY < r.top - 30 || e.clientY > r.bottom + 30 || e.clientX < r.left - 40 || e.clientX > r.right + 40) { lastX = null; return; }
        if (lastX !== null && t - lastT < 80) { const dx = e.clientX - lastX; if (Math.abs(dx) > 2) kick(dx * 0.018); }
        lastX = e.clientX; lastT = t;
    }, { passive: true });
    tag.addEventListener("click", () => { try { window.aeroTrophy?.("banner"); } catch { /* ignore */ } });
})();
