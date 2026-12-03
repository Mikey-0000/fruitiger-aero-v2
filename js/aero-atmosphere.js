/* ========================================
   AERO OS - ATMOSPHERE (v2)
   - Sky tint that follows the real clock
   - Themes (Aqua, Lime Meadow, Sunset, Night)
   - Wallpaper slideshow with cross-fade
   - Glass tint that picks up wallpaper colour
   - Lens flare that drifts with the pointer
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";

    const WALLPAPERS = [
        "assets/wallpapers/default.webp",
        "assets/wallpapers/american-aqua.webp",
        "assets/wallpapers/green-grass.webp",
        "assets/wallpapers/fish-family.webp",
        "assets/wallpapers/sunset-meadow.webp",
        "assets/wallpapers/night-bay.webp",
        "assets/wallpapers/sakura-sky.webp",
        "assets/wallpapers/winter-glass.webp",
        "assets/wallpapers/deep-aqua.webp",
        "assets/wallpapers/cyberpunk.webp",
        "assets/wallpapers/vaporwave.webp"
    ];

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function settings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    /* ====================================
       THEMES
       ==================================== */

    const THEMES = ["aqua", "meadow", "sunset", "night", "sakura", "winter", "cyberpunk", "vaporwave"];

    function applyTheme() {

        const theme = settings().theme;

        root.dataset.theme = THEMES.includes(theme) ? theme : "aqua";

    }

    /* ====================================
       SKY BY TIME OF DAY
       ==================================== */

    // [hour, r, g, b, alpha]

    const SKY = [
        [0, 8, 24, 76, 0.44],
        [5, 255, 150, 120, 0.20],
        [8, 120, 220, 255, 0.08],
        [12, 255, 255, 255, 0.00],
        [16, 255, 196, 110, 0.15],
        [19, 235, 120, 120, 0.24],
        [21, 40, 60, 140, 0.36],
        [24, 8, 24, 76, 0.44]
    ];

    function skyAt(hour) {

        for (let i = 0; i < SKY.length - 1; i++) {

            const a = SKY[i];
            const b = SKY[i + 1];

            if (hour >= a[0] && hour <= b[0]) {

                const t = (hour - a[0]) / (b[0] - a[0] || 1);

                const mix = index => a[index] + (b[index] - a[index]) * t;

                return {
                    r: Math.round(mix(1)),
                    g: Math.round(mix(2)),
                    b: Math.round(mix(3)),
                    a: mix(4)
                };

            }

        }

        return { r: 255, g: 255, b: 255, a: 0 };

    }

    function phaseName(hour) {

        if (hour < 5 || hour >= 21) return "night";
        if (hour < 8) return "dawn";
        if (hour < 16) return "day";
        if (hour < 19) return "golden";

        return "dusk";

    }

    const sunPos = { x: 0.86, y: 0.06, up: true };

    function updateSky() {

        const forced = new URLSearchParams(location.search).get("tod");

        const now = new Date();

        const hour = forced !== null && forced !== ""
            ? Number(forced)
            : now.getHours() + now.getMinutes() / 60;

        const enabled = settings().skyByTime !== false;

        const sky = enabled ? skyAt(hour) : { r: 255, g: 255, b: 255, a: 0 };

        root.style.setProperty("--tod-color", `rgba(${sky.r}, ${sky.g}, ${sky.b}, ${sky.a.toFixed(3)})`);

        root.dataset.tod = enabled ? phaseName(hour) : "off";

        // Sun position: rises on the left at 6:00, peaks at 13:00, sets on the right at 20:00

        const t = (hour - 6) / 14;

        sunPos.up = t > 0 && t < 1;

        sunPos.x = 0.08 + Math.min(1, Math.max(0, t)) * 0.84;

        sunPos.y = 0.5 - Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.44;

        // Soft window shadows lean away from the sun

        root.style.setProperty("--sun-shadow-x", `${((0.5 - sunPos.x) * 44).toFixed(1)}px`);

        root.style.setProperty("--sun-shadow-a", sunPos.up ? "0.38" : "0.55");

        flare.classList.toggle("is-night", !sunPos.up);

    }

    /* ====================================
       WALLPAPER: TINT + SLIDESHOW
       ==================================== */

    function currentWallpaperURL() {

        const image = desktop.style.backgroundImage ||
            getComputedStyle(desktop).backgroundImage;

        const match = /url\(["']?(.*?)["']?\)/.exec(image);

        return match ? match[1] : "";

    }

    const sampler = document.createElement("canvas");

    sampler.width = 16;
    sampler.height = 10;

    function updateGlassTint(url = currentWallpaperURL()) {

        if (!url) return;

        const img = new Image();

        img.decoding = "async";

        img.onload = () => {

            try {

                const g = sampler.getContext("2d", { willReadFrequently: true });

                g.drawImage(img, 0, 0, sampler.width, sampler.height);

                const data = g.getImageData(0, 0, sampler.width, sampler.height).data;

                let r = 0, gr = 0, b = 0;

                const count = data.length / 4;

                for (let i = 0; i < data.length; i += 4) {

                    r += data[i];
                    gr += data[i + 1];
                    b += data[i + 2];

                }

                root.style.setProperty(
                    "--wall-tint",
                    `rgba(${Math.round(r / count)}, ${Math.round(gr / count)}, ${Math.round(b / count)}, 0.30)`
                );

            } catch {

                // Tainted canvas (file://) - keep the default tint

            }

        };

        img.src = url;

    }

    // Cross-fade layer

    const fade = document.createElement("div");

    fade.id = "wallpaper-fade";

    fade.setAttribute("aria-hidden", "true");

    desktop.prepend(fade);

    let slideIndex = 0;
    let slideTimer = 0;
    let fading = false;

    function crossFadeTo(url) {

        if (fading) return;

        fading = true;

        const img = new Image();

        img.onload = () => {

            fade.style.backgroundImage = `url("${url}")`;

            requestAnimationFrame(() => fade.classList.add("show"));

            const finish = () => {

                desktop.style.backgroundImage = `url("${url}")`;

                fade.classList.remove("show");

                fade.style.backgroundImage = "";

                fading = false;

                updateGlassTint(url);

            };

            setTimeout(finish, reduced.matches ? 0 : 2000);

        };

        img.onerror = () => { fading = false; };

        img.src = url;

    }

    function scheduleSlideshow() {

        clearInterval(slideTimer);

        const s = settings();

        if (!s.slideshow) return;

        const minutes = Math.max(0.25, Number(s.slideshowMinutes) || 2);

        const start = WALLPAPERS.findIndex(path => currentWallpaperURL().includes(path.split("/").pop()));

        slideIndex = Math.max(0, start);

        slideTimer = setInterval(() => {

            if (document.hidden || desktop.inert) return;

            slideIndex = (slideIndex + 1) % WALLPAPERS.length;

            crossFadeTo(WALLPAPERS[slideIndex]);

        }, minutes * 60 * 1000);

    }

    /* ====================================
       LENS FLARE
       ==================================== */

    const flare = document.createElement("div");

    flare.className = "aero-flare";

    flare.setAttribute("aria-hidden", "true");

    flare.innerHTML = '<i class="f-core"></i>' + Array.from({ length: 5 }, (_, i) => `<i class="f-ghost g${i}"></i>`).join("");

    desktop.appendChild(flare);

    const ghosts = [...flare.querySelectorAll(".f-ghost")];

    let flareFrame = 0;
    let px = 0.5;
    let py = 0.5;

    function paintFlare() {

        flareFrame = 0;

        const w = desktop.clientWidth;
        const h = desktop.clientHeight;

        // The "sun" sits near the top-right and shifts slightly with the pointer

        const sunX = w * (sunPos.x - (px - 0.5) * 0.05);
        const sunY = h * (sunPos.y - (py - 0.5) * 0.03);

        const cx = w / 2;
        const cy = h / 2;

        flare.querySelector(".f-core").style.transform =
            `translate3d(${sunX}px, ${sunY}px, 0) translate(-50%, -50%)`;

        ghosts.forEach((ghost, i) => {

            const k = [0.35, 0.6, 0.9, 1.25, 1.6][i];

            const x = sunX + (cx - sunX) * k + (px - 0.5) * 30 * k;
            const y = sunY + (cy - sunY) * k + (py - 0.5) * 20 * k;

            ghost.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;

        });

    }

    document.addEventListener("pointermove", event => {

        px = event.clientX / window.innerWidth;
        py = event.clientY / window.innerHeight;

        if (!flareFrame && !reduced.matches) flareFrame = requestAnimationFrame(paintFlare);

    }, { passive: true });

    window.addEventListener("resize", () => requestAnimationFrame(paintFlare));

    /* ====================================
       SETTINGS SYNC
       ==================================== */

    function applyAll() {

        applyTheme();

        updateSky();

        scheduleSlideshow();

        const s = settings();

        // Nature layer (seeds + butterflies) is optional

        window.aeroFX?.setNature?.(s.nature !== false);

        window.aeroFX?.syncMood?.();

        document.body.classList.toggle("no-flare", s.flare === false);

    }

    window.addEventListener("storage", event => {

        if (event.key === SETTINGS_KEY) {

            applyAll();

            setTimeout(() => updateGlassTint(), 120);

        }

    });

    setInterval(updateSky, 60 * 1000);

    applyAll();

    paintFlare();

    // The wallpaper is applied by settingsManager; sample after it settles

    setTimeout(() => updateGlassTint(), 250);

    window.aeroAtmosphere = { updateSky, updateGlassTint, crossFadeTo };

})();
