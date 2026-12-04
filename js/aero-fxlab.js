/* AERO OS v3.7 Effects Lab: one place to see frame rate, choose Low/Medium/High, switch layers on and off,
   and measure on THIS computer which layers actually cost frames. Run box: effects | fps | diagnose. F8 toggles the panel. */
(() => {
    "use strict";
    const SK = "aeroSystemSettingsV1", root = document.documentElement;
    const read = () => { try { return JSON.parse(localStorage.getItem(SK)) || {}; } catch { return {}; } };
    const save = o => { const s = Object.assign(read(), o); try { localStorage.setItem(SK, JSON.stringify(s)); } catch {} };
    const G = {
        ambient: ["Ambient canvases", "rain, caustics, clouds, live wallpaper", "#glass-rain,#season-fx,#ripple-fx,#caustics,#live-wall,#rain-glass,#live-clouds,#wall3d-canvas"],
        bokeh: ["Bokeh, bloom, sparkle", "soft light blobs over everything", "#g-bokeh,#g-bloom,.g-spec,.g-ripple"],
        sky: ["Sky and light", "sun, stars, aurora, light leaks, rays", "#sky-bodies,#daynight,#light-leaks,.sky-stars-b,.aurora,#lm-rays"],
        nature: ["Nature", "fish tank, pet, bubbles, snow", "#fish-tank,#aqua-pet,#snow-layer,.aero-bubble-layer"],
        trail: ["Taskbar fog and cursor trail", "", "#tb-fog,#cursor-trail"],
        gadgets: ["Gadget sidebar", "", "#gadget-sidebar"],
        blur: ["Glass blur", "windows, taskbar, icons (the heaviest)", ""],
        lumen: ["Lumen polish", "reflections, rim glow, genie, magnify", ""]
    };
    const LEVEL = { high: [], medium: ["ambient", "bokeh", "trail", "nature", "gadgets"], low: Object.keys(G) };
    const style = document.createElement("style"); style.id = "fxlab-style"; document.head.appendChild(style);
    style.textContent = Object.entries(G).filter(([, v]) => v[2]).map(([k, v]) => `html[data-fxoff~="${k}"] :is(${v[2]}) { display: none !important; }`).join("\n") +
        '\nhtml[data-fxoff~="blur"] * { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }\nhtml[data-fxoff~="blur"] .app-window, html[data-fxoff~="blur"] .window { background-color: var(--aero-glass-colour, #8fc3e2) !important; }';
    const offList = () => { const s = read(); return s.fxLevel === "custom" ? (s.fxOff || []) : (LEVEL[s.fxLevel || "high"] || []); };
    function apply() {
        const off = offList(); root.dataset.fxoff = off.join(" ");
        save({ lumen: !off.includes("lumen") }); window.dispatchEvent(new StorageEvent("storage", { key: SK }));
    }

    /* ---- frame sampling ---- */
    function sample(ms) {
        return new Promise(res => {
            const dts = []; let last = 0, t0 = 0;
            const f = t => { if (!t0) t0 = t; if (last) dts.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(f) : done(); };
            const done = () => {
                if (dts.length < 5) return res({ fps: 0, dt: 0, slow: 0 });
                const s = dts.slice().sort((a, b) => a - b), med = s[s.length >> 1], avg = dts.reduce((a, b) => a + b, 0) / dts.length;
                res({ fps: 1000 / avg, dt: avg, med, p95: s[Math.floor(s.length * .95)], slow: dts.filter(d => d > med * 1.6 && d > 20).length / dts.length * 100 });
            };
            requestAnimationFrame(f);
        });
    }

    /* ---- panel ---- */
    let P, hud, hudRaf = 0;
    const $ = s => P.querySelector(s);
    function build() {
        P = document.createElement("section"); P.id = "fxlab"; P.hidden = true; P.setAttribute("role", "dialog"); P.setAttribute("aria-label", "Effects Lab");
        P.innerHTML = `<header><b>Effects Lab</b><span class="fx-fps" id="fx-fps">-- fps</span><button type="button" class="fx-x" aria-label="Close">×</button></header>
        <div class="fx-lv" role="group" aria-label="Quality"><button data-l="low">Low</button><button data-l="medium">Medium</button><button data-l="high">High</button></div>
        <div class="fx-list"></div>
        <div class="fx-act"><button type="button" id="fx-diag">Find what's slow</button><button type="button" id="fx-hud">Show fps on desktop</button></div>
        <div class="fx-res" id="fx-res" hidden></div>`;
        document.body.appendChild(P);
        const list = $(".fx-list");
        list.innerHTML = Object.entries(G).map(([k, v]) => `<label class="fx-row"><input type="checkbox" data-k="${k}"><span><b>${v[0]}</b><small>${v[1]}</small></span></label>`).join("");
        P.addEventListener("click", e => {
            if (e.target.closest(".fx-x")) return toggle(false);
            const l = e.target.closest("[data-l]"); if (l) { save({ fxLevel: l.dataset.l, fxOff: undefined }); apply(); sync(); }
        });
        list.addEventListener("change", e => {
            const k = e.target.dataset.k; if (!k) return; const off = new Set(offList()); e.target.checked ? off.delete(k) : off.add(k);
            save({ fxLevel: "custom", fxOff: [...off] }); apply(); sync();
        });
        $("#fx-hud").onclick = () => setHud(!hud);
        $("#fx-diag").onclick = diagnose;
    }
    function sync() {
        if (!P) return; const s = read(), off = offList();
        P.querySelectorAll("[data-l]").forEach(b => b.classList.toggle("on", (s.fxLevel || "high") === b.dataset.l));
        P.querySelectorAll("[data-k]").forEach(i => { i.checked = !off.includes(i.dataset.k); });
    }
    function toggle(v) { if (!P) build(); P.hidden = v === undefined ? !P.hidden : !v; if (!P.hidden) { sync(); meter(); } }
    function meter() {
        if (hudRaf) return; let n = 0, t0 = performance.now();
        const f = t => {
            n++; if (t - t0 >= 500) { const v = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t;
                const el = P?.querySelector("#fx-fps"); if (el) { el.textContent = v + " fps"; el.dataset.q = v >= 55 ? "ok" : v >= 30 ? "mid" : "bad"; } if (hud) hud.textContent = v + " fps"; }
            hudRaf = (hud || (P && !P.hidden)) ? requestAnimationFrame(f) : 0;
        };
        hudRaf = requestAnimationFrame(f);
    }
    function setHud(on) {
        if (on && !hud) { hud = document.createElement("div"); hud.id = "fx-hud-el"; hud.textContent = "-- fps"; document.body.appendChild(hud); meter(); }
        if (!on && hud) { hud.remove(); hud = null; }
        const b = P?.querySelector("#fx-hud"); if (b) b.textContent = hud ? "Hide fps on desktop" : "Show fps on desktop";
    }

    /* ---- diagnose: measure each layer on this machine ---- */
    let busy = false;
    async function diagnose() {
        if (busy) return; busy = true; if (!P) build(); P.hidden = false; sync();
        const res = $("#fx-res"), btn = $("#fx-diag"), saved = read(); res.hidden = false; btn.disabled = true;
        const keep = { fxLevel: saved.fxLevel, fxOff: saved.fxOff };
        const set = off => { root.dataset.fxoff = off.join(" "); root.dataset.lumen = off.includes("lumen") ? "off" : "on"; };
        const keys = Object.keys(G), baseOff = offList(), on = keys.filter(k => !baseOff.includes(k)); const rows = [];
        res.innerHTML = "<p>Measuring. Please leave the mouse still for about " + Math.round((on.length + 1) * 1.6) + " seconds...</p>";
        set(baseOff); await sample(500); const base = await sample(1400);
        for (const k of on) {
            res.innerHTML = `<p>Testing without <b>${G[k][0]}</b>...</p>`; set(baseOff.concat(k)); await sample(300);
            const r = await sample(1200); rows.push({ k, gain: base.dt - r.dt, slowGain: base.slow - r.slow, fps: r.fps });
        }
        set(baseOff); busy = false; btn.disabled = false;
        rows.sort((a, b) => (b.gain + b.slowGain * .05) - (a.gain + a.slowGain * .05));
        const max = Math.max(.5, ...rows.map(r => r.gain));
        const capped = base.fps > 0 && base.slow < 3 && base.fps > 50;
        res.innerHTML = `<p>Now: <b>${base.fps.toFixed(0)} fps</b>, ${base.slow.toFixed(0)}% stutter frames.${capped ? " That already looks smooth, so differences below may be small." : ""}</p>` +
            rows.map(r => `<div class="fx-bar"><span>${G[r.k][0]}</span><i style="width:${Math.max(2, Math.min(100, r.gain / max * 100))}%"></i><em>${r.gain > .15 ? "+" : ""}${r.gain.toFixed(1)} ms</em></div>`).join("") +
            '<button type="button" id="fx-fix">Turn off the top 3</button>';
        $("#fx-fix").onclick = () => { const off = new Set(baseOff); rows.slice(0, 3).forEach(r => off.add(r.k)); save({ fxLevel: "custom", fxOff: [...off] }); apply(); sync(); res.insertAdjacentHTML("beforeend", "<p>Done. They stay off until you change them here.</p>"); };
        window.aeroFx._last = { base, rows };
    }

    window.aeroFx = { open: () => toggle(true), toggle, level: l => { save({ fxLevel: l, fxOff: undefined }); apply(); sync(); }, off: () => offList(), groups: () => Object.keys(G), hud: setHud, diagnose, sample };
    document.addEventListener("keydown", e => { if (e.key === "F8") { e.preventDefault(); toggle(); } });
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = raw => {
        const l = String(raw).toLowerCase().replace(/[\u2019']/g, "").replace(/[:?!.]/g, "").replace(/\s+/g, " ").trim(); let m;
        if (/^(effects|fx|effects lab|performance|performance lab)$/.test(l)) { toggle(true); return true; }
        if ((m = l.match(/^effects\s+(low|medium|high)$/))) { window.aeroFx.level(m[1]); return true; }
        if ((m = l.match(/^(light|dark) apps$/))) { save({ lightApps: m[1] === "light" }); window.dispatchEvent(new StorageEvent("storage", { key: SK })); return true; }
        if (/^(fps|fps on|show fps|show frame rate|frame rate)$/.test(l)) { setHud(true); return true; }
        if (/^(fps off|hide fps|hide frame rate)$/.test(l)) { setHud(false); return true; }
        if (/^(diagnose|find lag|find whats slow|whats slow|why is it slow|why is it laggy|lag|laggy|slow|speed test|find slow)$/.test(l)) { diagnose(); return true; }
        return prev ? prev(raw) : false;
    };
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql) => [["Effects Lab", "effects"], ["Find what's slow", "diagnose"], ["Effects: Low", "effects low"], ["Effects: Medium", "effects medium"], ["Effects: High", "effects high"], ["Show frame rate", "fps"]]
        .filter(r => ql.length > 1 && (r[0] + " " + r[1] + " lag fps performance").toLowerCase().includes(ql)).map(r => ({ k: "Performance", t: r[0], s: "Run: " + r[1], go: () => window.aeroRunExtra3(r[1]) })));
    const start = () => { if (read().fxLevel && read().fxLevel !== "high") apply(); else root.dataset.fxoff = ""; };
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
