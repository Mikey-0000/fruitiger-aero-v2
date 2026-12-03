/* AERO OS gamepad support: D-pad / left stick become arrow keys, A = Enter, X = Space,
   B = Escape, Y = Flip 3D, bumpers cycle windows, Start = Start menu, Back = Command palette. */
(() => {
    "use strict";
    const DEAD = 0.5, REPEAT_FIRST = 380, REPEAT = 120;
    const held = {}; // key -> { t (next repeat time) }
    let connected = false, raf = 0;
    const enabled = () => { try { return (JSON.parse(localStorage.getItem("aeroSystemSettingsV1")) || {}).gamepad !== false; } catch { return true; } };

    function target() {
        const w = document.querySelector(".app-window.is-active:not(.tab-hidden)");
        const f = w && w.querySelector("iframe");
        try { if (f && f.contentDocument) return { doc: f.contentDocument, win: f.contentWindow, frame: f }; } catch { /* cross-origin */ }
        return { doc: document, win: window, frame: null };
    }
    function fire(type, key) {
        const { doc, win } = target();
        const el = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : doc.body;
        const code = key === " " ? "Space" : key;
        const ev = new win.KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        if (type === "keydown" && key === "Enter" && el !== doc.body && !ev.defaultPrevented && /^(BUTTON|A|SUMMARY)$/.test(el.tagName)) el.click();
    }
    function down(key, now) { if (held[key]) return; held[key] = { t: now + REPEAT_FIRST }; fire("keydown", key); }
    function up(key) { if (!held[key]) return; delete held[key]; fire("keyup", key); }
    function keep(key, now) { const h = held[key]; if (h && now >= h.t && /^Arrow/.test(key)) { h.t = now + REPEAT; fire("keydown", key); } }

    const once = {};
    function edge(id, on, fn) { if (on && !once[id]) { once[id] = 1; fn(); } else if (!on) once[id] = 0; }
    function cycle(dir) {
        const wins = [...document.querySelectorAll(".app-window")].filter(w => w.style.display === "flex" && !w.classList.contains("tab-hidden"));
        if (!wins.length) return;
        const i = wins.findIndex(w => w.classList.contains("is-active")), n = wins[(i + dir + wins.length) % wins.length];
        try { window.bringToFront?.(n.id.replace(/-window$/, "")); } catch { /* ignore */ }
    }

    function poll(now) {
        raf = requestAnimationFrame(poll);
        const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
        const p = [...pads].find(x => x && x.connected);
        if (!p) { Object.keys(held).forEach(up); return; }
        if (!enabled()) return;
        const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .6));
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        const dirs = { ArrowLeft: b(14) || ax < -DEAD, ArrowRight: b(15) || ax > DEAD, ArrowUp: b(12) || ay < -DEAD, ArrowDown: b(13) || ay > DEAD };
        for (const k in dirs) { if (dirs[k]) { down(k, now); keep(k, now); } else up(k); }
        const A = b(0), B = b(1), X = b(2);
        A ? down("Enter", now) : up("Enter"); X ? down(" ", now) : up(" "); B ? down("Escape", now) : up("Escape");
        edge("Y", b(3), () => document.getElementById("flip3d-button")?.click());
        edge("LB", b(4), () => cycle(-1)); edge("RB", b(5), () => cycle(1));
        edge("start", b(9), () => document.getElementById("start-button")?.click());
        edge("back", b(8), () => window.aeroPalette?.open?.());
    }
    function start() { if (!raf) raf = requestAnimationFrame(poll); }
    window.addEventListener("gamepadconnected", e => { connected = true; start(); window.aeroNotify?.("Controller connected", (e.gamepad?.id || "Gamepad").slice(0, 48) + ". D-pad moves, A selects, B goes back, Y shows Flip 3D."); });
    window.addEventListener("gamepaddisconnected", () => { connected = false; Object.keys(held).forEach(up); });
    start();
    window.aeroGamepad = { connected: () => connected, held: () => Object.keys(held) };
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => { if (l === "gamepad" || l === "controller") { window.aeroNotify?.("Gamepad", connected ? "A controller is connected. D-pad/stick = arrows, A = Enter, X = Space, B = Esc, Y = Flip 3D, LB/RB = switch window, Start = Start menu, Back = palette." : "Plug in a controller and press any button."); return true; } return prev ? prev(l) : false; };
})();
