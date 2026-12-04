// ========================================
// AERO OS SETTINGS MANAGER
// ========================================

(() => {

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
    wall3d: "off",
    soundPack: "aero",
    parallax: true,
    highContrast: false,
    largeText: false,
    reduceGlass: false,
    doNotDisturb: false,
    language: "en",
    startupApps: [],
    bootLog: false,
    perfMode: "auto",
    skyBodies: true,
    petFish: true,
    snipReal: false,
    windowRadius: 10,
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

    // ========================================
    // APPLY DESKTOP SETTINGS
    // ========================================

    function applySettings() {

        settings = loadSettings();

        const root = document.documentElement;

        const desktop = document.getElementById("desktop");

        const icons = document.getElementById("desktop-icons");

        // Wallpaper

        desktop.style.backgroundImage =
            `url("${settings.wallpaper}")`;

        desktop.style.backgroundSize =
            settings.wallpaperFit;

        desktop.style.backgroundPosition = "center";

        desktop.style.backgroundRepeat = "no-repeat";

        // Glass Appearance

        const colour = /^#[0-9a-f]{6}$/i.test(settings.colour)

            ? settings.colour

            : defaults.colour;

        const red = parseInt(colour.slice(1, 3), 16);

        const green = parseInt(colour.slice(3, 5), 16);

        const blue = parseInt(colour.slice(5, 7), 16);

        const opacity = Math.max(
            0.2,
            Math.min(1, settings.opacity / 100)
        );

        root.style.setProperty(

            "--aero-glass-colour",

            `rgba(${red}, ${green}, ${blue}, ${opacity})`

        );

        root.style.setProperty(

            "--aero-glass-blur",

            Math.max(0, Math.min(30, settings.blur)) + "px"

        );

        // Desktop Icons

        root.style.setProperty(

            "--aero-icon-size",

            settings.iconSize + "px"

        );

        icons.style.display = settings.showIcons
            ? ""
            : "none";

        document.querySelectorAll(".desktop-icon span")
            .forEach(label => {

                label.style.display = settings.showLabels
                    ? ""
                    : "none";

            });

        // Date Visibility

        document.getElementById("date")
            .style.display = settings.showDate
                ? ""
                : "none";

        updateClock();

    }

    // ========================================
    // CLOCK
    // ========================================

    function updateClock() {

        const now = new Date();

        document.getElementById("clock")
            .textContent = now.toLocaleTimeString("en-GB", {

                hour: "2-digit",

                minute: "2-digit",

                hour12: settings.clockFormat === "12"

            });

        document.getElementById("date")
            .textContent = now.toLocaleDateString("en-GB");

    }

    // ========================================
    // SYSTEM SOUNDS
    // ========================================

    let audioContext = null;

    window.playAeroSound = async function () {

        if (!settings.sounds) return;

        try {

            const AudioContextClass =

                window.AudioContext ||

                window.webkitAudioContext;

            if (!AudioContextClass) return;

            if (!audioContext) {

                audioContext = new AudioContextClass();

            }

            if (audioContext.state === "suspended") {

                await audioContext.resume();

            }

            const notes = [523.25, 659.25, 783.99];

            const start = audioContext.currentTime;

            notes.forEach((frequency, index) => {

                const oscillator =
                    audioContext.createOscillator();

                const gain =
                    audioContext.createGain();

                oscillator.type = "sine";

                oscillator.frequency.value = frequency;

                oscillator.connect(gain);

                gain.connect(audioContext.destination);

                const time = start + index * 0.075;

                gain.gain.setValueAtTime(0, time);

                gain.gain.linearRampToValueAtTime(

                    settings.soundVolume / 100 * 0.12,

                    time + 0.025

                );

                gain.gain.exponentialRampToValueAtTime(

                    0.001,

                    time + 0.25

                );

                oscillator.start(time);

                oscillator.stop(time + 0.3);

            });

        } catch (error) {

            console.error("System sound error:", error);

        }

    };

    // ========================================
    // SETTINGS SYNCHRONISATION
    // ========================================

    window.addEventListener("storage", event => {

        if (event.key === STORAGE_KEY) {

            applySettings();

        }

    });

    // Play a sound when opening the Start menu

    document.getElementById("start-button")
        .addEventListener("click", () => {

            window.playAeroSound();

        });

    // ========================================
    // INITIALISE
    // ========================================

    applySettings();

    setInterval(updateClock, 1000);

})();