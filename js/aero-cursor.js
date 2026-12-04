/* AERO OS v4.4: the green orb cursor. A single glossy round green orb that sits exactly on the pointer, swells over clickable things and squeezes a little on press. Runs in the desktop and in every app page.
   Text fields keep the normal I-beam. Off on touch screens. Run words: cursor orb | cursor orb off (the older packs: cursor glass | aqua | retro turn it off). Cheap: one transform per mouse move. */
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
#aero-orb .d { position: absolute; border-radius: 50%; will-change: transform; }
#aero-orb .d { width: 16px; height: 16px; margin: -8px 0 0 -8px; background: radial-gradient(circle at 34% 28%, #f4ffe0 0%, #9cf06a 34%, #38c23c 66%, #167a28 100%); box-shadow: 0 0 0 1px rgba(255,255,255,.75), 0 0 10px 2px rgba(80,230,90,.65), 0 2px 5px rgba(0,50,10,.45); transition: scale .14s cubic-bezier(.3,1.6,.5,1); }
#aero-orb.hot .d { scale: 1.3; }
#aero-orb.dn .d { scale: .8; } #aero-orb.hot.dn .d { scale: 1.05; }
`;
    document.head.appendChild(css);

    const TOP = window === window.top;
    const el = document.createElement("div"); el.id = "aero-orb"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<i class="d"></i>';
    const dot = el.firstChild;
    let shown = false;
    const HOT = 'a[href],button,summary,select,label,input[type=checkbox],input[type=radio],input[type=range],input[type=button],input[type=submit],[role=button],[role=tab],[role=menuitem],[role=link],.desktop-icon,.pinned-app,.taskbar-app,.start-item,[onclick],[draggable=true]';
    const TXT = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=color]):not([type=file]),textarea,[contenteditable=""],[contenteditable="true"]';
    
    /* Only the top page draws the orb. Pages inside frames (apps, the pod screen) report where the pointer is, in their own
       coordinates; each parent adds the frame's position (and scale) and passes it up, so there is always exactly one orb. */
    let lt = 0;
    function place(px, py, hot, txt) {
        clearTimeout(lt);
        dot.style.transform = `translate3d(${px}px,${py}px,0)`;
        if (!shown) { shown = true; el.classList.add("on"); }
        el.classList.toggle("hot", !!hot); el.classList.toggle("txt", !!txt);
    }
    function press() { el.classList.add("dn"); }
    const release = () => el.classList.remove("dn");
    const leave = () => { shown = false; el.classList.remove("on", "dn"); };

    const up = o => { try { window.parent.postMessage({ aero: "orb", ...o }, location.origin); } catch { /* ignore */ } };
    let pend = null, sched = 0;
    function send(o) { // coalesce moves to one message per frame
        if (o.t === "m") { pend = o; if (!sched) sched = requestAnimationFrame(() => { sched = 0; if (pend) up(pend); pend = null; }); } else { if (pend) { up(pend); pend = null; } up(o); }
    }
    const hit = t => { const c = t && t.closest; return c ? [!!t.closest(HOT), !!t.closest(TXT)] : [false, false]; };

    addEventListener("mousemove", e => { const [h, t] = hit(e.target); if (TOP) place(e.clientX, e.clientY, h, t); else send({ t: "m", x: e.clientX, y: e.clientY, h, tx: t }); }, { passive: true, capture: true });
    addEventListener("mousedown", e => { if (TOP) press(); else send({ t: "d", x: e.clientX, y: e.clientY }); }, { passive: true, capture: true });
    addEventListener("mouseup", () => { if (TOP) release(); else send({ t: "u" }); }, { passive: true, capture: true });
    root.addEventListener("mouseleave", () => { if (TOP) leave(); else send({ t: "l" }); });
    addEventListener("blur", () => { if (TOP) leave(); });

    if (!TOP) { /* relay from nested frames (the pod screen holds a document that holds app frames) */ }
    addEventListener("message", e => {
        if (e.origin !== location.origin || !e.data || e.data.aero !== "orb" || !wanted()) return;
        const f = [...document.querySelectorAll("iframe")].find(i => { try { return i.contentWindow === e.source; } catch { return false; } });
        if (!f) return;
        const r = f.getBoundingClientRect(), k = f.offsetWidth ? r.width / f.offsetWidth : 1, d = e.data;
        const px = r.left + (d.x || 0) * k + f.clientLeft * k, py = r.top + (d.y || 0) * k + f.clientTop * k;
        if (!TOP) { up({ ...d, x: px - 0, y: py - 0 }); return; }
        if (d.t === "m") place(px, py, d.h, d.tx); else if (d.t === "d") press(); else if (d.t === "u") release(); else if (d.t === "l") { clearTimeout(lt); lt = setTimeout(leave, 90); } // the page below sends its own move right away if the pointer stays in the window
    });

    function enable() { if (!document.body) return; root.classList.add("aero-gorb"); if (TOP && !el.isConnected) document.body.appendChild(el); }
    function disable() { root.classList.remove("aero-gorb"); el.remove(); shown = false; el.classList.remove("on"); }
    function sync() { if (wanted()) enable(); else disable(); }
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
