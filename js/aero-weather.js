/* ========================================
   AERO OS - WEATHER MOOD + SNOW (v2.3)
   Opt-in: real weather from open-meteo.com drives the sky mood.
   Winter theme and snowy weather both get falling snow.
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");

    if (!desktop) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const CACHE_KEY = "aeroWeatherCacheV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function settings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    // ---- Veil: grey-out and lightning

    const veil = document.createElement("div");

    veil.id = "weather-veil";

    veil.setAttribute("aria-hidden", "true");

    desktop.appendChild(veil);

    // ---- Snow canvas

    const canvas = document.createElement("canvas");

    canvas.id = "snow-layer";

    canvas.setAttribute("aria-hidden", "true");

    desktop.appendChild(canvas);

    const ctx = canvas.getContext("2d");

    let flakes = [];
    let frame = 0;
    let last = 0;
    let w = 0;
    let h = 0;

    function resize() {

        w = canvas.width = desktop.clientWidth;
        h = canvas.height = desktop.clientHeight;

    }

    new ResizeObserver(resize).observe(desktop);

    resize();

    function wantSnow() {

        return root.dataset.theme === "winter" || root.dataset.weather === "snow";

    }

    function fill() {

        const target = root.dataset.quality === "low" ? 40 : 110;

        while (flakes.length < target) {

            flakes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                r: 1 + Math.random() * 3.2,
                v: 24 + Math.random() * 50,
                p: Math.random() * 6.28,
                s: 10 + Math.random() * 26
            });

        }

        flakes.length = Math.min(flakes.length, target);

    }

    function loop(now) {

        frame = 0;

        if (document.hidden || !wantSnow()) { ctx.clearRect(0, 0, w, h); return; }

        if (!(desktop.inert || desktop.classList.contains("flip3d-active"))) {

            const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;

            last = now;

            fill();

            ctx.clearRect(0, 0, w, h);

            ctx.fillStyle = "rgba(255,255,255,0.9)";

            ctx.shadowColor = "rgba(190,225,255,0.9)";

            ctx.shadowBlur = 5;

            for (const f of flakes) {

                f.y += f.v * dt;
                f.x += Math.sin(now / 1100 + f.p) * f.s * dt + 6 * dt;

                if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
                if (f.x > w + 6) f.x = -6;

                ctx.globalAlpha = 0.45 + f.r / 7;

                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, 6.2832);
                ctx.fill();

            }

            ctx.globalAlpha = 1;

        }

        frame = requestAnimationFrame(loop);

    }

    function sync() {

        canvas.hidden = !wantSnow();

        if (wantSnow() && !frame && !reduced.matches) frame = requestAnimationFrame(loop);

    }

    document.addEventListener("visibilitychange", sync);

    new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-weather"] });

    // ---- Real weather (opt-in)

    function classify(code, cloud) {

        if (code >= 95) return "storm";
        if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
        if (code === 45 || code === 48) return "fog";
        if (code === 3 || cloud > 70) return "cloudy";

        return "clear";

    }

    function describe(kind, temp) {

        const names = { clear: "Clear skies", cloudy: "Cloudy", fog: "Foggy", rain: "Rain", snow: "Snow", storm: "Thunderstorm" };

        return `${names[kind]}, ${Math.round(temp)}°C`;

    }

    async function lookup(city) {

        let cache = null;

        try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch { cache = null; }

        if (cache && cache.city === city && Date.now() - cache.t < 15 * 60 * 1000) return cache;

        let place = cache && cache.city === city ? cache : null;

        if (!place || place.lat === undefined) {

            const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`).then(r => r.json());

            const hit = geo.results && geo.results[0];

            if (!hit) throw new Error("City not found");

            place = { city, lat: hit.latitude, lon: hit.longitude, label: hit.name };

        }

        const data = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m,weather_code,cloud_cover`).then(r => r.json());

        const current = data.current;

        const kind = classify(current.weather_code, current.cloud_cover);

        const result = { ...place, kind, temp: current.temperature_2m, t: Date.now() };

        try { localStorage.setItem(CACHE_KEY, JSON.stringify(result)); } catch { /* storage unavailable */ }

        return result;

    }

    let busy = false;

    async function refresh() {

        const s = settings();

        if (!s.realWeather || !s.weatherCity) {

            delete root.dataset.weather;

            window.dispatchEvent(new CustomEvent("aero:weather", { detail: null }));

            return;

        }

        if (busy) return;

        busy = true;

        try {

            const result = await lookup(String(s.weatherCity).trim());

            root.dataset.weather = result.kind;

            window.aeroWeather = { ...result, text: describe(result.kind, result.temp) };

            window.dispatchEvent(new CustomEvent("aero:weather", { detail: window.aeroWeather }));

            try { localStorage.setItem("aeroWeatherStatusV1", `${result.label}: ${window.aeroWeather.text}`); } catch { /* ignore */ }

        } catch (error) {

            delete root.dataset.weather;

            try { localStorage.setItem("aeroWeatherStatusV1", "Could not load the weather. Check the city name."); } catch { /* ignore */ }

        }

        busy = false;

    }

    window.addEventListener("storage", event => { if (event.key === SETTINGS_KEY) { refresh(); sync(); } });

    setInterval(refresh, 20 * 60 * 1000);

    // Lightning for storms

    (function lightning() {

        setTimeout(() => {

            if (root.dataset.weather === "storm" && !document.hidden && !reduced.matches) {

                veil.classList.remove("flash");

                void veil.offsetWidth;

                veil.classList.add("flash");

            }

            lightning();

        }, 6000 + Math.random() * 9000);

    })();

    refresh();

    sync();

})();
