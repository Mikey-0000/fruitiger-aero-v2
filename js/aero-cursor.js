/* AERO OS v4.4: the green orb cursor. A glossy round green dot that follows the mouse exactly, plus a soft glass ring that glides after it
   (smooth, eased), swells over clickable things, squeezes on press and sends out a ripple on click. Runs in the desktop and in every app page.
   Text fields keep the normal I-beam. Off on touch screens. Run words: cursor orb | cursor orb off (the older packs: cursor glass | aqua | retro turn it off). Cheap: transforms only, the frame loop sleeps when the ring has caught up. */
(() => {
    "use strict";
    if (window.__aeroCursor) return; window.__aeroCursor = true;
    const KEY = "aeroCursorV1", root = document.documentElement;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const SK = "aeroSystemSettingsV1", OLD_PACKS = ["glass", "aqua", "retro"]; // choosing one of the older cursor packs turns the orb off
    const pack = () => { try { return (JSON.parse(localStorage.getItem(SK)) || {}).cursorPack || "default"; } catch { return "default"; } };
    const wanted = () => { try { return localStorage.getItem(KEY) !== "off" && !OLD_PACKS.includes(pack()); } catch { return true; } };
    if (!fine.matches) return;

    const css = document.createElement("style");
    css.textContent = `
html.aero-gorb, html.aero-gorb * { cursor: none !important; }
html.aero-gorb input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=color]):not([type=file]), html.aero-gorb textarea, html.aero-gorb [contenteditable=""], html.aero-gorb [contenteditable="true"] { cursor: text !important; }
#aero-orb { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none; contain: layout style; opacity: 0; transition: opacity .18s; }
#aero-orb.on { opacity: 1; } #aero-orb.txt { opacity: 0; }
#aero-orb .d, #aero-orb .r { position: absolute; border-radius: 50%; will-change: transform; }
#aero-orb .d { width: 14px; height: 14px; margin: -7px 0 0 -7px; background: radial-gradient(circle at 34% 28%, #f4ffe0 0%, #9cf06a 34%, #38c23c 66%, #167a28 100%); box-shadow: 0 0 0 1px rgba(255,255,255,.75), 0 0 10px 2px rgba(80,230,90,.65), 0 2px 5px rgba(0,50,10,.45); transition: scale .14s cubic-bezier(.3,1.6,.5,1); }
#aero-orb .r { width: 34px; height: 34px; margin: -17px 0 0 -17px; border: 1.5px solid rgba(150,255,150,.85); background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.45), rgba(120,240,120,.14) 60%, rgba(60,200,80,.08)); box-shadow: inset 0 0 8px rgba(255,255,255,.45), 0 0 14px rgba(70,230,90,.35); transition: scale .22s cubic-bezier(.3,1.4,.5,1), background-color .2s, border-color .2s; }
#aero-orb.hot .r { scale: 1.45; border-color: rgba(200,255,150,.95); background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), rgba(110,240,100,.28) 65%, rgba(60,200,80,.16)); }
#aero-orb.hot .d { scale: .8; }
#aero-orb.dn .d { scale: .6; } #aero-orb.dn .r { scale: .72; } #aero-orb.hot.dn .r { scale: 1.05; }
.aero-orb-rip { position: fixed; z-index: 2147483646; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; pointer-events: none; border: 2px solid rgba(140,255,130,.9); box-shadow: 0 0 12px rgba(80,230,90,.6); animation: aeroOrbRip .55s ease-out forwards; }
@keyframes aeroOrbRip { to { transform: scale(4.2); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .aero-orb-rip { display: none; } }`;
    document.head.appendChild(css);

    const el = document.createElement("div"); el.id = "aero-orb"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<i class="r"></i><i class="d"></i>';
    const ring = el.firstChild, dot = el.lastChild;
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0, shown = false;
    const HOT = 'a[href],button,summary,select,label,input[type=checkbox],input[type=radio],input[type=range],input[type=button],input[type=submit],[role=button],[role=tab],[role=menuitem],[role=link],.desktop-icon,.pinned-app,.taskbar-app,.start-item,[onclick],[draggable=true]';
    const TXT = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=color]):not([type=file]),textarea,[contenteditable=""],[contenteditable="true"]';
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    function frame() {
        const k = reduced.matches ? 0.5 : 0.2;
        rx += (x - rx) * k; ry += (y - ry) * k;
        ring.style.transform = `translate3d(${rx.toFixed(2)}px,${ry.toFixed(2)}px,0)`;
        raf = (Math.abs(x - rx) > .15 || Math.abs(y - ry) > .15) ? requestAnimationFrame(frame) : 0;
    }
    function move(e) {
        x = e.clientX; y = e.clientY;
        dot.style.transform = `translate3d(${x}px,${y}px,0)`;
        if (!shown) { shown = true; rx = x; ry = y; el.classList.add("on"); }
        if (!raf) raf = requestAnimationFrame(frame);
        const t = e.target;
        if (t && t.closest) { el.classList.toggle("hot", !!t.closest(HOT)); el.classList.toggle("txt", !!t.closest(TXT)); }
    }
    function enable() {
        if (!document.body) return;
        root.classList.add("aero-gorb"); if (!el.isConnected) document.body.appendChild(el);
    }
    function disable() { root.classList.remove("aero-gorb"); el.remove(); shown = false; el.classList.remove("on"); }
    function sync() { if (wanted()) enable(); else disable(); }

    addEventListener("mousemove", move, { passive: true, capture: true });
    addEventListener("mousedown", e => {
        el.classList.add("dn");
        if (reduced.matches) return;
        const r = document.createElement("i"); r.className = "aero-orb-rip"; r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px"; document.body.appendChild(r); setTimeout(() => r.remove(), 600);
    }, { passive: true, capture: true });
    addEventListener("mouseup", () => el.classList.remove("dn"), { passive: true, capture: true });
    root.addEventListener("mouseleave", () => { shown = false; el.classList.remove("on"); });
    root.addEventListener("mouseenter", () => { /* the next mousemove shows it again */ });
    addEventListener("blur", () => { el.classList.remove("on", "dn"); shown = false; });
    addEventListener("storage", e => { if (e.key === KEY || e.key === SK) sync(); });

    function setPackDefault() { try { const o = JSON.parse(localStorage.getItem(SK)) || {}; if (o.cursorPack && o.cursorPack !== "default") { o.cursorPack = "default"; localStorage.setItem(SK, JSON.stringify(o)); try { window.aeroCursor?.set?.("default"); } catch { /* ignore */ } } } catch { /* ignore */ } }
    window.aeroOrb = { on: () => root.classList.contains("aero-gorb"), set(v) { try { localStorage.setItem(KEY, v ? "on" : "off"); } catch { /* ignore */ } if (v) setPackDefault(); sync(); try { dispatchEvent(new StorageEvent("storage", { key: KEY })); } catch { /* ignore */ } } };
    if (document.body) sync(); else addEventListener("DOMContentLoaded", sync);

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^cursor (?:orb|green)(?: (on|off))?$/) || l.match(/^(?:orb|green orb)(?: (on|off))?$/))) { window.aeroOrb.set(m[1] !== "off"); return true; }
        return prev ? prev(l) : false;
    };
})();
