/* AERO OS v4.0: AERO pod bridge. Run words: pod / ipod on|off (also "aero pod"). Turning it on opens pod.html (the glossy player
   with the OS in its 300x400 screen); turning it off goes back to index.html. Inside the screen this file receives the click wheel. */
(() => {
    "use strict";
    const root = document.documentElement, SK = "aeroSystemSettingsV1";
    const inPod = window !== window.top && /[?&]inpod=1\b/.test(location.search);
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const store = v => { const s = read(); s.podMode = v ? "on" : "off"; try { localStorage.setItem(SK, JSON.stringify(s)); } catch { /* ignore */ } };
    if (inPod) root.dataset.inpod = "1";

    function set(v) {
        store(v);
        if (v && !inPod) location.href = "pod.html";
        else if (!v && inPod) { try { window.top.location.href = "index.html"; } catch { /* ignore */ } }
    }
    const on = () => inPod;

    /* ---------- click wheel (messages from pod.html) ---------- */
    const frames = () => [...document.querySelectorAll('#desktop iframe[id$="-browser"]')];
    const media = key => frames().forEach(f => { try { f.contentWindow.postMessage({ aero: "pod-key", key }, location.origin); } catch { /* ignore */ } });
    function scroll(d) {
        const L = document.getElementById("phone-launcher");
        if (L && !L.hidden) { const b = L.querySelector(".pl-body"); if (b) b.scrollTop += d; return; }
        const w = document.querySelector(".app-window.is-active") || [...document.querySelectorAll(".app-window")].find(x => getComputedStyle(x).display !== "none");
        const f = w?.querySelector("iframe");
        if (f) { try { f.contentWindow.scrollBy({ top: d }); } catch { /* ignore */ } } else document.getElementById("desktop-icons")?.scrollBy?.({ top: d });
    }
    function back() {
        const L = document.getElementById("phone-launcher");
        if (L && !L.hidden) { window.aeroPhone?.closeLauncher?.(); return; }
        const w = [...document.querySelectorAll(".app-window")].find(x => getComputedStyle(x).display !== "none");
        const min = w?.querySelector('[id$="-minimise"]');
        if (min) min.click(); else window.aeroPhone?.launcher?.();
    }
    function home() { const L = document.getElementById("phone-launcher"); if (L && !L.hidden) window.aeroPhone?.closeLauncher?.(); else window.aeroPhone?.launcher?.(); }
    addEventListener("message", e => {
        if (!inPod || e.origin !== location.origin || e.data?.aero !== "pod-nav") return;
        const { op, d } = e.data;
        if (op === "scroll") scroll(+d || 0); else if (op === "back") back(); else if (op === "home") home(); else if (op === "play" || op === "next" || op === "prev") media(op);
    });

    window.aeroPod = { on, set, toggle: () => set(!on()) };
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:i?pod|aero pod)(?: mode)?(?:\s+(on|off))?$/))) { set(m[1] ? m[1] === "on" : !on()); return true; }
        return prev ? prev(l) : false;
    };
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql) => /^(i?pod|aero pod)/.test(ql) ? [{ k: "Mode", t: inPod ? "Leave the AERO pod" : "Open in the AERO pod", s: "Fit the whole OS inside a glossy music player", go: () => set(!inPod) }] : []);
})();
