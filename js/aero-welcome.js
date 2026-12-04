/* AERO OS v3.5 interactive welcome screen: living bubbles you can pop, a cursor-following orb,
   a typed greeting, and quick-start tiles. Called from startup.js in place of a fixed wait. */
(() => {
    "use strict";
    const root = document.documentElement;
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const heavy = () => matchMedia("(prefers-reduced-motion: reduce)").matches || +(root.dataset.gov || 0) >= 2 || root.dataset.perf === "on";
    const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

    let built = null, popped = 0;

    function suggestions() {
        const list = window.aeroApps?.list?.() || [], u = read("aeroUsageV1", {});
        const score = id => { const v = u[id]; return typeof v === "number" ? v : (v && (v.n || v.count)) || 0; };
        const pref = ["aeroweb", "notepad", "paint", "settings", "explorer", "media"];
        const sorted = list.slice().sort((a, b) => (score(b.id) - score(a.id)) || (pref.indexOf(a.id) < 0 ? 99 : pref.indexOf(a.id)) - (pref.indexOf(b.id) < 0 ? 99 : pref.indexOf(b.id)));
        return sorted.slice(0, 4);
    }

    function build(w) {
        if (built) return built;
        const name = (w.querySelector("p")?.textContent || "").trim() || "there";
        const h = new Date().getHours(), greet = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
        const h1 = w.querySelector("h1"); h1.innerHTML = [...greet].map((c, i) => `<span class="wl-ch" style="--i:${i}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
        const sub = w.querySelector("p"); sub.classList.add("wl-name");
        const cv = document.createElement("canvas"); cv.className = "wl-canvas"; w.prepend(cv);
        const orb = w.querySelector(".welcome-orb"); orb.insertAdjacentHTML("beforeend", '<i class="wl-ring a"></i><i class="wl-ring b"></i>');
        const tiles = document.createElement("div"); tiles.className = "wl-tiles";
        const date = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
        tiles.innerHTML = `<div class="wl-line">${esc(date)} · Pick up where you left off</div><div class="wl-row">${suggestions().map(a => `<button type="button" class="wl-tile" data-id="${esc(a.id)}"><span class="wl-ic">${a.iconSrc ? `<img src="${esc(a.iconSrc)}" alt="">` : esc(a.icon || "▣")}</span><span>${esc(a.title)}</span></button>`).join("")}</div>`;
        const bar = document.createElement("div"); bar.className = "wl-go";
        bar.innerHTML = '<div class="wl-bar"><i></i></div><button type="button" class="wl-skip">Continue <kbd>Enter</kbd></button><div class="wl-hint">Pop the bubbles while you wait</div>';
        w.append(tiles, bar);
        built = { cv, orb, tiles, bar, name };
        return built;
    }

    function bubbles(cv, w, state) {
        const ctx = cv.getContext("2d"); let W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), mx = -999, my = -999;
        const fit = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); };
        fit(); const bs = [], parts = [];
        const spawn = (x, y) => bs.push({ x: x ?? Math.random() * W, y: y ?? H + 40 * dpr, r: (14 + Math.random() * 46) * dpr, vy: (0.25 + Math.random() * 0.8) * dpr, ph: Math.random() * 6.28, sw: (6 + Math.random() * 14) * dpr });
        for (let i = 0; i < 22; i++) spawn(undefined, Math.random() * H);
        cv.addEventListener("pointermove", e => { mx = e.clientX * dpr; my = e.clientY * dpr; });
        cv.addEventListener("pointerleave", () => { mx = my = -999; });
        cv.addEventListener("pointerdown", e => {
            const x = e.clientX * dpr, y = e.clientY * dpr; let hit = false;
            for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; if (Math.hypot(b.x - x, b.y - y) < b.r) { pop(b); bs.splice(i, 1); hit = true; break; } }
            if (!hit) { for (let k = 0; k < 6; k++) spawn(x + (Math.random() - .5) * 80 * dpr, y); }
        });
        function pop(b) {
            popped++; state.popped = popped; try { window.aeroSound?.play?.("bloop"); } catch {}
            for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, s = (1 + Math.random() * 3) * dpr; parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 }); }
            parts.push({ x: b.x, y: b.y, ring: b.r, life: 1 });
            spawn();
        }
        let raf = 0, last = 0;
        function frame(t) {
            if (!state.alive) return; raf = requestAnimationFrame(frame); const dt = Math.min(2, (t - last) / 16.7 || 1); last = t;
            ctx.clearRect(0, 0, W, H);
            for (const b of bs) {
                b.y -= b.vy * dt; b.ph += 0.02 * dt; b.x += Math.sin(b.ph) * 0.4 * dpr;
                const dx = b.x - mx, dy = b.y - my, d = Math.hypot(dx, dy);
                if (d < b.r + 90 * dpr) { const f = (1 - d / (b.r + 90 * dpr)) * 3 * dpr; b.x += dx / (d || 1) * f; b.y += dy / (d || 1) * f; }
                if (b.y < -b.r * 2) { b.y = H + b.r; b.x = Math.random() * W; }
                const g = ctx.createRadialGradient(b.x - b.r * .35, b.y - b.r * .4, b.r * .05, b.x, b.y, b.r);
                g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(.55, "rgba(170,230,255,.12)"); g.addColorStop(.9, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,.55)");
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
                ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = dpr; ctx.stroke();
            }
            for (let i = parts.length - 1; i >= 0; i--) {
                const p = parts[i]; p.life -= 0.03 * dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
                ctx.globalAlpha = p.life;
                if (p.ring) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1.6 - p.life * .6), 0, 6.283); ctx.stroke(); }
                else { p.x += p.vx * dt; p.y += p.vy * dt; ctx.fillStyle = "#e9faff"; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * dpr * p.life, 0, 6.283); ctx.fill(); }
                ctx.globalAlpha = 1;
            }
        }
        raf = requestAnimationFrame(frame);
        addEventListener("resize", fit);
        return () => { cancelAnimationFrame(raf); removeEventListener("resize", fit); };
    }

    async function run(w) {
        if (heavy()) { await wait(1800); return; }
        const b = build(w), state = { alive: true, popped: 0 }; let pick = null, paused = false, done = false;
        const stop = bubbles(b.cv, w, state);
        const move = e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; w.style.setProperty("--wx", x.toFixed(3)); w.style.setProperty("--wy", y.toFixed(3)); };
        const finish = () => { done = true; };
        const key = e => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); finish(); } };
        w.addEventListener("pointermove", move);
        document.addEventListener("keydown", key, true);
        b.bar.querySelector(".wl-skip").onclick = finish;
        b.tiles.onclick = e => { const t = e.target.closest(".wl-tile"); if (t) { pick = t.dataset.id; finish(); } };
        b.tiles.onpointerenter = () => { paused = true; }; b.tiles.onpointerleave = () => { paused = false; };
        w.querySelectorAll(".wl-tile").forEach(t => t.addEventListener("pointermove", e => { const r = t.getBoundingClientRect(); t.style.setProperty("--tx", ((e.clientX - r.left) / r.width - .5).toFixed(2)); t.style.setProperty("--ty", ((e.clientY - r.top) / r.height - .5).toFixed(2)); }));
        const fill = b.bar.querySelector("i"); const total = 4200; let t0 = performance.now(), elapsed = 0, lastT = t0;
        w.classList.add("wl-live"); fill.style.width = "0%";
        while (!done && elapsed < total) {
            await wait(60); const now = performance.now(); if (!paused) elapsed += now - lastT; lastT = now; fill.style.width = Math.min(100, elapsed / total * 100) + "%";
        }
        fill.style.width = "100%"; state.alive = false; stop();
        w.removeEventListener("pointermove", move); document.removeEventListener("keydown", key, true);
        w.classList.remove("wl-live");
        if (pick) setTimeout(() => { try { window.aeroApps?.open?.(pick); } catch {} }, 900);
    }
    window.aeroWelcome = { run, popped: () => popped };
})();
