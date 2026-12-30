
/* ========================================
   AERO OS STARTUP ENGINE
   Created by Mikey0000
   ======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const SESSION_KEY = "aeroSessionActive";

    const desktop = document.getElementById("desktop");

    const bootScreen = document.getElementById("boot-screen");
    const loginScreen = document.getElementById("login-screen");
    const shutdownScreen = document.getElementById("shutdown-screen");

    const progressFill = document.getElementById("boot-progress-fill");
    const bootStatus = document.getElementById("boot-status");
    const shutdownStatus = document.getElementById("shutdown-status");

    const loginButton = document.getElementById("login-button");
    const lockButton = document.getElementById("lock-button");
    const restartButton = document.getElementById("restart-button");
    const shutdownButton = document.getElementById("shutdown-button");

    const loginPowerButton = document.getElementById("login-power-button");
    const powerOnButton = document.getElementById("power-on-button");

    const startMenu = document.getElementById("start-menu");

    let currentState = "initialising";

    let audioContext = null;


    /* ====================================
       SYSTEM UTILITIES
       ==================================== */

    function wait(milliseconds) {

        return new Promise(resolve => {

            setTimeout(resolve, milliseconds);

        });

    }


    function showScreen(screen) {

        [bootScreen, loginScreen, shutdownScreen].forEach(item => {

            item.hidden = true;

            item.classList.remove("screen-exit");

        });

        screen.hidden = false;

        desktop.inert = true;

    }


    function closeStartMenu() {

        if (startMenu) {

            startMenu.style.display = "none";

        }

    }


    function saveSession(state) {

        try {

            sessionStorage.setItem(SESSION_KEY, state);

        } catch (error) {

            console.warn("Session storage unavailable.");

        }

    }


    function getSession() {

        try {

            return sessionStorage.getItem(SESSION_KEY);

        } catch (error) {

            return null;

        }

    }


    /* ====================================
       AUDIO ENGINE
       ==================================== */

    function getAudioContext() {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) {

            return null;

        }

        if (!audioContext) {

            audioContext = new AudioContextClass();

        }

        return audioContext;

    }


    async function playSystemSound(type) {

        // v2: use the shared synth engine when it is available
        if (window.aeroSound) {
            window.aeroSound.play(type === "startup" ? "chime" : type);
            return;
        }

        try {

            const settings = JSON.parse(
                localStorage.getItem("aeroSystemSettingsV1") || "{}"
            ) || {};

            if (settings.sounds === false) {

                return;

            }

            const volume = Math.max(
                0,
                Math.min(1, (settings.soundVolume ?? 50) / 100)
            );

            const context = getAudioContext();

            if (!context) {

                return;

            }

            if (context.state === "suspended") {

                await context.resume();

            }

            const melodies = {

                startup: [
                    261.63,
                    329.63,
                    392.00,
                    523.25,
                    659.25
                ],

                shutdown: [
                    523.25,
                    392.00,
                    329.63,
                    261.63
                ],

                lock: [
                    440.00,
                    329.63
                ]

            };

            const notes = melodies[type] || melodies.startup;

            notes.forEach((frequency, index) => {

                const oscillator = context.createOscillator();

                const gain = context.createGain();

                const startTime =
                    context.currentTime + index * 0.16;

                oscillator.type = "sine";

                oscillator.frequency.value = frequency;

                gain.gain.setValueAtTime(
                    0,
                    startTime
                );

                gain.gain.linearRampToValueAtTime(
                    0.07 * volume,
                    startTime + 0.06
                );

                gain.gain.exponentialRampToValueAtTime(
                    0.001,
                    startTime + 0.75
                );

                oscillator.connect(gain);

                gain.connect(context.destination);

                oscillator.start(startTime);

                oscillator.stop(startTime + 0.8);

            });

        } catch (error) {

            console.warn("System sound unavailable.", error);

        }

    }


    /* ====================================
       BOOT SEQUENCE
       ==================================== */

    /* Quick start: if you booted AERO in the last 6 hours, skip the startup film, the long boot bar and the welcome screen.
       A click, Enter or Esc also skips the boot bar. Turn it off with the Run word "quick start off". */
    let quickStart = false;
    function isQuickStart() {
        try {
            const st = JSON.parse(localStorage.getItem("aeroSystemSettingsV1") || "{}") || {};
            if (st.quickStart === false) return false;
            const t = +localStorage.getItem("aeroLastBootV1");
            return !!t && Date.now() - t < 6 * 3600 * 1000;
        } catch { return false; }
    }

    async function bootSystem() {

        currentState = "booting";

        quickStart = isQuickStart();
        let skipBoot = quickStart;
        const onSkip = () => { skipBoot = true; };
        bootScreen.addEventListener("pointerdown", onSkip);
        addEventListener("keydown", onSkip, true);

        saveSession("booting");

        closeStartMenu();

        showScreen(bootScreen);

        if (window.aeroIntro && !quickStart) await window.aeroIntro.play();

        progressFill.style.width = "0%";

        bootStatus.textContent = "Starting AERO OS...";

        const bootStages = [

            {
                progress: 15,
                message: "Initialising system...",
                delay: 450
            },

            {
                progress: 35,
                message: "Loading desktop environment...",
                delay: 550
            },

            {
                progress: 55,
                message: "Initialising applications...",
                delay: 600
            },

            {
                progress: 75,
                message: "Connecting to Aero Net...",
                delay: 500
            },

            {
                progress: 90,
                message: "Preparing your workspace...",
                delay: 500
            },

            {
                progress: 100,
                message: "Welcome to AERO OS",
                delay: 400
            }

        ];

        for (const stage of bootStages) {

            await wait(skipBoot ? 60 : stage.delay);

            progressFill.style.width =
                `${stage.progress}%`;

            bootStatus.textContent =
                stage.message;

        }

        await wait(skipBoot ? 60 : 500);

        bootScreen.removeEventListener("pointerdown", onSkip);
        removeEventListener("keydown", onSkip, true);
        try { localStorage.setItem("aeroLastBootV1", String(Date.now())); } catch { /* ignore */ }

        showLogin();

    }


    /* ====================================
       LOGIN SCREEN
       ==================================== */

    function showLogin() {

        currentState = "locked";

        saveSession("locked");

        showScreen(loginScreen);

        loginButton.disabled = false;

        loginButton.textContent = "Enter AERO OS →";

        loginButton.focus();

    }


    async function enterDesktop() {

        if (currentState !== "locked") {

            return;

        }

        currentState = "logging-in";

        loginButton.disabled = true;

        loginButton.textContent = "Welcome...";

        playSystemSound("startup");

        await wait(500);

        loginScreen.classList.add("screen-exit");

        await wait(450);

        loginScreen.hidden = true;

        loginScreen.classList.remove("screen-exit");

        // v2: sunlit welcome screen between login and desktop

        const welcome = document.getElementById("welcome-screen");

        if (welcome && !quickStart) {

            welcome.hidden = false;

            void welcome.offsetWidth;

            welcome.classList.add("show");

            await (window.aeroWelcome ? window.aeroWelcome.run(welcome) : wait(1800));

            welcome.classList.remove("show");

            await wait(500);

            welcome.hidden = true;

        }

        desktop.inert = false;

        currentState = "desktop";

        saveSession("desktop");

        document.getElementById("start-button")?.focus({
            preventScroll: true
        });

        if (typeof window.aeroNotify === "function") {

            window.aeroNotify(
                "Welcome to AERO OS",
                "Your desktop is ready."
            );

        }

    }


    /* ====================================
       LOCK COMPUTER
       ==================================== */

    function lockSystem() {

        if (currentState !== "desktop") {

            return;

        }

        closeStartMenu();

        playSystemSound("lock");

        showLogin();

    }


    /* ====================================
       SHUTDOWN SYSTEM
       ==================================== */

    async function shutdownSystem(restart = false) {

        if (
            currentState !== "desktop" &&
            currentState !== "locked"
        ) {

            return;

        }

        currentState = "shutting-down";

        saveSession("off");

        closeStartMenu();

        try { await window.aeroMotion?.shutdown?.(); } catch { /* motion is optional */ }

        showScreen(shutdownScreen);

        powerOnButton.hidden = true;

        shutdownStatus.textContent = restart
            ? "Restarting AERO OS..."
            : "Shutting down AERO OS...";

        playSystemSound("shutdown");

        await wait(1800);

        if (restart) {

            saveSession("booting");

            window.location.reload();

            return;

        }

        currentState = "off";

        shutdownStatus.textContent =
            "AERO OS is powered off.";

        powerOnButton.hidden = false;

        powerOnButton.focus();

    }


    /* ====================================
       POWER ON
       ==================================== */

    function powerOn() {

        if (currentState !== "off") {

            return;

        }

        saveSession("booting");

        window.location.reload();

    }


    /* ====================================
       EVENT LISTENERS
       ==================================== */

    loginButton.addEventListener(
        "click",
        enterDesktop
    );

    lockButton.addEventListener(
        "click",
        lockSystem
    );

    restartButton.addEventListener(
        "click",
        () => shutdownSystem(true)
    );

    shutdownButton.addEventListener(
        "click",
        () => shutdownSystem(false)
    );

    loginPowerButton.addEventListener(
        "click",
        () => shutdownSystem(false)
    );

    powerOnButton.addEventListener(
        "click",
        powerOn
    );


    /* ====================================
       KEYBOARD SHORTCUTS
       ==================================== */

    document.addEventListener("keydown", event => {

        if (
            event.altKey &&
            event.key.toLowerCase() === "l"
        ) {

            if (currentState === "desktop") {

                event.preventDefault();

                lockSystem();

            }

        }

    });


    /* ====================================
       PUBLIC SYSTEM FUNCTIONS
       ==================================== */

    window.aeroSystem = {

        lock: lockSystem,

        restart: () => shutdownSystem(true),

        shutdown: () => shutdownSystem(false),

        getState: () => currentState

    };


    /* ====================================
       SESSION RESTORATION
       ==================================== */

    const previousSession = getSession();

    if (previousSession === "desktop") {

        bootScreen.hidden = true;

        loginScreen.hidden = true;

        shutdownScreen.hidden = true;

        desktop.inert = false;

        currentState = "desktop";

    } else if (previousSession === "locked") {

        showLogin();

    } else if (previousSession === "off") {

        currentState = "off";

        showScreen(shutdownScreen);

        shutdownStatus.textContent =
            "AERO OS is powered off.";

        powerOnButton.hidden = false;

        powerOnButton.focus();

    } else {

        bootSystem();

    }

});
