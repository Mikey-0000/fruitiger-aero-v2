/* ========================================
   AERO OS - EASTER EGGS (v2.3)
   - Bloop the glass mascot peeks over the taskbar. Click to play Bubble Frenzy.
   - Konami code: rainbow mode.
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");

    if (!desktop || !taskbar) return;

    const BEST_KEY = "aeroBubbleFrenzyBestV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ---- Mascot

    const mascot = document.createElement("button");

    mascot.id = "aero-mascot";

    mascot.setAttribute("aria-label", "Bloop the Aero mascot. Click to play Bubble Frenzy.");

    mascot.hidden = true;

    mascot.innerHTML = `
        <svg viewBox="0 0 90 90" width="64" height="64" aria-hidden="true">
            <defs>
                <radialGradient id="bloopBody" cx="35%" cy="28%" r="80%">
                    <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/>
                    <stop offset=".35" stop-color="#9fe8ff" stop-opacity=".85"/>
                    <stop offset="1" stop-color="#1b8fd8" stop-opacity=".95"/>
                </radialGradient>
            </defs>
            <ellipse cx="45" cy="84" rx="24" ry="4" fill="rgba(0,50,90,.25)"/>
            <circle cx="45" cy="46" r="34" fill="url(#bloopBody)" stroke="#fff" stroke-width="2"/>
            <ellipse cx="33" cy="26" rx="12" ry="7" fill="#fff" opacity=".75" transform="rotate(-25 33 26)"/>
            <g class="eyes"><ellipse cx="34" cy="48" rx="5" ry="7" fill="#0d3f66"/><ellipse cx="56" cy="48" rx="5" ry="7" fill="#0d3f66"/>
            <circle cx="35.5" cy="45" r="2" fill="#fff"/><circle cx="57.5" cy="45" r="2" fill="#fff"/></g>
            <path d="M36 62 Q45 70 54 62" fill="none" stroke="#0d3f66" stroke-width="3" stroke-linecap="round"/>
        </svg>`;

    desktop.appendChild(mascot);

    let hideTimer = 0;

    function peek() {

        if (desktop.inert || document.hidden || gameOn) return;

        const x = 90 + Math.random() * (desktop.clientWidth - 260);

        mascot.style.left = `${x}px`;

        mascot.hidden = false;

        mascot.classList.remove("up");

        void mascot.offsetWidth;

        mascot.classList.add("up");

        clearTimeout(hideTimer);

        hideTimer = setTimeout(() => {

            mascot.classList.remove("up");

            setTimeout(() => { mascot.hidden = true; }, 500);

        }, 7000);

    }

    (function schedule() {

        setTimeout(() => { peek(); schedule(); }, 80000 + Math.random() * 120000);

    })();

    // Hidden shortcut for the impatient: type "bloop"

    let typed = "";

    document.addEventListener("keydown", event => {

        if (event.target.closest?.("input, textarea")) return;

        typed = (typed + event.key.toLowerCase()).slice(-5);

        if (typed === "bloop" && !desktop.inert) { typed = ""; peek(); }

        konami(event.key);

    });

    // ---- Bubble Frenzy

    let gameOn = false;

    const hud = document.createElement("div");

    hud.id = "frenzy-hud";

    hud.hidden = true;

    hud.innerHTML = '<span>🫧 <b id="fz-score">0</b></span><span>⏱ <b id="fz-time">30</b>s</span><span>Best <b id="fz-best">0</b></span>';

    desktop.appendChild(hud);

    function startGame() {

        if (gameOn) return;

        gameOn = true;

        mascot.hidden = true;

        let score = 0;

        let time = 30;

        let best = 0;

        try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { best = 0; }

        const scoreEl = hud.querySelector("#fz-score");

        const timeEl = hud.querySelector("#fz-time");

        hud.querySelector("#fz-best").textContent = best;

        scoreEl.textContent = 0;

        timeEl.textContent = time;

        hud.hidden = false;

        window.aeroSound?.play?.("startup");

        const onPop = () => { score++; scoreEl.textContent = score; };

        window.addEventListener("aero:bubble-pop", onPop);

        const spawner = setInterval(() => {

            window.aeroFX?.burst?.(60 + Math.random() * (desktop.clientWidth - 120), desktop.clientHeight - 80, 3);

        }, 330);

        const clock = setInterval(() => {

            time--;

            timeEl.textContent = time;

            if (time > 0) return;

            clearInterval(clock);
            clearInterval(spawner);

            window.removeEventListener("aero:bubble-pop", onPop);

            hud.hidden = true;

            gameOn = false;

            const record = score > best;

            if (record) { try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* ignore */ } }

            window.aeroNotify?.(record ? "New record!" : "Bubble Frenzy", `You popped ${score} bubbles.${record ? "" : ` Best: ${best}.`}`);

            window.aeroSound?.play?.("pop");

        }, 1000);

    }

    mascot.addEventListener("click", startGame);

    window.aeroStartFrenzy = startGame;

    // ---- Konami rainbow

    const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

    let progress = 0;

    function konami(key) {

        const expected = CODE[progress];

        if (key === expected || key.toLowerCase() === expected) progress++;
        else progress = key === CODE[0] ? 1 : 0;

        if (progress < CODE.length) return;

        progress = 0;

        if (desktop.inert) return;

        root.classList.add("rainbow");

        window.aeroNotify?.("Rainbow mode", "Taste the Aero.");

        window.aeroSound?.play?.("startup");

        for (let i = 0; i < 6; i++) setTimeout(() => window.aeroFX?.burst?.(Math.random() * desktop.clientWidth, desktop.clientHeight * (0.3 + Math.random() * 0.5), 12), i * 220);

        setTimeout(() => root.classList.remove("rainbow"), reduced.matches ? 3000 : 14000);

    }

})();
