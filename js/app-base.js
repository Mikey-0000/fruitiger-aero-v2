// Shared by every app: mirrors accessibility settings into the app's own document.
(() => {
    const KEY = "aeroSystemSettingsV1";
    function apply() {
        let s = {};
        try { s = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { s = {}; }
        const flags = [];
        if (s.highContrast) flags.push("contrast");
        if (s.largeText) flags.push("large");
        if (s.reduceGlass) flags.push("flat");
        document.documentElement.dataset.a11y = flags.join(" ");
    }
    addEventListener("storage", e => { if (e.key === KEY) apply(); });
    apply();
})();
