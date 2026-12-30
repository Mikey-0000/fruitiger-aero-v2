/* AERO OS v4.7 motion batch: glass pop-in, dock-style icon wave, startup cascade, water-drop ripples and a
   shutdown that pulls the desktop into the start orb. Everything switches off with Settings > Animations
   (or the Run word `motion off`), prefers-reduced-motion, flat accessibility mode and performance mode. */
(() => {
    "use strict";
    const SK = "aeroSystemSettingsV1", root = document.documentElement;
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const on = () => read().motionStyle !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches && root.dataset.perf !== "on" && !/\bflat\b/.test(root.dataset.a11y || "") && !root.dataset.inpod;
    const $ = s => document.querySelector(s);
    const ease = "cubic-bezier(.2,.9,.25,1.12)";

    const css = document.createElement("style");
    css.textContent = `
.mo-sweep{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit}
.mo-sweep::after{content:"";position:absolute;top:0;bottom:0;width:38%;left:-45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-18deg);animation:moSweep .75s .08s ease-out forwards}
@keyframes moSweep{to{left:115%}}
.mo-ring{position:fixed;z-index:99990;pointer-events:none;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:2px solid rgba(255,255,255,.85);box-shadow:0 0 10px rgba(140,225,255,.55),inset 0 0 8px rgba(190,245,255,.4);opacity:0;animation:moRing .95s cubic-bezier(.15,.6,.3,1) forwards}
@keyframes moRing{0%{transform:scale(.2);opacity:.9}70%{opacity:.35}100%{transform:scale(var(--s,9));opacity:0}}
.mo-drop{position:fixed;z-index:99990;pointer-events:none;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,rgba(160,230,255,.75) 55%,rgba(60,170,230,.4));animation:moDrop .7s cubic-bezier(.2,.7,.3,1) forwards}
@keyframes moDrop{to{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
.mo-bub{position:fixed;z-index:99990;pointer-events:none;border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95),rgba(190,240,255,.35) 45%,rgba(120,210,245,.12) 70%);border:1px solid rgba(255,255,255,.7);animation:moBub var(--d,.9s) ease-out forwards}
@keyframes moBub{0%{transform:translate(0,0) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1.1);opacity:0}}
#mo-shut{position:fixed;inset:0;z-index:2147482000;pointer-events:all}
#mo-orb{position:fixed;z-index:2147482001;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 34% 30%,#fff,#b6ffe2 35%,#36c98a 75%,#0a6a63);box-shadow:0 0 40px 14px rgba(120,255,220,.55);opacity:0}
`;
    document.head.appendChild(css);

    /* ---- helpers ---- */
    const idOf = a => typeof a === "string" ? a : a && a.id;
    const iconFor = id => document.getElementById(`${id}-icon`) || $(`#desktop-icons [data-app="${id}"]`);
    const dockFor = id => $(`#taskbar .pinned-app[data-app="${id}"]`) || $(`#taskbar [data-app="${id}"]`);
    const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const startBtn = () => $("#start-button") || $("#taskbar .start-orb") || $("#taskbar button");

    /* ---- 1. glass pop-in (+ bubble burst on close) ---- */
    window.addEventListener("aero:window-open", e => {
        if (!on()) return;
        const id = idOf(e.detail), win = document.getElementById(`${id}-window`); if (!win || !win.animate) return;
        const src = iconFor(id) || dockFor(id), r = win.getBoundingClientRect();
        let ox = "50%", oy = "60%";
        if (src && r.width) { const [sx, sy] = centre(src); ox = Math.max(0, Math.min(100, (sx - r.left) / r.width * 100)) + "%"; oy = Math.max(0, Math.min(100, (sy - r.top) / r.height * 100)) + "%"; }
        win.style.transformOrigin = ox + " " + oy;
        const a = win.animate([{ transform: "scale(.78) translateY(16px)", opacity: 0, filter: "blur(7px)" }, { transform: "scale(1.012)", opacity: 1, filter: "blur(0)", offset: .7 }, { transform: "scale(1)", opacity: 1, filter: "blur(0)" }], { duration: 380, easing: ease });
        a.onfinish = a.oncancel = () => { win.style.transformOrigin = ""; };
        const bar = win.querySelector(".window-titlebar");
        if (bar) { if (getComputedStyle(bar).position === "static") bar.style.position = "relative"; const sw = document.createElement("span"); sw.className = "mo-sweep"; bar.appendChild(sw); setTimeout(() => sw.remove(), 1000); }
    });
    function bubbles(x, y, n, spread, up) {
        for (let i = 0; i < n; i++) {
            const b = document.createElement("span"), s = 5 + Math.random() * 11; b.className = "mo-bub";
            b.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;--dx:${(Math.random() - .5) * spread}px;--dy:${-up * (.5 + Math.random() * .7)}px;--d:${.7 + Math.random() * .5}s`;
            document.body.appendChild(b); setTimeout(() => b.remove(), 1400);
        }
    }
    window.addEventListener("aero:window-close", e => {
        if (!on()) return;
        const id = idOf(e.detail), t = dockFor(id) || document.querySelector(`.task-button[data-app="${id}"]`);
        const [x, y] = t ? centre(t) : [innerWidth / 2, innerHeight - 24];
        setTimeout(() => bubbles(x, y - 6, 8, 70, 70), 260);
    });

    /* ---- 4. icon wave (dock style) + open bounce ---- */
    const box = $("#desktop-icons");
    let raf = 0, px = -1, py = -1;
    function wave() {
        raf = 0; if (!box) return;
        box.querySelectorAll(".desktop-icon").forEach(el => {
            if (el.classList.contains("dragging")) return;
            const [cx, cy] = centre(el), d = Math.hypot(px - cx, py - cy), k = px < 0 ? 0 : Math.max(0, 1 - d / 150);
            el.style.scale = k ? String(1 + .16 * k * k) : ""; el.style.translate = k ? `0 ${(-7 * k * k).toFixed(1)}px` : "";
        });
    }
    if (box) {
        box.addEventListener("pointermove", e => { if (!on() || e.pointerType === "touch" || e.buttons) return; px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(wave); });
        box.addEventListener("pointerleave", () => { px = -1; py = -1; if (!raf) raf = requestAnimationFrame(wave); });
    }
    window.addEventListener("aero:window-open", e => {
        if (!on()) return; const el = iconFor(idOf(e.detail)); if (!el || !el.animate) return;
        el.animate([{ translate: "0 0" }, { translate: "0 -16px", offset: .35 }, { translate: "0 0", offset: .62 }, { translate: "0 -6px", offset: .8 }, { translate: "0 0" }], { duration: 560, easing: "ease-out" });
    });

    /* ---- 5. startup cascade ---- */
    function cascade() {
        if (!on() || !box) return;
        const icons = [...box.querySelectorAll(".desktop-icon")].sort((a, b) => (parseFloat(a.style.left) - parseFloat(b.style.left)) || (parseFloat(a.style.top) - parseFloat(b.style.top)));
        icons.forEach((el, i) => el.animate([{ transform: "translateY(46px) scale(.82)", opacity: 0, filter: "blur(5px)" }, { transform: "translateY(-5px) scale(1.03)", opacity: 1, filter: "blur(0)", offset: .72 }, { transform: "none", opacity: 1, filter: "blur(0)" }], { duration: 560, delay: 160 + i * 55, easing: ease, fill: "backwards" }));
        document.querySelectorAll("#taskbar .pinned-app").forEach((el, i) => el.animate([{ transform: "translateY(26px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 380 + i * 50, easing: ease, fill: "backwards" }));
    }
    const desk = $("#desktop");
    if (desk) {
        let fired = !desk.inert;
        new MutationObserver(() => { if (!desk.inert) { if (!fired) { fired = true; cascade(); } } else fired = false; }).observe(desk, { attributes: true, attributeFilter: ["inert"] });
    }

    /* ---- 6. water-drop ripples on the bare desktop ---- */
    document.addEventListener("pointerdown", e => {
        if (!on() || e.button) return;
        const t = e.target; if (!t.closest || !t.closest("#desktop") || t.closest(".app-window,.desktop-icon,#taskbar,#start-menu,[class*='gadget'],.desktop-note,button,a,input,textarea,select,[id^='aero-'],[class*='flyout'],[class*='menu']")) return;
        [0, 130, 270].forEach((d, i) => { const r = document.createElement("span"); r.className = "mo-ring"; r.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;animation-delay:${d}ms;--s:${[8, 12, 16][i]}`; document.body.appendChild(r); setTimeout(() => r.remove(), 1400); });
        for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, l = 26 + Math.random() * 34, p = document.createElement("span"); p.className = "mo-drop"; p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${Math.cos(a) * l}px;--dy:${Math.sin(a) * l - 14}px`; document.body.appendChild(p); setTimeout(() => p.remove(), 900); }
    }, true);

    /* ---- 9. shutdown: the desktop is pulled into the start orb ---- */
    function shutdown() {
        if (!on()) return Promise.resolve();
        return new Promise(resolve => {
            const sb = startBtn(), [x, y] = sb ? centre(sb) : [40, innerHeight - 24], max = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
            const veil = document.createElement("div"); veil.id = "mo-shut"; document.body.appendChild(veil);
            const orb = document.createElement("div"); orb.id = "mo-orb"; orb.style.left = x + "px"; orb.style.top = y + "px"; document.body.appendChild(orb);
            const t0 = performance.now(), D = 760, e3 = t => t * t * t;
            const step = now => {
                const t = Math.min(1, (now - t0) / D), r = max * (1 - e3(t)) ;
                veil.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.max(0, r - 90)}px, rgba(2,10,16,.96) ${Math.max(1, r)}px)`;
                orb.style.opacity = String(Math.min(1, t * 2.2)); orb.style.transform = `scale(${1 + t * .9})`;
                if (t < 1) requestAnimationFrame(step); else { orb.animate([{ transform: "scale(1.9)", opacity: 1 }, { transform: "scale(.1)", opacity: 0 }], { duration: 260, easing: "ease-in" }); setTimeout(() => { resolve(); setTimeout(() => { veil.remove(); orb.remove(); }, 500); }, 200); }
            };
            requestAnimationFrame(step);
        });
    }

    window.aeroMotion = { on, shutdown, cascade, bubbles };

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        const m = l.match(/^(?:motion|animations?)\s+(on|off)$/);
        if (m) { const s = read(); s.motionStyle = m[1] === "on" ? "full" : "off"; try { localStorage.setItem(SK, JSON.stringify(s)); } catch {} return true; }
        return prev ? prev(l) : false;
    };
})();
