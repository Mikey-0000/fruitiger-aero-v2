// ========================================
// AERO SYSTEM SETTINGS
// ========================================

const STORAGE_KEY = "aeroSystemSettingsV1";

const defaults = {

    wallpaper: "assets/wallpapers/default.webp",
    wallpaperFit: "cover",

    colour: "#83c8eb",
    opacity: 80,
    blur: 15,

    iconSize: 48,
    showIcons: true,
    showLabels: true,

    sounds: true,
    soundVolume: 50,

    clockFormat: "24",
    showDate: true,

    theme: "aqua",
    skyByTime: true,
    slideshow: false,
    slideshowMinutes: 2,
    nature: true,
    flare: true,
    screensaver: true,
    screensaverMinutes: 1,
    screensaverStyle: "aquarium",
    soundPack: "aero",
    parallax: true,
    highContrast: false,
    largeText: false,
    reduceGlass: false,
    doNotDisturb: false,
    rain: false,
    caustics: true,
    liveClouds: false,
    wallpaperZoom: true,
    glassCursor: true,
    realWeather: false,
    weatherCity: "",
    lockHash: ""

};


// Old saved wallpaper paths (.jpeg/.png) now point at optimised .webp files
function migrateWallpaper(path) {
    if (typeof path !== "string" || path.startsWith("data:")) return path;
    return path
        .replace("aqua-america", "american-aqua")
        .replace(/^(assets\/wallpapers\/[\w-]+)\.(jpe?g|png)$/i, "$1.webp");
}

function loadSettings() {

    try {

        const loaded = {

            ...defaults,

            ...JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "{}"
            )

        };

        loaded.wallpaper = migrateWallpaper(loaded.wallpaper);

        return loaded;

    } catch {

        return { ...defaults };

    }

}

let settings = loadSettings();

const status = document.getElementById("settings-status");

// ========================================
// SAVE SETTINGS
// ========================================

function saveSettings() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(settings)
        );

        status.textContent = "Settings saved";

        updatePreview();

        return true;

    } catch (error) {

        status.textContent = "Unable to save settings";

        console.error(error);

        return false;

    }

}

// ========================================
// NAVIGATION
// ========================================

document.querySelectorAll("[data-page]")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".settings-page")
                .forEach(page => {

                    page.hidden = true;

                });

            document.querySelectorAll("[data-page]")
                .forEach(item => {

                    item.classList.remove("active");

                });

            document.getElementById(button.dataset.page)
                .hidden = false;

            button.classList.add("active");

        });

    });

// ========================================
// WALLPAPERS
// ========================================

const wallpapers = [

    {
        name: "Aero Paradise",
        file: "assets/wallpapers/default.webp"
    },

    {
        name: "Aqua America",
        file: "assets/wallpapers/american-aqua.webp"
    },

    {
        name: "Green Grass",
        file: "assets/wallpapers/green-grass.webp"
    },

    {
        name: "Fish Family",
        file: "assets/wallpapers/fish-family.webp"
    }
,
    {
        name: "Sunset Meadow",
        file: "assets/wallpapers/sunset-meadow.webp"
    }
    ,
    {
        name: "Night Bay",
        file: "assets/wallpapers/night-bay.webp"
    }
    ,
    {
        name: "Sakura Sky",
        file: "assets/wallpapers/sakura-sky.webp"
    }
    ,
    {
        name: "Winter Glass",
        file: "assets/wallpapers/winter-glass.webp"
    }
    ,
    {
        name: "Deep Aqua",
        file: "assets/wallpapers/deep-aqua.webp"
    }

];
function wallpaperURL(path) {

    if (path.startsWith("data:")) {

        return path;

    }

    return "../../" + path;

}

function renderWallpapers() {

    const grid = document.getElementById("wallpaper-grid");

    grid.replaceChildren();

    const available = [...wallpapers];

    if (settings.wallpaper.startsWith("data:")) {

        available.push({

            name: "Custom Wallpaper",
            file: settings.wallpaper

        });

    }

    available.forEach(wallpaper => {

        const button = document.createElement("button");

        button.className = "wallpaper-card";

        button.classList.toggle(
            "selected",
            settings.wallpaper === wallpaper.file
        );

        const image = document.createElement("img");

        image.alt = wallpaper.name;

        image.onerror = () => {

            button.remove();

        };

        image.src = wallpaperURL(wallpaper.file);

        const label = document.createElement("span");

        label.textContent = wallpaper.name;

        button.append(image, label);

        button.addEventListener("click", () => {

            settings.wallpaper = wallpaper.file;

            saveSettings();

            renderWallpapers();

        });

        grid.appendChild(button);

    });

}

// ========================================
// IMPORT WALLPAPER
// ========================================

const wallpaperImport =
    document.getElementById("wallpaper-import");

document.getElementById("import-button")
    .addEventListener("click", () => {

        wallpaperImport.click();

    });

wallpaperImport.addEventListener("change", () => {

    const file = wallpaperImport.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Please select an image.");

        return;

    }

    const reader = new FileReader();

    reader.onload = () => {

        const image = new Image();

        image.onload = () => {

            const canvas = document.createElement("canvas");

            const scale = Math.min(

                1,

                1920 / image.width,

                1080 / image.height

            );

            canvas.width = Math.max(
                1,
                Math.round(image.width * scale)
            );

            canvas.height = Math.max(
                1,
                Math.round(image.height * scale)
            );

            const context = canvas.getContext("2d");

            context.drawImage(

                image,

                0,

                0,

                canvas.width,

                canvas.height

            );

            const previousWallpaper = settings.wallpaper;

            settings.wallpaper =
                canvas.toDataURL("image/jpeg", 0.8);

            if (!saveSettings()) {

                settings.wallpaper = previousWallpaper;

                alert("Not enough browser storage for this wallpaper.");

            }

            renderWallpapers();

        };

        image.onerror = () => {

            alert("Unable to read this image.");

        };

        image.src = reader.result;

    };

    reader.readAsDataURL(file);

    wallpaperImport.value = "";

});

// ========================================
// WINDOW COLOURS
// ========================================

const colours = [

    "#83c8eb",
    "#83d4b0",
    "#c1a0ed",
    "#efa6c6",
    "#e9b778",
    "#b4c3d0",
    "#527eac",
    "#555c68",
    "#75d8df",
    "#a8d875",
    "#e18a8a",
    "#ffffff"

];

function renderColours() {

    const grid = document.getElementById("colour-grid");

    grid.replaceChildren();

    colours.forEach(colour => {

        const button = document.createElement("button");

        button.className = "colour-option";

        button.style.background = colour;

        button.title = colour;

        button.setAttribute(
            "aria-label",
            `Select colour ${colour}`
        );

        button.classList.toggle(
            "selected",
            settings.colour === colour
        );

        button.addEventListener("click", () => {

            settings.colour = colour;

            document.getElementById("custom-colour")
                .value = colour;

            saveSettings();

            renderColours();

        });

        grid.appendChild(button);

    });

}

document.getElementById("custom-colour")
    .addEventListener("input", event => {

        settings.colour = event.target.value;

        saveSettings();

        renderColours();

    });

// ========================================
// LIVE PREVIEW
// ========================================

function updatePreview() {

    const preview = document.getElementById("window-preview");

    const alpha = Math.round(
        settings.opacity * 2.55
    ).toString(16).padStart(2, "0");

    preview.style.background =
        settings.colour + alpha;

    preview.style.backdropFilter =
        `blur(${settings.blur}px)`;

    document.getElementById("opacity-value")
        .textContent = settings.opacity + "%";

    document.getElementById("blur-value")
        .textContent = settings.blur + "px";

    document.getElementById("sound-value")
        .textContent = settings.soundVolume + "%";

}

// ========================================
// SETTINGS CONTROLS
// ========================================

function bindControl(id, property, type = "string") {

    const element = document.getElementById(id);

    function update() {

        if (type === "boolean") {

            settings[property] = element.checked;

        } else if (type === "number") {

            settings[property] = Number(element.value);

        } else {

            settings[property] = element.value;

        }

        saveSettings();

    }

    element.addEventListener(

        element.type === "range"
            ? "input"
            : "change",

        update

    );

}

bindControl("wallpaper-fit", "wallpaperFit");

bindControl("glass-opacity", "opacity", "number");

bindControl("glass-blur", "blur", "number");

bindControl("icon-size", "iconSize", "number");

bindControl("show-icons", "showIcons", "boolean");

bindControl("show-labels", "showLabels", "boolean");

bindControl("system-sounds", "sounds", "boolean");

bindControl("sound-volume", "soundVolume", "number");

bindControl("clock-format", "clockFormat");

bindControl("show-date", "showDate", "boolean");

// ========================================
// SYSTEM SOUND PREVIEW
// ========================================

document.getElementById("test-sound")
    .addEventListener("click", () => {

        if (!settings.sounds) {

            status.textContent = "System sounds are disabled";

            return;

        }

        if (typeof parent.playAeroSound === "function") {

            parent.playAeroSound();

        } else {

            status.textContent = "Open Settings inside AERO OS";

        }

    });

// ========================================
// DATE AND TIME
// ========================================

function updateClock() {

    const now = new Date();

    document.getElementById("preview-clock")
        .textContent = now.toLocaleTimeString("en-GB", {

            hour: "2-digit",

            minute: "2-digit",

            hour12: settings.clockFormat === "12"

        });

    document.getElementById("preview-date")
        .textContent = now.toLocaleDateString("en-GB", {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric"

        });

}

updateClock();

setInterval(updateClock, 1000);

// ========================================
// SYSTEM INFORMATION
// ========================================

document.getElementById("system-platform")
    .textContent = "Platform: " + navigator.platform;

document.getElementById("system-resolution")
    .textContent =

        `Display: ${screen.width} × ${screen.height}`;

document.getElementById("system-browser")
    .textContent =

        `Logical processors: ${navigator.hardwareConcurrency || "Unknown"}`;

// ========================================
// LOAD CONTROL VALUES
// ========================================

function updateControls() {

    document.getElementById("wallpaper-fit")
        .value = settings.wallpaperFit;

    document.getElementById("custom-colour")
        .value = settings.colour;

    document.getElementById("glass-opacity")
        .value = settings.opacity;

    document.getElementById("glass-blur")
        .value = settings.blur;

    document.getElementById("icon-size")
        .value = settings.iconSize;

    document.getElementById("show-icons")
        .checked = settings.showIcons;

    document.getElementById("show-labels")
        .checked = settings.showLabels;

    document.getElementById("system-sounds")
        .checked = settings.sounds;

    document.getElementById("sound-volume")
        .value = settings.soundVolume;

    document.getElementById("clock-format")
        .value = settings.clockFormat;

    document.getElementById("show-date")
        .checked = settings.showDate;

    renderWallpapers();

    renderColours();

    updatePreview();

    updateClock();

}

// ========================================
// RESTORE DEFAULTS
// ========================================

document.getElementById("reset-button")
    .addEventListener("click", () => {

        const confirmed = confirm(

            "Restore default AERO OS settings? " +
            "Your documents and other application data will not be deleted."

        );

        if (!confirmed) return;

        settings = { ...defaults };

        saveSettings();

        updateControls();

        updateEffectControls();

        status.textContent = "Default settings restored";

    });

// ========================================
// THEMES AND EFFECTS (v2)
// ========================================

const THEME_COLOURS = {
    aqua: "#83c8eb",
    meadow: "#7fd98a",
    sunset: "#f0a07a",
    night: "#3d6fb5",
    sakura: "#f5a3c4",
    winter: "#a9cff0"
};

function minutesLabel(value) {

    return Number(value) === 1 ? "1 min" : `${value} min`;

}

function updateEffectControls() {

    document.querySelectorAll("[data-theme-pick]").forEach(card => {

        card.classList.toggle(
            "active",
            card.dataset.themePick === (settings.theme || "aqua")
        );

    });

    document.getElementById("fx-sky").checked = settings.skyByTime !== false;
    document.getElementById("fx-nature").checked = settings.nature !== false;
    document.getElementById("fx-flare").checked = settings.flare !== false;
    document.getElementById("fx-rain").checked = settings.rain === true;
    document.getElementById("fx-caustics").checked = settings.caustics !== false;
    document.getElementById("fx-clouds").checked = settings.liveClouds === true;
    document.getElementById("fx-zoom").checked = settings.wallpaperZoom !== false;
    document.getElementById("fx-cursor").checked = settings.glassCursor !== false;
    document.getElementById("fx-realweather").checked = settings.realWeather === true;
    document.getElementById("weather-city").value = settings.weatherCity || "";
    document.getElementById("weather-status").textContent =
        settings.realWeather ? (localStorage.getItem("aeroWeatherStatusV1") || "Loading...") : "";
    document.getElementById("lock-status").textContent =
        settings.lockHash ? "A password is set." : "No password. Anyone can unlock.";
    document.getElementById("fx-slideshow").checked = !!settings.slideshow;
    document.getElementById("fx-screensaver").checked = settings.screensaver !== false;

    document.getElementById("slideshow-minutes").value = settings.slideshowMinutes ?? 2;
    document.getElementById("screensaver-minutes").value = settings.screensaverMinutes ?? 1;

    document.getElementById("slideshow-value").textContent =
        minutesLabel(settings.slideshowMinutes ?? 2);

    document.getElementById("screensaver-value").textContent =
        minutesLabel(settings.screensaverMinutes ?? 1);

}

document.querySelectorAll("[data-theme-pick]").forEach(card => {

    card.addEventListener("click", () => {

        settings.theme = card.dataset.themePick;

        settings.colour = THEME_COLOURS[settings.theme] || settings.colour;

        saveSettings();

        updateEffectControls();

        if (typeof updateControls === "function") updateControls();

    });

});

[
    ["fx-sky", "skyByTime"],
    ["fx-nature", "nature"],
    ["fx-flare", "flare"],
    ["fx-realweather", "realWeather"],
    ["fx-rain", "rain"],
    ["fx-caustics", "caustics"],
    ["fx-clouds", "liveClouds"],
    ["fx-zoom", "wallpaperZoom"],
    ["fx-cursor", "glassCursor"],
    ["fx-slideshow", "slideshow"],
    ["fx-screensaver", "screensaver"]
].forEach(([id, key]) => {

    document.getElementById(id).addEventListener("change", event => {

        settings[key] = event.target.checked;

        saveSettings();

    });

});

[
    ["slideshow-minutes", "slideshowMinutes", "slideshow-value"],
    ["screensaver-minutes", "screensaverMinutes", "screensaver-value"]
].forEach(([id, key, label]) => {

    document.getElementById(id).addEventListener("input", event => {

        settings[key] = Number(event.target.value);

        document.getElementById(label).textContent = minutesLabel(event.target.value);

        saveSettings();

    });

});

[
    ["screensaver-style", "screensaverStyle"],
    ["sound-pack", "soundPack"]
].forEach(([id, key]) => {

    const select = document.getElementById(id);

    select.value = settings[key] || select.options[0].value;

    select.addEventListener("change", () => {

        settings[key] = select.value;

        saveSettings();

        if (key === "soundPack") setTimeout(() => { try { window.parent.aeroSound?.play("notify"); } catch { /* standalone */ } }, 120);

    });

});

[
    ["fx-parallax", "parallax", true],
    ["a11y-contrast", "highContrast", false],
    ["a11y-large", "largeText", false],
    ["a11y-flat", "reduceGlass", false]
].forEach(([id, key, fallback]) => {

    const box = document.getElementById(id);

    box.checked = settings[key] ?? fallback;

    box.addEventListener("change", () => {

        settings[key] = box.checked;

        saveSettings();

        document.documentElement.dataset.a11y = [settings.highContrast && "contrast", settings.largeText && "large", settings.reduceGlass && "flat"].filter(Boolean).join(" ");

    });

});

const shellCall = (name, ...args) => {

    try { return window.parent[name]; } catch { return null; }

};

document.getElementById("backup-export").addEventListener("click", () => window.parent.aeroBackup?.export());

document.getElementById("backup-import").addEventListener("click", () => document.getElementById("backup-file").click());

document.getElementById("backup-file").addEventListener("change", event => window.parent.aeroBackup?.import(event.target.files[0]));

document.getElementById("share-link").addEventListener("click", () => window.parent.aeroShare?.copy());

void shellCall;

document.getElementById("test-screensaver").addEventListener("click", () => {

    try {

        window.parent.aeroScreensaver?.start();

    } catch {

        status.textContent = "Screensaver preview is only available inside AERO OS";

    }

});

updateEffectControls();

// ========================================
// INITIALISE
// ========================================

updateControls();

// Weather city + lock password (v2.3)

document.getElementById("weather-city").addEventListener("change", event => {

    settings.weatherCity = event.target.value.trim();

    try { localStorage.removeItem("aeroWeatherCacheV1"); } catch { /* ignore */ }

    saveSettings();

    setTimeout(updateEffectControls, 1500);

});

document.getElementById("lock-save").addEventListener("click", () => {

    const value = document.getElementById("lock-password-input").value;

    if (!value) return;

    const hash = typeof parent.aeroLockHash === "function" ? parent.aeroLockHash(value) : "";

    if (!hash) return;

    settings.lockHash = hash;

    document.getElementById("lock-password-input").value = "";

    saveSettings();

    updateEffectControls();

});

document.getElementById("lock-clear").addEventListener("click", () => {

    settings.lockHash = "";

    saveSettings();

    updateEffectControls();

});
