/* AERO pod storage split (v4.3). The pod and the desktop are two interfaces on one app: they share content (files, notes, music, apps,
   theme, wallpaper) but each keeps its OWN layout. Inside the pod's screen (index.html?inpod=1 in a frame) this file redirects the layout
   keys below to "<key>:pod" copies, so nothing done in the pod moves anything on the desktop, and the other way round.
   The first time the pod reads a layout key it starts from a copy of the desktop's, so it begins looking the same, then drifts on its own.
   Must load first (before any script that reads localStorage). It does nothing on the normal desktop. */
(() => {
    "use strict";
    if (window === window.top || !/[?&]inpod=1\b/.test(location.search)) return;
    const SUF = ":pod", SEEDED = "aeroPodSeedV1", SETTINGS = "aeroSystemSettingsV1";
    const LAYOUT = new Set(["aeroIconLayoutV1", "aeroWindowLayoutV1", "aeroLayoutsV1", "aeroTileV1", "aeroPinnedV1", "aeroJumpPinsV1", "aeroRecentV1", "aeroUsageV1", "aeroWorkspacesV1", "aeroDesktopGadgetsV1"]);
    const OWN_SETTINGS = ["phoneMode", "startupApps"]; // keys inside the settings object that belong to the pod alone
    const P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
    const json = (o, k, d) => { try { const v = JSON.parse(get.call(o, k)); return v ?? d; } catch { return d; } };
    const seeded = () => json(localStorage, SEEDED, []);
    P.getItem = function (k) {
        if (this !== localStorage) return get.call(this, k);
        if (LAYOUT.has(k)) {
            const own = get.call(this, k + SUF); if (own !== null) return own;
            const done = seeded(); if (done.includes(k)) return null;
            const base = get.call(this, k); // first time: start from the desktop's copy
            try { if (base !== null) set.call(this, k + SUF, base); done.push(k); set.call(this, SEEDED, JSON.stringify(done)); } catch { /* ignore */ }
            return base;
        }
        if (k === SETTINGS) {
            const own = json(this, SETTINGS + SUF, {}), base = json(this, SETTINGS, null);
            if (base === null && !Object.keys(own).length) return get.call(this, k);
            return JSON.stringify({ ...(base || {}), ...own });
        }
        return get.call(this, k);
    };
    P.setItem = function (k, v) {
        if (this !== localStorage) return set.call(this, k, v);
        if (LAYOUT.has(k)) return set.call(this, k + SUF, v);
        if (k === SETTINGS) {
            let n; try { n = JSON.parse(v); } catch { return set.call(this, k, v); }
            if (!n || typeof n !== "object") return set.call(this, k, v);
            const base = json(this, SETTINGS, {}) || {}, own = {};
            OWN_SETTINGS.forEach(key => { if (key in n) own[key] = n[key]; delete n[key]; if (key in base) n[key] = base[key]; });
            set.call(this, SETTINGS + SUF, JSON.stringify(own));
            return set.call(this, k, JSON.stringify(n));
        }
        return set.call(this, k, v);
    };
    P.removeItem = function (k) {
        if (this === localStorage && LAYOUT.has(k)) return del.call(this, k + SUF);
        return del.call(this, k);
    };
})();
