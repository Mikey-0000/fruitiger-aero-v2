/* ========================================
   AERO OS - APP FACTORY (v2.4)
   Builds windows, taskbar buttons and Start entries for extra apps,
   plus a glass prompt dialog and the alarm engine.
   ======================================== */

(() => {

    "use strict";

    const desktop = document.getElementById("desktop");
    const running = document.getElementById("running-apps");
    const startList = document.querySelector("#start-menu .sm-left");

    if (!desktop || typeof registerApplication !== "function") return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const ALARMS_KEY = "aeroAlarmsV1";

    /* ====================================
       APP DEFINITIONS
       ==================================== */

    const APPS = [
        { id: "terminal", title: "Aero Terminal", icon: "⌨️", src: "apps/terminal/index.html", w: 640, h: 420, aliases: ["cmd", "term", "console"] },
        { id: "taskmgr", title: "Task Manager", icon: "📊", src: "apps/taskmgr/index.html", w: 560, h: 440, aliases: ["tasks", "taskmanager", "taskmgr"] },
        { id: "photos", title: "Photo Viewer", icon: "🖼️", src: "apps/photos/index.html", w: 760, h: 520, aliases: ["pictures", "slideshow", "photo"] },
        { id: "paint", title: "Aero Paint", icon: "🎨", src: "apps/paint/index.html", w: 820, h: 560, aliases: ["draw"] },
        { id: "games", title: "Games", icon: "🎮", src: "apps/games/index.html", w: 640, h: 560, aliases: ["game", "minesweeper", "solitaire", "snake"] },
        { id: "mail", title: "Aero Mail", icon: "✉️", src: "apps/mail/index.html", w: 820, h: 520, aliases: ["email", "inbox"] },
        { id: "calc", title: "Calculator", icon: "🧮", src: "apps/calc/index.html", w: 320, h: 470, aliases: ["calculator"] },
        { id: "todo", title: "To-Do", icon: "✅", src: "apps/todo/index.html", w: 460, h: 520, aliases: ["tasks list", "checklist"] },
        { id: "recorder", title: "Sound Recorder", icon: "🎙️", src: "apps/recorder/index.html", w: 440, h: 520, aliases: ["record", "voice", "mic"] },
        { id: "chat", title: "Bloop Helper", icon: "🫧", src: "apps/chat/index.html", w: 420, h: 540, aliases: ["help", "bloop", "assistant"] },
        { id: "clock", title: "Clock", icon: "⏰", src: "apps/clock/index.html", w: 560, h: 480, aliases: ["alarm", "alarms", "stopwatch"] },
        { id: "tube", title: "Aero Tube", icon: "▶️", src: "apps/tube/index.html?v=262", w: 900, h: 560, aliases: ["youtube", "video", "videos"] },
        { id: "radio", title: "Aero Radio", icon: "📻", src: "apps/radio/index.html", w: 420, h: 560, aliases: ["fm", "stations"] },
        { id: "calendar", title: "Calendar", icon: "📅", src: "apps/calendar/index.html", w: 780, h: 520, aliases: ["events", "agenda", "cal"] },
        { id: "contacts", title: "Contacts", icon: "👤", src: "apps/contacts/index.html", w: 640, h: 440, aliases: ["people", "addressbook"] },
        { id: "notes", title: "Notebook", icon: "📓", src: "apps/notes/index.html", w: 760, h: 500, aliases: ["notebook", "note"] },
        { id: "viewer", title: "Viewer", icon: "📄", src: "apps/viewer/index.html", w: 760, h: 540, aliases: ["pdf", "image", "view"] },
        { id: "synth", title: "Beat Maker", icon: "🥁", src: "apps/synth/index.html", w: 760, h: 500, aliases: ["beats", "beat", "drums", "piano", "music maker"] },
        { id: "blocks", title: "Block Builder", icon: "🧱", src: "apps/blocks/index.html", w: 720, h: 520, aliases: ["voxel", "3d", "builder", "minecraft"] },
        { id: "terrarium", title: "Aero Terrarium", icon: "🪴", src: "apps/terrarium/index.html", w: 800, h: 580, aliases: ["garden", "aquarium world", "terra"] },
        { id: "pixel", title: "Pixel Studio", icon: "👾", src: "apps/pixel/index.html", w: 780, h: 600, aliases: ["pixel art", "sprite", "sprites", "gif"] },
        { id: "draw", title: "Aero Draw", icon: "✒️", src: "apps/draw/index.html", w: 860, h: 580, aliases: ["vector", "shapes", "illustrator"] },
        { id: "codelab", title: "Code Lab", icon: "🧪", src: "apps/codelab/index.html", w: 900, h: 580, aliases: ["code", "html editor", "playground", "editor"] },
        { id: "mindmap", title: "Mind Map", icon: "🧠", src: "apps/mindmap/index.html", w: 860, h: 580, aliases: ["whiteboard", "mind", "map ideas", "brainstorm"] },
        { id: "maps", title: "Aero Maps", icon: "🗺️", src: "apps/maps/index.html", w: 860, h: 560, aliases: ["map", "world", "globe"] },
        { id: "focus", title: "Focus Timer", icon: "🍅", src: "apps/focus/index.html", w: 420, h: 520, aliases: ["pomodoro", "timer", "focus mode"] },
        { id: "vault", title: "Password Vault", icon: "🔐", src: "apps/vault/index.html", w: 560, h: 520, aliases: ["passwords", "secrets", "safe"] },
        { id: "beats", title: "Aero Music Studio", icon: "🎹", src: "apps/beats/index.html", w: 760, h: 560, aliases: ["music studio", "piano roll", "beatmaker", "daw"] },
        { id: "notesplus", title: "Aero Notes+", icon: "🕸️", src: "apps/notesplus/index.html", w: 820, h: 540, aliases: ["linked notes", "notes plus", "backlinks", "graph notes"] },
        { id: "planner", title: "Aero Planner", icon: "🗓️", src: "apps/planner/index.html", w: 800, h: 560, aliases: ["planner", "schedule", "reminders", "inbox"] },
        { id: "peers", title: "Aero Chat", icon: "💬", src: "apps/peers/index.html", w: 640, h: 480, aliases: ["messages", "peer chat", "talk"] },
        { id: "ide", title: "Aero IDE", icon: "🧑‍💻", src: "apps/ide/index.html", w: 900, h: 560, aliases: ["ide", "editor", "code editor", "snippets"] },
        { id: "playground", title: "3D Playground", icon: "🧊", src: "apps/playground/index.html", w: 760, h: 520, aliases: ["3d", "playground", "shapes", "scene"] },
        { id: "arcade2", title: "Aero Arcade 2", icon: "🕹️", src: "apps/arcade2/index.html", w: 700, h: 520, aliases: ["arcade 2", "platformer", "rhythm", "daily challenge", "merge"] },
        { id: "widgets", title: "Widget Builder", icon: "🧩", src: "apps/widgets/index.html", w: 860, h: 520, aliases: ["widget", "gadget builder", "make widget"] },
        { id: "themes", title: "Theme Gallery", icon: "🎨", src: "apps/themes/index.html", w: 720, h: 540, aliases: ["theme gallery", "themes", "presets", "marketplace"] },
        { id: "studio", title: "Aero Studio", icon: "🎬", src: "apps/studio/index.html", w: 920, h: 620, aliases: ["video", "movie maker", "editor video", "timeline"] },
        { id: "photolab", title: "Photo Lab", icon: "🎞️", src: "apps/photolab/index.html", w: 820, h: 560, aliases: ["photoshop", "filters", "edit photo", "lab"] },
        { id: "weather", title: "Weather", icon: "⛅", src: "apps/weather/index.html", w: 520, h: 520, aliases: ["forecast", "wx"] },
        { id: "aeroweb", title: "Aero Browser 2", icon: "🧭", src: "apps/aeroweb/index.html", w: 900, h: 600, aliases: ["browser 2","tabs","bookmarks","reader","web"] },
        { id: "wxstudio", title: "Weather Studio", icon: "🌦️", src: "apps/wxstudio/index.html", w: 760, h: 520, aliases: ["radar","weather studio","forecast map","rain preview"] },
        { id: "photobooth", title: "Photo Booth", icon: "📸", src: "apps/photobooth/index.html", w: 700, h: 620, aliases: ["booth","webcam","camera","selfie"] },
        { id: "paintplus", title: "Paint 2", icon: "🖌️", src: "apps/paintplus/index.html", w: 860, h: 600, aliases: ["paint 2","layers","glass brush","bubble brush"] },
        { id: "calcplus", title: "Calculator Suite", icon: "🧮", src: "apps/calcplus/index.html", w: 420, h: 600, aliases: ["scientific","graphing","converter","calc suite"] },
        { id: "flashcards", title: "Flashcards", icon: "🧠", src: "apps/flashcards/index.html", w: 720, h: 500, aliases: ["cards","quiz","spaced repetition","study"] },
        { id: "sysmon", title: "System Monitor", icon: "📈", src: "apps/sysmon/index.html", w: 720, h: 520, aliases: ["monitor","performance","fps","memory","task manager 2"] },
        { id: "aquagames", title: "Bubble Pop and Snake", icon: "🫧", src: "apps/aquagames/index.html", w: 640, h: 480, aliases: ["bubble pop","aqua snake","snake","bubbles game"] },
        { id: "boardgames", title: "Chess and Checkers", icon: "♟️", src: "apps/boardgames/index.html", w: 700, h: 560, aliases: ["chess","checkers","draughts","board games"] },
        { id: "garden", title: "Cozy Garden", icon: "🪴", src: "apps/garden/index.html", w: 620, h: 480, aliases: ["garden","plants","idle","farm"] },
        { id: "wallmaker", title: "Live Wallpaper Maker", icon: "🌅", src: "apps/wallmaker/index.html", w: 820, h: 520, aliases: ["live wallpaper","wallpaper maker","animated wallpaper"] },
        { id: "backup", title: "Backup and Share", icon: "🛟", src: "apps/backup/index.html", w: 560, h: 520, aliases: ["backup","restore","export","share link"] },
        { id: "trophies", title: "Trophies", icon: "🏆", src: "apps/trophies/index.html", w: 640, h: 480, aliases: ["achievements","trophies","badges"] },
        { id: "chimelab", title: "Startup Chime Lab", icon: "🔔", src: "apps/chimelab/index.html", w: 640, h: 380, aliases: ["chime","startup sound","boot sound"] }
    ];

    const extra = {};

    function build(def) {

        const win = document.createElement("div");

        win.id = `${def.id}-window`;

        win.className = "app-window";

        win.style.width = `${def.w}px`;
        win.style.height = `${def.h}px`;

        win.style.left = `${150 + Object.keys(extra).length * 26}px`;
        win.style.top = `${70 + Object.keys(extra).length * 22}px`;

        win.innerHTML = `
            <div class="window-titlebar">
                <span></span>
                <div class="window-controls">
                    <button id="${def.id}-minimise" title="Minimise">−</button>
                    <button id="${def.id}-maximise" title="Maximise">□</button>
                    <button id="${def.id}-close" title="Close">×</button>
                </div>
            </div>
            <div class="window-content browser-content">
                <iframe loading="lazy" class="app-frame" id="${def.id}-browser"></iframe>
            </div>`;

        win.querySelector(".window-titlebar > span").textContent = def.title;

        const frame = win.querySelector("iframe");

        frame.title = def.title;

        frame.setAttribute("allowfullscreen", "");
        frame.src = def.src;

        // Insert before the first existing window so the taskbar stays on top

        const anchor = document.getElementById("settings-window");

        (anchor ? anchor.parentNode : desktop).insertBefore(win, anchor ? anchor.nextSibling : null);

        // Taskbar button

        const task = document.createElement("button");

        task.className = "taskbar-app";

        task.id = `${def.id}-task`;

        task.innerHTML = "<span></span><span></span>";

        task.children[0].textContent = def.icon;
        task.children[1].textContent = def.title.replace(/^Aero /, "");

        task.style.display = "none";

        running?.appendChild(task);

        // Start menu entry

        const launch = document.createElement("button");

        launch.id = `${def.id}-launch`;

        launch.innerHTML = `<span class="sm-emoji"></span>`;

        launch.querySelector(".sm-emoji").textContent = def.icon;

        launch.append(document.createTextNode(def.title.replace(/^Aero /, "")));

        const empty = document.getElementById("start-empty");

        if (startList) startList.insertBefore(launch, empty || null);

        registerApplication(def.id);

        // The factory-built buttons do not carry the data-app attribute that pinned apps use

        extra[def.id] = def;

    }

    APPS.forEach(build);

    /* Default desktop icons for the extra apps */

    (() => {

        const box = document.getElementById("desktop-icons");

        if (!box) return;

        [["tube", "▶️", "Aero Tube"], ["games", "🎮", "Games"], ["notepad", "📝", "Notepad"], ["notes", "📓", "Notebook"], ["calendar", "📅", "Calendar"], ["weather", "⛅", "Weather"]].forEach(([id, emoji, label]) => {

            if (document.getElementById(`${id}-icon`)) return;

            const icon = document.createElement("button");

            icon.className = "desktop-icon";

            icon.id = `${id}-icon`;

            icon.innerHTML = `<span class="emoji-glyph" aria-hidden="true"></span><span class="icon-label"></span>`;

            icon.children[0].textContent = emoji;

            icon.children[1].textContent = label;

            icon.addEventListener("dblclick", () => { typeof openApplication === "function" && openApplication(id); });

            icon.addEventListener("keydown", event => { if (event.key === "Enter") icon.dispatchEvent(new MouseEvent("dblclick")); });

            box.appendChild(icon);

        });

    })();

    /* ====================================
       PUBLIC API
       ==================================== */

    function appTitle(app) {

        return app.window.querySelector(".window-titlebar > span")?.textContent.trim() || app.id;

    }

    const api = {

        open(id, detail) {

            if (!applications[id]) return false;

            openApplication(id);

            if (detail) {

                const frame = document.getElementById(`${id}-browser`);

                const send = () => { try { frame.contentWindow.postMessage({ aero: "open", detail }, "*"); } catch { /* not ready */ } };

                setTimeout(send, 700);
                setTimeout(send, 1800);

            }

            return true;

        },

        close(id) { closeApplication(id); },

        list() {

            return Object.values(applications).map(app => ({
                id: app.id,
                title: appTitle(app),
                icon: (() => { const c = document.getElementById(`${app.id}-task`)?.children[0]; return c && !c.querySelector("img") && c.textContent.trim() ? c.textContent.trim() : ""; })(),
                iconSrc: document.querySelector(`#${app.id}-task img, #${app.id}-icon img, .pinned-app[data-app="${app.id}"] img`)?.getAttribute("src") || "",
                open: !!app.isOpen,
                visible: app.window.style.display === "flex",
                focused: app.window.classList.contains("is-active")
            }));

        },

        resolve(word) {

            const w = String(word || "").trim().toLowerCase().replace(/\.exe$/, "");

            if (!w) return null;

            const table = {
                notepad: "notepad", "aero notepad": "notepad", text: "notepad",
                explorer: "explorer", files: "explorer", "file explorer": "explorer", computer: "explorer",
                media: "media-player", "media player": "media-player", music: "media-player", "media-player": "media-player", player: "media-player",
                net: "aero-net", "aero net": "aero-net", browser: "aero-net", "aero-net": "aero-net", internet: "aero-net",
                settings: "settings", control: "settings", "control panel": "settings", personalise: "settings"
            };

            if (table[w]) return table[w];

            const found = APPS.find(app => app.id === w || app.aliases.includes(w) || app.title.toLowerCase() === w);

            return found ? found.id : null;

        },

        refreshExplorer() {

            const frame = document.getElementById("explorer-browser");

            // The Explorer also listens for storage events; this nudges it when the shell wrote the change itself

            try { frame?.contentWindow?.postMessage({ aero: "reload-files" }, location.origin); } catch { /* ignore */ }

        },

        apps: APPS

    };

    // The Explorer owns the default file system; borrow it once so other apps see real folders

    let fsPromise = null;

    api.ensureFS = () => {

        if (localStorage.getItem("aeroFileSystemV1")) return Promise.resolve();

        if (fsPromise) return fsPromise;

        fsPromise = new Promise(resolve => {

            const frame = document.createElement("iframe");

            frame.hidden = true;

            frame.src = "apps/explorer/index.html";

            frame.addEventListener("load", () => {

                try { frame.contentWindow.saveFiles(); } catch { /* explorer not ready */ }

                frame.remove();

                resolve();

            });

            document.body.appendChild(frame);

        });

        return fsPromise;

    };

    window.aeroApps = api;

    /* ====================================
       GLASS PROMPT DIALOG
       ==================================== */

    function ask(title, initial = "", options = {}) {

        return new Promise(resolve => {

            const veil = document.createElement("div");

            veil.className = "aero-dialog-veil";

            const box = document.createElement("form");

            box.className = "aero-dialog";

            box.innerHTML = `<h3></h3><p class="ad-hint" hidden></p><input type="text" maxlength="80" autocomplete="off"><div class="ad-buttons"><button type="submit" class="ad-ok">OK</button><button type="button" class="ad-cancel">Cancel</button></div>`;

            box.querySelector("h3").textContent = title;

            if (options.hint) {

                const hint = box.querySelector(".ad-hint");

                hint.textContent = options.hint;

                hint.hidden = false;

            }

            const input = box.querySelector("input");

            input.value = initial;

            input.placeholder = options.placeholder || "";

            veil.appendChild(box);

            document.body.appendChild(veil);

            input.focus();

            input.select();

            const done = value => { veil.remove(); resolve(value); };

            box.addEventListener("submit", event => { event.preventDefault(); done(input.value.trim() || null); });

            box.querySelector(".ad-cancel").addEventListener("click", () => done(null));

            veil.addEventListener("pointerdown", event => { if (event.target === veil) done(null); });

            veil.addEventListener("keydown", event => { if (event.key === "Escape") done(null); event.stopPropagation(); });

        });

    }

    window.aeroAsk = ask;

    /* ====================================
       ALARMS (checked here so they ring even with the Clock closed)
       ==================================== */

    function loadAlarms() {

        try { return JSON.parse(localStorage.getItem(ALARMS_KEY) || "[]") || []; }
        catch { return []; }

    }

    let lastMinute = "";

    function checkAlarms() {

        const now = new Date();

        const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()} ${now.getHours()}:${now.getMinutes()}`;

        if (key === lastMinute) return;

        lastMinute = key;

        const stamp = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

        const day = now.getDay();

        const alarms = loadAlarms();

        let changed = false;

        alarms.forEach(alarm => {

            if (!alarm.on || alarm.time !== stamp) return;

            if (alarm.days && alarm.days.length && !alarm.days.includes(day)) return;

            window.aeroNotify?.(`⏰ ${alarm.label || "Alarm"}`, `It is ${stamp}.`);

            for (let i = 0; i < 4; i++) setTimeout(() => window.aeroSound?.play?.("chime"), i * 1500);

            if (!alarm.days || !alarm.days.length) { alarm.on = false; changed = true; }

        });

        if (changed) {

            try { localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms)); } catch { /* ignore */ }

        }

    }

    function checkEvents() {

        try {
            const events = JSON.parse(localStorage.getItem("aeroEventsV1") || "[]") || [];
            let evChanged = false;
            events.forEach(ev => {
                if (ev.done || !ev.time || ev.remind < 0) return;
                const at = new Date(`${ev.date}T${ev.time}`).getTime() - (ev.remind || 0) * 60000;
                if (Date.now() >= at && Date.now() - at < 120000) {
                    window.aeroNotify?.(`📅 ${ev.title}`, `${ev.time} today.`);
                    window.aeroSound?.play?.("chime");
                    ev.done = true; evChanged = true;
                }
            });
            if (evChanged) localStorage.setItem("aeroEventsV1", JSON.stringify(events));
        } catch { /* ignore */ }

    }

    setInterval(checkEvents, 1000);

    setInterval(checkAlarms, 1000);

    /* ====================================
       MESSAGE BRIDGE: apps can ask the shell for things
       ==================================== */

    window.addEventListener("message", event => {

        if (event.origin !== location.origin || !event.data || typeof event.data !== "object") return;

        const { aero, id, text } = event.data;

        if (aero === "open" && typeof id === "string") api.open(id);

        if (aero === "notify" && text) window.aeroNotify?.(String(event.data.title || "Aero"), String(text));

        if (aero === "refresh-explorer") api.refreshExplorer();

        if (aero === "refresh-desktop") window.aeroDesk?.sync();

        if (aero === "open-photo") api.open("photos", { fileId: event.data.fileId });

    });

})();
