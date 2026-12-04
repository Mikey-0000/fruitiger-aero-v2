/* AERO OS v3.8: the signature jellyfish. Pulses, trails tentacles, and darts away when the pointer brushes past it. */
(() => {
    "use strict";
    const tag = document.getElementById("developer-tag"); if (!tag) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const NS = 9;
    const tentacles = [], sparks = [];
    for (let i = 0; i < NS; i++) {
        const x = 26 + i * (98 / (NS - 1)), L = 120 + ((i * 37) % 5) * 14, a = 7 + (i % 3) * 3, sgn = i % 2 ? 1 : -1, y0 = 80;
        const f = (s1, s2) => `M${x},${y0} C${x + sgn * a * s1},${y0 + L * .3} ${x - sgn * a * s2},${y0 + L * .62} ${x + sgn * a * s1 * .6},${y0 + L}`;
        const v = [f(1, 1), f(-.8, .9), f(.7, -1), f(1, 1)].join(";"), dur = (3.2 + (i % 4) * .6).toFixed(1);
        tentacles.push(`<path d="${f(1, 1)}" fill="none" stroke="url(#bnT)" stroke-width="${i % 3 === 1 ? 3 : 2.1}" stroke-linecap="round"><animate attributeName="d" dur="${dur}s" repeatCount="indefinite" values="${v}" calcMode="spline" keyTimes="0;.33;.66;1" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1"/></path>`);
        if (i % 2 === 0) sparks.push(`<circle class="bn-spark" cx="${x}" cy="${y0 + L * .55}" r="1.8" fill="#ffffff"/>`);
    }
    const arms = [0, 1, 2, 3].map(i => { const x = 52 + i * 15, s = i % 2 ? 1 : -1; const f = k => `M${x},84 C${x + s * 9 * k},108 ${x - s * 8},128 ${x + s * 5 * k},150`; return `<path d="${f(1)}" fill="none" stroke="url(#bnA)" stroke-width="5" stroke-linecap="round" opacity=".85"><animate attributeName="d" dur="${(2.8 + i * .5).toFixed(1)}s" repeatCount="indefinite" values="${f(1)};${f(-.8)};${f(1)}" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/></path>`; }).join("");
    tag.insertAdjacentHTML("afterbegin", `<svg class="bn-jelly" viewBox="0 0 150 262" aria-hidden="true" focusable="false"><defs>
        <radialGradient id="bnF" cx="50%" cy="20%" r="85%"><stop offset="0" stop-color="#ffffff" stop-opacity=".92"/><stop offset=".5" stop-color="#e4f8ff" stop-opacity=".45"/><stop offset=".88" stop-color="#bfeaff" stop-opacity=".38"/><stop offset="1" stop-color="#ffffff" stop-opacity=".8"/></radialGradient>
        <linearGradient id="bnT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset=".6" stop-color="#f2fcff" stop-opacity=".8"/><stop offset="1" stop-color="#ffffff" stop-opacity=".1"/></linearGradient>
        <linearGradient id="bnA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#e4f8ff" stop-opacity=".05"/></linearGradient>
        <linearGradient id="bnH" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
        <g class="bn-trail">${tentacles.join("")}${arms}${sparks.join("")}</g>
        <g class="bn-bell">
            <path d="M10,84 C8,34 38,6 75,6 C112,6 142,34 140,84 C140,92 130,90 122,85 C114,94 102,90 94,85 C86,94 64,94 56,85 C48,90 36,94 28,85 C20,90 10,92 10,84 Z" fill="url(#bnF)" stroke="rgba(255,255,255,.95)" stroke-width="1.6"/>
            <path d="M75,10 C58,30 52,56 56,84 M75,10 C92,30 98,56 94,84 M75,10 C40,24 26,52 30,84 M75,10 C110,24 124,52 120,84" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1"/>
            <ellipse cx="75" cy="50" rx="34" ry="24" fill="rgba(255,255,255,.2)"/><circle cx="62" cy="46" r="5" fill="rgba(255,255,255,.5)" stroke="#fff" stroke-opacity=".8"/><circle cx="88" cy="38" r="3.4" fill="rgba(255,255,255,.45)" stroke="#fff" stroke-opacity=".8"/><circle cx="78" cy="62" r="2.4" fill="rgba(255,255,255,.5)" stroke="#fff" stroke-opacity=".7"/>
            <path d="M24,56 C26,34 44,18 66,13" fill="none" stroke="url(#bnH)" stroke-width="5" stroke-linecap="round"/>
            <path d="M104,22 C116,30 124,44 126,60" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="3" stroke-linecap="round"/>
        </g></svg>`);
    tag.querySelector(".tag-monogram")?.remove();
    tag.insertAdjacentHTML("beforeend", '<span class="bn-tip">View the source on GitHub</span>');
    tag.setAttribute("aria-label", "Mikey-0000 on GitHub, opens in a new tab");
    if (!reduced.matches) tag.classList.add("bn-idle");
    // swim away when the pointer brushes past
    let th = 0, w = 0, raf = 0, lastX = null, lastT = 0;
    const step = () => {
        w += -th * 0.05 - w * 0.05; th += w;
        if (Math.abs(th) < 0.03 && Math.abs(w) < 0.03) { th = 0; w = 0; tag.style.removeProperty("--bn-rot"); tag.classList.add("bn-idle"); raf = 0; return; }
        tag.style.setProperty("--bn-rot", th.toFixed(2) + "deg"); raf = requestAnimationFrame(step);
    };
    const kick = v => { if (reduced.matches) return; w = Math.max(-6, Math.min(6, w + v)); tag.classList.remove("bn-idle"); if (!raf) raf = requestAnimationFrame(step); };
    document.addEventListener("pointermove", e => {
        if (e.pointerType === "touch") return;
        const r = tag.getBoundingClientRect(), t = performance.now();
        if (e.clientY < r.top - 30 || e.clientY > r.bottom + 30 || e.clientX < r.left - 40 || e.clientX > r.right + 40) { lastX = null; return; }
        if (lastX !== null && t - lastT < 80) { const dx = e.clientX - lastX; if (Math.abs(dx) > 2) kick(dx * 0.02); }
        lastX = e.clientX; lastT = t;
    }, { passive: true });
})();
