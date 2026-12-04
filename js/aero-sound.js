/* ========================================
   AERO OS - SOUND ENGINE (v2)
   Every sound is synthesised with Web Audio:
   no audio files to download. Honours the
   "system sounds" and volume settings.
   ======================================== */

(() => {

    "use strict";

    const STORAGE_KEY = "aeroSystemSettingsV1";

    let context = null;
    let master = null;

    function settings() {

        try {

            return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};

        } catch {

            return {};

        }

    }

    function volume() {

        const s = settings();

        if (s.sounds === false) return 0;

        return Math.max(0, Math.min(1, (s.soundVolume ?? 50) / 100));

    }

    function getContext() {

        const Ctx = window.AudioContext || window.webkitAudioContext;

        if (!Ctx) return null;

        if (!context) {

            context = new Ctx();

            master = context.createGain();

            // Gentle compressor keeps overlapping sounds from clipping

            const compressor = context.createDynamicsCompressor();

            compressor.threshold.value = -18;
            compressor.ratio.value = 4;

            master.connect(compressor);
            compressor.connect(context.destination);

        }

        if (context.state === "suspended") context.resume();

        return context;

    }

    /* ====================================
       BUILDING BLOCKS
       ==================================== */

    // A soft bell-like partial with attack + exponential decay

    // Sound packs: "aero" (glassy bells), "piano" (soft hammered notes), "retro" (square bleeps)

    let pack = "aero";

    function readPack() {

        try { pack = JSON.parse(localStorage.getItem("aeroSystemSettingsV1") || "{}").soundPack || "aero"; }
        catch { pack = "aero"; }

    }

    window.addEventListener("storage", event => { if (event.key === "aeroSystemSettingsV1") readPack(); });

    readPack();

    function tone(freq, start, duration, peak, type = "sine", glideTo = null) {

        const ctx = context;

        if (pack === "piano") {

            type = "triangle";
            duration = Math.min(duration, 1.1) * 0.85;
            peak *= 1.15;

        } else if (pack === "retro") {

            type = "square";
            duration = Math.min(duration, 0.35);
            peak *= 0.4;
            freq = Math.round(freq / 8) * 8;
            if (glideTo) glideTo = Math.round(glideTo / 8) * 8;

        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;

        osc.frequency.setValueAtTime(freq, start);

        if (glideTo) {

            osc.frequency.exponentialRampToValueAtTime(glideTo, start + duration);

        }

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        osc.connect(gain);
        gain.connect(master);

        osc.start(start);
        osc.stop(start + duration + 0.05);

    }

    function noiseBurst(start, duration, peak, lowFreq, highFreq) {

        const ctx = context;

        const length = Math.max(1, Math.floor(ctx.sampleRate * duration));

        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);

        const data = buffer.getChannelData(0);

        for (let i = 0; i < length; i++) {

            data[i] = (Math.random() * 2 - 1) * (1 - i / length);

        }

        const source = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        source.buffer = buffer;

        filter.type = "bandpass";
        filter.frequency.setValueAtTime(lowFreq, start);
        filter.frequency.exponentialRampToValueAtTime(highFreq, start + duration);
        filter.Q.value = 1.4;

        gain.gain.setValueAtTime(peak, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(master);

        source.start(start);

    }

    /* ====================================
       THE SOUNDS
       ==================================== */

    const sounds = {

        // Airy startup chime: a rising, shimmering arpeggio

        chime(t) {

            const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];

            notes.forEach((f, i) => {

                const at = t + i * 0.14;

                tone(f, at, 1.8, 0.10);
                tone(f * 2, at, 1.2, 0.035);
                tone(f * 3.01, at, 0.7, 0.012);

            });

            tone(261.63, t, 2.6, 0.07);
            tone(392.0, t + 0.05, 2.6, 0.05);

        },

        startup(t) { sounds.chime(t); },

        shutter(t) {

            noiseBurst(t, 0.04, 0.28, 2000, 9000);
            tone(1800, t + 0.05, 0.05, 0.05, "square");
            noiseBurst(t + 0.09, 0.06, 0.22, 1500, 7000);

        },

        shutdown(t) {

            [783.99, 659.25, 523.25, 392.0, 261.63].forEach((f, i) => {

                tone(f, t + i * 0.15, 1.1, 0.08);
                tone(f * 2, t + i * 0.15, 0.6, 0.02);

            });

        },

        lock(t) {

            tone(659.25, t, 0.5, 0.08);
            tone(440.0, t + 0.12, 0.7, 0.08);

        },

        // Water-drop "bloop": a quick downward-then-up sine glide

        bloop(t) {

            tone(520, t, 0.16, 0.12, "sine", 980);
            tone(1040, t, 0.09, 0.03, "sine", 1500);

        },

        // v2.8 water theme: soft droplets and glass chimes

        drip(t) {

            tone(880, t, 0.22, 0.07, "sine", 1500);
            tone(1320, t + 0.045, 0.3, 0.04, "sine", 1980);
            tone(2640, t + 0.05, 0.14, 0.012);

        },

        dew(t) {

            tone(660, t, 0.18, 0.08, "sine", 1240);
            tone(1580, t + 0.03, 0.4, 0.035);
            tone(2370, t + 0.05, 0.25, 0.014);

        },

        dewlow(t) {

            tone(980, t, 0.2, 0.06, "sine", 520);
            tone(1480, t + 0.02, 0.22, 0.025, "sine", 760);

        },

        glide(t) {

            noiseBurst(t, 0.22, 0.12, 900, 3200);
            tone(540, t, 0.26, 0.04, "sine", 1100);

        },

        // v2.9 crystal pack: small high bells

        crys(t) {

            tone(1568, t, 0.5, 0.05, "triangle");
            tone(2349, t + 0.02, 0.4, 0.025, "sine");

        },

        crys2(t) {

            tone(1319, t, 0.6, 0.05, "triangle");
            tone(1975, t + 0.07, 0.6, 0.04, "triangle");
            tone(2637, t + 0.14, 0.7, 0.03, "sine");

        },

        crys3(t) {

            tone(1760, t, 0.4, 0.04, "triangle", 1175);
            tone(1175, t + 0.08, 0.5, 0.03, "sine");

        },

        // v2.9 retro pack: square-wave blips

        blip(t) {

            tone(880, t, 0.06, 0.05, "square", 1320);

        },

        blip2(t) {

            tone(523, t, 0.07, 0.05, "square");
            tone(784, t + 0.07, 0.07, 0.05, "square");
            tone(1046, t + 0.14, 0.1, 0.05, "square");

        },

        blip3(t) {

            tone(784, t, 0.07, 0.05, "square");
            tone(392, t + 0.07, 0.12, 0.05, "square");

        },

        sweep(t) {

            tone(300, t, 0.2, 0.04, "sawtooth", 1200);

        },

        // Bubble pop: a click, a tiny noise burst and a high ping

        pop(t) {

            noiseBurst(t, 0.07, 0.35, 3000, 900);
            tone(1400, t, 0.09, 0.08, "sine", 500);

        },

        // Glassy tink for window open

        tink(t) {

            tone(1760, t, 0.5, 0.06);
            tone(2637, t, 0.35, 0.03);
            tone(3520, t + 0.01, 0.2, 0.012);

        },

        // Softer, lower tink for close

        tonk(t) {

            tone(1319, t, 0.35, 0.05);
            tone(880, t + 0.04, 0.4, 0.04);

        },

        // Whoosh when a window slides to the taskbar

        whoosh(t) {

            noiseBurst(t, 0.22, 0.10, 500, 2600);

        },

        notify(t) {

            tone(880, t, 0.5, 0.07);
            tone(1318.5, t + 0.1, 0.7, 0.07);

        }

    };

    /* ====================================
       PUBLIC API
       ==================================== */

    const PACKS = {
        water: { bloop: "drip", tink: "dew", tonk: "dewlow", whoosh: "glide" },
        aqua: { bloop: "drip", tink: "dew", tonk: "dewlow", whoosh: "glide", pop: "drip" },
        crystal: { bloop: "crys", tink: "crys2", tonk: "crys3", whoosh: "glide" },
        retro: { bloop: "blip", tink: "blip2", tonk: "blip3", whoosh: "sweep", pop: "blip" }
    };

    const lastPlayed = {};

    function play(name) {

        const level = volume();

        if (level <= 0) return;

        // v2.8: the water theme swaps the glassy defaults for softer droplets

        const theme = settings().soundTheme || "water";

        name = (PACKS[theme] || {})[name] || name;

        if (!sounds[name]) return;

        // Rate-limit identical sounds to stop machine-gunning

        const now = performance.now();

        if (now - (lastPlayed[name] || 0) < 60) return;

        lastPlayed[name] = now;

        try {

            if (!getContext()) return;

            master.gain.value = level;

            sounds[name](context.currentTime + 0.01);

        } catch (error) {

            console.warn("Sound unavailable.", error);

        }

    }

    window.aeroSound = { play };

    /* ====================================
       AUTOMATIC WIRING
       ==================================== */

    // Bloop on every normal button click in the shell

    document.addEventListener("click", event => {

        const button = event.target.closest?.(
            ".window-controls button, #start-menu button, .pinned-app, .taskbar-app, .desktop-icon, #show-desktop, .tray-orb, #gadget-toolbar button"
        );

        if (!button) return;

        // Window controls make their own sounds (open/close/minimise)

        if (button.closest(".window-controls")) return;

        play("bloop");

    }, true);

    // Windows announce themselves

    window.addEventListener("aero:window-open", () => play("tink"));
    window.addEventListener("aero:window-close", () => { play("tonk"); play("whoosh"); });
    window.addEventListener("aero:window-minimise", () => play("whoosh"));
    window.addEventListener("aero:bubble-pop", () => play("pop"));

})();
