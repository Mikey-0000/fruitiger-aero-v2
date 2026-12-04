/* AERO OS v3.3 phone mode: launcher, gestures, keyboard handling, install tip, touch tuning.
   Active when the screen is phone-sized (or a coarse-pointer device that is narrow). Styles: css/mobile.css */
(() => {
    "use strict";
    const root = document.documentElement;
    const SK = "aeroSystemSettingsV1";
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const A = () => window.aeroApps;
    const mq = matchMedia("(max-width: 700px), (max-height: 480px) and (pointer: coarse)");
    const isPhone = () => settingsForce() ?? mq.matches;
    function settingsForce() { const v = read(SK, {}).phoneMode; return v === "on" ? true : v === "off" ? false : null; }

    /* viewport + iOS/Android web-app tags (once) */
    function head() {
        const vp = document.querySelector('meta[name="viewport"]');
        if (vp) vp.content = "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content";
        [["mobile-web-app-capable", "yes"], ["apple-mobile-web-app-capable", "yes"], ["apple-mobile-web-app-status-bar-style", "black-translucent"], ["apple-mobile-web-app-title", "AERO OS"], ["format-detection", "telephone=no"]].forEach(([n, c]) => {
            if (!document.querySelector(`meta[name="${n}"]`)) { const m = document.createElement("meta"); m.name = n; m.content = c; document.head.appendChild(m); }
        });
        if (!document.querySelector('link[rel="apple-touch-icon"]')) { const l = document.createElement("link"); l.rel = "apple-touch-icon"; l.href = "assets/icons/pwa-192.png"; document.head.appendChild(l); }
    }

    /* ---------- launcher ---------- */
    const L = document.createElement("div");
    L.id = "phone-launcher"; L.hidden = true; L.setAttribute("role", "dialog"); L.setAttribute("aria-label", "All apps");
    L.innerHTML = `<div class="pl-top"><input id="pl-q" type="search" placeholder="Search apps, files, or type a web address" autocomplete="off" enterkeyhint="go"><button type="button" id="pl-x" aria-label="Close">×</button></div><div class="pl-body"><div class="pl-sec" id="pl-recent-h">Recent</div><div class="pl-grid" id="pl-recent"></div><div class="pl-sec" id="pl-all-h">All apps</div><div class="pl-grid" id="pl-all"></div><div class="pl-sec" id="pl-res-h" hidden>Results</div><div class="pl-res" id="pl-res"></div></div>`;
    document.body.appendChild(L);
    const $ = id => document.getElementById(id);
    const tile = a => `<button type="button" class="pl-app" data-id="${esc(a.id)}"><span class="pl-ic">${a.iconSrc ? `<img src="${esc(a.iconSrc)}" alt="">` : esc(a.icon || "▣")}</span><span class="pl-t">${esc(a.title)}</span></button>`;
    function usage() { return read("aeroUsageV1", {}); }
    function drawLauncher(q = "") {
        const list = (A()?.list?.() || []).slice().sort((a, b) => a.title.localeCompare(b.title));
        const u = usage(); const score = id => { const v = u[id]; return typeof v === "number" ? v : (v && (v.n || v.count)) || 0; };
        const recent = list.slice().sort((a, b) => score(b.id) - score(a.id)).slice(0, 8);
        const ql = q.trim().toLowerCase();
        const shown = ql ? list.filter(a => a.title.toLowerCase().includes(ql) || (a.aliases || []).some(x => x.includes(ql))) : list;
        $("pl-recent").innerHTML = recent.map(tile).join(""); $("pl-recent").hidden = $("pl-recent-h").hidden = !!ql;
        $("pl-all").innerHTML = shown.map(tile).join("");
        $("pl-all-h").textContent = ql ? "Apps" : "All apps";
        const rows = ql && window.aeroPalette?.search ? window.aeroPalette.search(q).filter(r => r.k !== "App" && r.k !== "Ask").slice(0, 8) : [];
        $("pl-res-h").hidden = !rows.length;
        $("pl-res").innerHTML = rows.map((r, i) => `<button type="button" class="pl-row" data-i="${i}"><span class="pl-k">${esc(r.k)}</span><b>${esc(r.t)}</b></button>`).join("");
        $("pl-res")._rows = rows;
    }
    function openLauncher() { if (!isPhone()) return false; hideStart(); drawLauncher(""); $("pl-q").value = ""; L.hidden = false; root.classList.add("pl-open"); return true; }
    function closeLauncher() { L.hidden = true; root.classList.remove("pl-open"); $("pl-q").blur(); }
    const hideStart = () => { const s = document.getElementById("start-menu"); if (s && !s.hidden && s.classList) { s.classList.remove("open", "visible", "is-open"); } };
    $("pl-q").addEventListener("input", () => drawLauncher($("pl-q").value));
    $("pl-q").addEventListener("keydown", e => { if (e.key === "Enter") { const q = $("pl-q").value.trim(); if (window.aeroOpen?.any(q)) closeLauncher(); else if (q) { window.aeroOpen?.url("aero://search?q=" + encodeURIComponent(q)); closeLauncher(); } } });
    $("pl-x").onclick = closeLauncher;
    L.addEventListener("click", e => {
        const t = e.target.closest(".pl-app"); if (t) { closeLauncher(); window.openApplication?.(t.dataset.id); return; }
        const r = e.target.closest(".pl-row"); if (r) { const row = $("pl-res")._rows[+r.dataset.i]; closeLauncher(); setTimeout(() => row?.go?.(), 40); }
    });
    // the Start orb opens the launcher on phones (capture so the desktop Start menu doesn't also open)
    document.addEventListener("click", e => {
        if (!isPhone()) return;
        if (e.target.closest?.("#start-button")) { e.preventDefault(); e.stopImmediatePropagation(); if (L.hidden) openLauncher(); else closeLauncher(); }
    }, true);
    addEventListener("aero:window-open", () => { if (!L.hidden) closeLauncher(); });
    addEventListener("keydown", e => { if (e.key === "Escape" && !L.hidden) closeLauncher(); });

    /* ---------- gestures ---------- */
    let sw = null;
    document.addEventListener("touchstart", e => {
        if (!isPhone() || e.touches.length !== 1) { sw = null; return; }
        const t = e.touches[0], tb = e.target.closest?.("#taskbar"), bar = e.target.closest?.(".window-titlebar");
        sw = { x: t.clientX, y: t.clientY, t: Date.now(), onBar: !!bar && !e.target.closest(".window-controls"), onTask: !!tb && !e.target.closest("button, .taskbar-app, .pinned-app") };
    }, { passive: true, capture: true });
    document.addEventListener("touchend", e => {
        const s = sw; sw = null; if (!s || !isPhone()) return;
        const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, quick = Date.now() - s.t < 700;
        if (!quick) return;
        // swipe up on the taskbar: recents
        if (s.onTask && dy < -50 && Math.abs(dx) < 60) { window.aeroMission?.open?.(); return; }
        // swipe down on a titlebar: minimise (go home)
        if (s.onBar && dy > 70 && Math.abs(dx) < 70) { const w = e.target.closest?.(".app-window") || document.querySelector(".app-window.is-active"); w?.querySelector('[id$="-minimise"]')?.click(); return; }
        // swipe right from the left edge: launcher
        if (s.x < 22 && dx > 70 && Math.abs(dy) < 60) openLauncher();
    }, { passive: true, capture: true });
    // the existing bottom-edge swipe opens Flip 3D: send it to Recents on phones
    const f3 = document.getElementById("flip3d-button");
    f3?.addEventListener("click", e => { if (isPhone()) { e.preventDefault(); e.stopImmediatePropagation(); window.aeroMission?.toggle?.(); } }, true);

    // long-press = right-click (iOS never fires contextmenu)
    let lp = null;
    document.addEventListener("touchstart", e => {
        if (!isPhone() || e.touches.length !== 1 || e.target.closest?.(".app-window, #phone-launcher, #taskbar, #mission")) return;
        const t = e.touches[0]; lp = setTimeout(() => { const el = document.elementFromPoint(t.clientX, t.clientY) || e.target; el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY, view: window })); if (navigator.vibrate) navigator.vibrate(12); }, 520);
    }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach(ev => document.addEventListener(ev, () => { clearTimeout(lp); }, { passive: true }));

    /* ---------- keyboard + viewport ---------- */
    function vv() {
        const v = window.visualViewport; if (!v) return;
        root.style.setProperty("--vvh", `${Math.round(v.height)}px`);
        root.classList.toggle("kb-open", isPhone() && v.height < innerHeight * 0.75);
    }
    window.visualViewport?.addEventListener("resize", vv); window.visualViewport?.addEventListener("scroll", () => { if (isPhone()) scrollTo(0, 0); });

    /* ---------- apply ---------- */
    function apply() {
        const on = isPhone();
        root.dataset.phone = on ? "on" : "off";
        if (on) { try { window.aeroTile?.set(false); } catch { /* ignore */ } try { window.aeroGov?.floor?.(1); } catch { /* ignore */ } }
        else { try { window.aeroGov?.floor?.(0); } catch { /* ignore */ } closeLauncher(); }
        vv();
    }
    mq.addEventListener?.("change", apply); addEventListener("orientationchange", () => setTimeout(apply, 250)); addEventListener("storage", e => { if (e.key === SK) apply(); });

    // add-to-home-screen hint for iOS Safari, once
    function installTip() {
        if (!isPhone() || read("aeroInstallTipV1", false)) return;
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
        if (standalone) return;
        setTimeout(() => { try { localStorage.setItem("aeroInstallTipV1", "1"); } catch { /* ignore */ } window.aeroNotify?.("Tip", ios ? "Tap Share, then Add to Home Screen, to run AERO full screen." : "Use the browser menu and choose Install app (or Add to Home screen) to run AERO full screen."); }, 25000);
    }

    window.aeroPhone = { on: isPhone, launcher: openLauncher, closeLauncher, force(v) { const s = read(SK, {}); s.phoneMode = v; localStorage.setItem(SK, JSON.stringify(s)); apply(); }, apps: () => document.querySelectorAll("#pl-all .pl-app").length };

    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:phone|mobile)(?: mode)?\s+(on|off|auto)$/))) { window.aeroPhone.force(m[1] === "auto" ? null : m[1]); return true; }
        return prev ? prev(l) : false;
    };

    head(); apply(); installTip();
})();
