/* ========================================
   AERO OS - SHELL EXTRAS (v2)
   - Aero Peek (show desktop corner)
   - Taskbar hover previews
   - Tray orbs: volume + battery flyouts
   - Recycle Bin that fills up
   ======================================== */

(() => {

    "use strict";

    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");

    if (!desktop || !taskbar) return;

    const apps = () => (typeof applications === "object" ? applications : {});

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    function openWindows() {

        return Object.values(apps()).filter(
            app => app.window && app.window.style.display === "flex"
        );

    }

    /* ====================================
       AERO PEEK + SHOW DESKTOP
       ==================================== */

    const showDesktop = document.getElementById("show-desktop");

    let hiddenByDesktop = [];

    function setPeek(on) {

        desktop.classList.toggle("peeking", on);

    }

    showDesktop?.addEventListener("pointerenter", () => {

        if (openWindows().length) setPeek(true);

    });

    showDesktop?.addEventListener("pointerleave", () => setPeek(false));

    showDesktop?.addEventListener("click", () => {

        setPeek(false);

        const visible = openWindows();

        if (visible.length) {

            hiddenByDesktop = visible.map(app => app.id);

            visible.forEach(app => minimiseApplication(app.id));

        } else if (hiddenByDesktop.length) {

            hiddenByDesktop.forEach(id => openApplication(id));

            hiddenByDesktop = [];

        }

    });

    // Win/Meta + D style shortcut: Alt + D

    document.addEventListener("keydown", event => {

        if (event.altKey && event.key.toLowerCase() === "d") {

            event.preventDefault();

            showDesktop?.click();

        }

    });

    /* ====================================
       TASKBAR HOVER PREVIEWS
       ==================================== */

    const card = document.createElement("div");

    card.id = "aero-thumb";

    card.hidden = true;

    card.innerHTML = `
        <div class="thumb-head">
            <img alt="" width="18" height="18">
            <span class="thumb-title"></span>
            <button class="thumb-close" title="Close window" aria-label="Close window">×</button>
        </div>
        <div class="thumb-body">
            <div class="thumb-window">
                <i class="tw-bar"></i>
                <b class="tw-icon"></b>
                <em class="tw-lines"></em>
            </div>
        </div>
    `;

    desktop.appendChild(card);

    let showTimer = 0;
    let hideTimer = 0;
    let currentApp = null;

    function appInfo(app) {

        const title = app.window.querySelector(".window-titlebar > span")?.textContent.trim() || app.id;

        const iconImg = document.querySelector(`.pinned-app[data-app="${app.id}"] img`);

        return { title, icon: iconImg?.src || "" };

    }

    function showCard(button, app) {

        clearTimeout(hideTimer);

        const info = appInfo(app);

        currentApp = app;

        card.querySelector(".thumb-title").textContent = info.title;

        const img = card.querySelector("img");

        img.style.display = info.icon ? "" : "none";

        if (info.icon) img.src = info.icon;

        card.querySelector(".tw-icon").style.backgroundImage =
            info.icon ? `url("${info.icon}")` : "none";

        card.classList.toggle("is-minimised", app.window.style.display !== "flex");

        window.aeroOS?.snapshot?.(app, card.querySelector(".thumb-body"));

        const rect = button.getBoundingClientRect();

        card.hidden = false;

        const width = card.offsetWidth;

        const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));

        card.style.left = `${left}px`;
        card.style.bottom = `${window.innerHeight - rect.top + 10}px`;

        // Peek just this window while hovering the card

        if (app.window.style.display === "flex") {

            desktop.classList.add("peeking-one");

            Object.values(apps()).forEach(other => {

                other.window?.classList.toggle("peek-target", other === app);

            });

        }

    }

    function hideCard(delay = 160) {

        clearTimeout(showTimer);

        clearTimeout(hideTimer);

        hideTimer = setTimeout(() => {

            card.hidden = true;

            currentApp = null;

            desktop.classList.remove("peeking-one");

            Object.values(apps()).forEach(other => other.window?.classList.remove("peek-target"));

        }, delay);

    }

    function bindPreview(button, appID) {

        button.addEventListener("pointerenter", () => {

            const app = apps()[appID];

            if (!app || !app.window) return;

            const isOpen = app.window.style.display === "flex" || app.task?.style.display === "flex";

            if (!isOpen) return;

            clearTimeout(hideTimer);

            showTimer = setTimeout(() => showCard(button, app), card.hidden ? 280 : 0);

        });

        button.addEventListener("pointerleave", () => hideCard());

    }

    document.querySelectorAll(".pinned-app[data-app]").forEach(button => {

        bindPreview(button, button.dataset.app);

    });

    document.querySelectorAll(".taskbar-app[id$='-task']").forEach(button => {

        bindPreview(button, button.id.replace(/-task$/, ""));

    });

    card.addEventListener("pointerenter", () => clearTimeout(hideTimer));

    card.addEventListener("pointerleave", () => hideCard());

    card.addEventListener("click", event => {

        if (!currentApp) return;

        const app = currentApp;

        if (event.target.closest(".thumb-close")) {

            hideCard(0);

            closeApplication(app.id);

            return;

        }

        hideCard(0);

        if (app.window.style.display !== "flex") {

            openApplication(app.id);

        } else {

            bringToFront(app.id);

        }

    });

    /* ====================================
       TRAY ORBS: VOLUME + BATTERY
       ==================================== */

    const tray = document.getElementById("system-tray");

    const orbs = document.createElement("div");

    orbs.id = "tray-orbs";

    orbs.innerHTML = `
        <button class="tray-orb" id="volume-orb" title="Volume" aria-label="Volume">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/>
                <path class="vol-wave" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
        </button>
        <button class="tray-orb" id="battery-orb" title="Power" aria-label="Power">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <rect x="2" y="7" width="17" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
                <rect x="20" y="10" width="2" height="4" rx="1" fill="currentColor"/>
                <rect id="battery-fill" x="4" y="9" width="13" height="6" rx="1" fill="currentColor"/>
            </svg>
        </button>
    `;

    tray?.before(orbs);

    const flyout = document.createElement("div");

    flyout.id = "tray-flyout";

    flyout.hidden = true;

    desktop.appendChild(flyout);

    const SETTINGS_KEY = "aeroSystemSettingsV1";

    function readSettings() {

        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {}; }
        catch { return {}; }

    }

    function writeSettings(patch) {

        try {

            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...readSettings(), ...patch }));

        } catch { /* storage unavailable */ }

    }

    function updateVolumeIcon() {

        const s = readSettings();

        const muted = s.sounds === false || (s.soundVolume ?? 50) === 0;

        document.getElementById("volume-orb")?.classList.toggle("is-muted", muted);

    }

    let battery = { level: 1, charging: true, known: false };

    function updateBatteryIcon() {

        const fill = document.getElementById("battery-fill");

        if (fill) fill.setAttribute("width", String(Math.max(1, Math.round(13 * battery.level))));

        document.getElementById("battery-orb")?.classList.toggle("is-low", battery.known && !battery.charging && battery.level < 0.2);

    }

    if (navigator.getBattery) {

        navigator.getBattery().then(b => {

            const sync = () => {

                battery = { level: b.level, charging: b.charging, known: true };

                updateBatteryIcon();

            };

            sync();

            b.addEventListener("levelchange", sync);
            b.addEventListener("chargingchange", sync);

        }).catch(() => {});

    }

    let openFlyout = null;

    function placeFlyout(button) {

        const rect = button.getBoundingClientRect();

        flyout.hidden = false;

        const width = flyout.offsetWidth;

        flyout.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))}px`;

        flyout.style.bottom = `${window.innerHeight - rect.top + 12}px`;

    }

    function showVolume(button) {

        const s = readSettings();

        const volume = s.soundVolume ?? 50;

        flyout.innerHTML = `
            <h4>Volume</h4>
            <input type="range" id="flyout-volume" min="0" max="100" value="${volume}" orient="vertical" aria-label="System volume">
            <output id="flyout-volume-value">${volume}%</output>
            <label class="flyout-check"><input type="checkbox" id="flyout-mute" ${s.sounds === false ? "checked" : ""}> Mute</label>
        `;

        placeFlyout(button);

        const slider = flyout.querySelector("#flyout-volume");

        slider.addEventListener("input", () => {

            flyout.querySelector("#flyout-volume-value").textContent = `${slider.value}%`;

            writeSettings({ soundVolume: Number(slider.value), sounds: true });

            flyout.querySelector("#flyout-mute").checked = false;

            updateVolumeIcon();

        });

        slider.addEventListener("change", () => window.aeroSound?.play("bloop"));

        flyout.querySelector("#flyout-mute").addEventListener("change", event => {

            writeSettings({ sounds: !event.target.checked });

            updateVolumeIcon();

        });

    }

    function showBattery(button) {

        const percent = Math.round(battery.level * 100);

        const detail = battery.known
            ? (battery.charging ? "Charging" : "On battery")
            : "Plugged in";

        flyout.innerHTML = `
            <h4>Power</h4>
            <div class="flyout-battery"><i style="width:${percent}%"></i></div>
            <output>${battery.known ? percent + "%" : "AC power"}</output>
            <p>${detail}</p>
        `;

        placeFlyout(button);

    }

    function closeFlyout() {

        flyout.hidden = true;

        openFlyout = null;

    }

    orbs.addEventListener("click", event => {

        const button = event.target.closest(".tray-orb");

        if (!button) return;

        event.stopPropagation();

        if (openFlyout === button.id) {

            closeFlyout();

            return;

        }

        openFlyout = button.id;

        if (button.id === "volume-orb") showVolume(button);
        else showBattery(button);

    });

    document.addEventListener("pointerdown", event => {

        if (!flyout.hidden && !flyout.contains(event.target) && !orbs.contains(event.target)) {

            closeFlyout();

        }

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") closeFlyout();

    });

    window.addEventListener("storage", event => {

        if (event.key === SETTINGS_KEY) updateVolumeIcon();

    });

    updateVolumeIcon();
    updateBatteryIcon();

    /* ====================================
       RECYCLE BIN THAT FILLS UP
       ==================================== */

    const FILES_KEY = "aeroFileSystemV1";

    const bin = document.getElementById("recycle-bin-icon");

    let lastCount = -1;

    function updateBin() {

        let count = 0;

        try {

            const files = JSON.parse(localStorage.getItem(FILES_KEY) || "[]");

            if (Array.isArray(files)) count = files.filter(file => file && file.parent === "recycle").length;

        } catch { /* ignore */ }

        if (!bin || count === lastCount) return;

        const grew = lastCount !== -1 && count > lastCount;

        lastCount = count;

        bin.classList.toggle("is-full", count > 0);

        bin.style.setProperty("--bin-items", String(Math.min(count, 5)));

        bin.title = count ? `${count} item${count === 1 ? "" : "s"}` : "Empty";

        if (grew && !reduced.matches) {

            bin.classList.remove("bin-drop");

            void bin.offsetWidth;

            bin.classList.add("bin-drop");

            window.aeroSound?.play("pop");

        }

    }

    window.addEventListener("storage", event => {

        if (event.key === FILES_KEY) updateBin();

    });

    // Same-window safety net (the Explorer lives in an iframe)

    setInterval(() => { if (!document.hidden) updateBin(); }, 1500);

    updateBin();

})();
