/* ========================================
   AERO OS - DESKTOP LAYER (v2.4)
   - Icon grid: drag, snap, save; new folders and shortcuts
   - Sticky notes
   - Virtual desktops with a slide animation
   - Window frames tinted by the wallpaper behind them
   - Parallax wallpaper, orb ripples, share links
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");

    if (!desktop || typeof applications !== "object") return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const LAYOUT_KEY = "aeroIconLayoutV1";
    const ITEMS_KEY = "aeroDesktopItemsV1";
    const STICKY_KEY = "aeroStickyV1";
    const FS_KEY = "aeroFileSystemV1";

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const readJSON = (key, fallback) => {

        try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
        catch { return fallback; }

    };

    const writeJSON = (key, value) => {

        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }

    };

    const settings = () => readJSON(SETTINGS_KEY, {}) || {};

    /* ====================================
       ICON GRID
       ==================================== */

    const CELL = 112;
    const MARGIN = 14;

    const iconBox = document.getElementById("desktop-icons");

    let layout = readJSON(LAYOUT_KEY, {}) || {};

    let items = readJSON(ITEMS_KEY, []) || [];

    function gridSize() {

        const cols = Math.max(1, Math.floor((desktop.clientWidth - MARGIN) / CELL));
        const rows = Math.max(1, Math.floor((desktop.clientHeight - (taskbar?.offsetHeight || 64) - MARGIN) / CELL));

        /* a hidden or collapsed desktop measures ~0: that must never be treated as a real 1-cell grid */
        return { cols, rows, ok: desktop.clientWidth >= 240 && desktop.clientHeight >= 240 };

    }

    function iconId(el) { return el.dataset.iconId || el.id; }

    function allIcons() { return [...iconBox.querySelectorAll(".desktop-icon")]; }

    function taken(except) {

        const used = new Set();

        allIcons().forEach(el => {

            if (el === except) return;

            const cell = layout[iconId(el)];

            if (cell) used.add(`${cell.c},${cell.r}`);

        });

        return used;

    }

    function freeCellNear(c, r, except) {

        const { cols, rows } = gridSize();

        const used = taken(except);

        c = Math.max(0, Math.min(cols - 1, c));
        r = Math.max(0, Math.min(rows - 1, r));

        if (!used.has(`${c},${r}`)) return { c, r };

        let best = null;
        let bestDistance = Infinity;

        for (let cc = 0; cc < cols; cc++) {

            for (let rr = 0; rr < rows; rr++) {

                if (used.has(`${cc},${rr}`)) continue;

                const distance = (cc - c) ** 2 + (rr - r) ** 2;

                if (distance < bestDistance) { bestDistance = distance; best = { c: cc, r: rr }; }

            }

        }

        return best || { c: 0, r: 0 };

    }

    // First empty cell reading down each column from the left, like a real desktop

    function firstFreeCell(except) {

        const { cols, rows } = gridSize();

        const used = taken(except);

        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) if (!used.has(`${c},${r}`)) return { c, r };

        return { c: 0, r: 0 };

    }

    function place(el, animate = false) {

        const cell = layout[iconId(el)];

        if (!cell) return;

        el.style.transition = animate ? "left 0.22s cubic-bezier(0.34, 1.4, 0.64, 1), top 0.22s cubic-bezier(0.34, 1.4, 0.64, 1)" : "none";

        el.style.left = `${MARGIN + cell.c * CELL}px`;
        el.style.top = `${MARGIN + cell.r * CELL}px`;

        if (!animate) requestAnimationFrame(() => { el.style.transition = ""; });

    }

    function saveLayout() { writeJSON(LAYOUT_KEY, layout); }

    function assignDefaults() {

        const { rows } = gridSize();

        let slot = 0;

        allIcons().forEach(el => {

            if (layout[iconId(el)]) return;

            while (taken().has(`${Math.floor(slot / rows)},${slot % rows}`)) slot++;

            layout[iconId(el)] = { c: Math.floor(slot / rows), r: slot % rows };

            slot++;

        });

    }

    function arrange() {

        iconBox.classList.add("grid-mode");

        const { cols, rows, ok } = gridSize();

        if (!ok) return; // measured while hidden: wait for the next resize instead of collapsing every icon into one cell

        // Heal layouts saved while the grid was collapsed: icons sharing a cell are spread back out

        const seen = new Set();

        allIcons().forEach(el => {

            const cell = layout[iconId(el)];

            if (!cell) return;

            const key = `${cell.c},${cell.r}`;

            if (seen.has(key)) delete layout[iconId(el)]; else seen.add(key);

        });

        // Pull anything now off-screen back inside

        allIcons().forEach(el => {

            const cell = layout[iconId(el)];

            if (cell && (cell.c >= cols || cell.r >= rows)) layout[iconId(el)] = freeCellNear(cell.c, cell.r, el);

        });

        assignDefaults();

        allIcons().forEach(el => place(el));

        saveLayout();

    }

    // Drag with a small threshold so double-clicks still launch

    let dragIcon = null;

    function bindDrag(el) {

        if (el.dataset.dragBound) return;

        el.dataset.dragBound = "1";

        el.addEventListener("pointerdown", event => {

            if (event.button !== 0) return;

            dragIcon = { el, id: event.pointerId, x: event.clientX, y: event.clientY, startLeft: parseFloat(el.style.left) || 0, startTop: parseFloat(el.style.top) || 0, moving: false };

        });

    }

    const lastPointer = { x: 0, y: 0 };

    function moveToExplorer(item) {

        const frame = document.getElementById("explorer-browser");

        let target = null;

        try { target = frame.contentWindow.eval("currentLocation"); } catch { /* explorer not loaded */ }

        if (!target || target === "recycle" || target === "computer" || target === "desktop") return;

        const files = readJSON(FS_KEY, []);

        const file = files.find(entry => entry.id === item.fsId);

        if (!file || file.id === target) return;

        // A folder cannot move into itself or its own children

        let node = files.find(entry => entry.id === target);

        while (node) { if (node.id === file.id) return; node = files.find(entry => entry.id === node.parent); }

        if (files.some(entry => entry.parent === target && entry.id !== file.id && entry.name.toLowerCase() === file.name.toLowerCase())) { window.aeroNotify?.("Move", `"${file.name}" already exists there.`); return; }

        file.parent = target;

        writeJSON(FS_KEY, files);

        syncFsItems();

        window.aeroApps?.refreshExplorer();

        window.aeroNotify?.("Moved", `${file.name} is now in the open Explorer folder.`);

    }

    document.addEventListener("pointermove", event => {

        lastPointer.x = event.clientX;
        lastPointer.y = event.clientY;

        if (!dragIcon) return;

        const dx = event.clientX - dragIcon.x;
        const dy = event.clientY - dragIcon.y;

        if (!dragIcon.moving && Math.hypot(dx, dy) < 7) return;

        if (!dragIcon.moving) {

            dragIcon.moving = true;

            // Capture so the drop still arrives when the pointer crosses an app iframe

            try { dragIcon.el.setPointerCapture(dragIcon.id); } catch { /* ignore */ }

            dragIcon.el.classList.add("icon-dragging");

            dragIcon.el.style.transition = "none";

        }

        dragIcon.el.style.left = `${dragIcon.startLeft + dx}px`;
        dragIcon.el.style.top = `${dragIcon.startTop + dy}px`;

    });

    document.addEventListener("pointerup", () => {

        if (!dragIcon) return;

        const { el, moving } = dragIcon;

        dragIcon = null;

        if (!moving) return;

        el.classList.remove("icon-dragging");

        const dropped = items.find(entry => entry.id === el.dataset.iconId);

        if (dropped?.fsId) {

            el.style.pointerEvents = "none";

            const hit = document.elementFromPoint(lastPointer.x, lastPointer.y)?.closest("#explorer-window");

            el.style.pointerEvents = "";

            if (hit) {

                moveToExplorer(dropped);

                place(el, true);

                return;

            }

        }

        const left = parseFloat(el.style.left) - MARGIN;
        const top = parseFloat(el.style.top) - MARGIN;

        layout[iconId(el)] = freeCellNear(Math.round(left / CELL), Math.round(top / CELL), el);

        place(el, true);

        saveLayout();

        // Swallow the click that follows a drag

        const swallow = event => { event.stopPropagation(); event.preventDefault(); };

        el.addEventListener("click", swallow, { capture: true, once: true });

        setTimeout(() => el.removeEventListener("click", swallow, true), 60);

    });

    /* ---------- Custom desktop items (folders and shortcuts) ---------- */

    const SITE_ICONS = { music: "🎵", aquarium: "🐠", social: "👥", games: "🎮", paint: "🎨", weather: "🌤️", photos: "🖼️", bubblepop: "🫧", calculator: "🧮", todo: "✅", pixels: "🟦" };

    function itemEmoji(item) {

        if (item.kind === "folder") return "📁";

        if (item.kind === "file") {

            const file = readJSON(FS_KEY, []).find(entry => entry.id === item.fsId);

            return { image: "🖼️", audio: "🎵", text: "📄" }[file?.type] || "📃";

        }

        if (item.kind === "site") return SITE_ICONS[item.target.replace("aero://", "")] || "🌐";

        return window.aeroApps?.apps.find(app => app.id === item.target)?.icon
            || { "aero-net": "🌐", explorer: "📂", "media-player": "🎵", notepad: "📝", settings: "⚙️" }[item.target]
            || "🔗";

    }

    function callFrame(appID, fn) {

        window.aeroApps?.open(appID);

        const frame = document.getElementById(`${appID}-browser`);

        let tries = 0;

        const attempt = () => {

            try { if (frame?.contentWindow && frame.contentDocument?.readyState === "complete" && fn(frame.contentWindow) !== false) return; } catch { /* not ready */ }

            if (++tries < 50) setTimeout(attempt, 100);

        };

        attempt();

    }

    window.aeroApps && (window.aeroApps.callFrame = callFrame);

    function openItem(item) {

        if (item.kind === "folder") {

            callFrame("explorer", win => typeof win.navigateTo === "function" ? (win.navigateTo(item.fsId), true) : false);

        } else if (item.kind === "file") {

            const file = readJSON(FS_KEY, []).find(entry => entry.id === item.fsId);

            if (!file) return;

            if (file.type === "image") window.aeroApps?.open("photos", { fileId: file.id });
            else if (file.type === "audio") window.aeroApps?.open("media-player");
            else callFrame("explorer", win => { try { win.eval(`navigateTo("desktop"); openFile(files.find(f => f.id === ${JSON.stringify(file.id)}))`); return true; } catch { return false; } });

        } else if (item.kind === "site") {

            callFrame("aero-net", win => typeof win.navigateTo === "function" ? (win.navigateTo(item.target, true), true) : false);

        } else {

            window.aeroApps?.open(item.target) || openApplication(item.target);

        }

    }

    function makeIcon(item) {

        const el = document.createElement("button");

        el.className = "desktop-icon custom-icon";

        el.dataset.iconId = item.id;

        el.innerHTML = '<span class="di-emoji" aria-hidden="true"></span><span class="di-label"></span>';

        el.querySelector(".di-emoji").textContent = itemEmoji(item);

        el.querySelector(".di-label").textContent = item.label;

        el.addEventListener("dblclick", () => openItem(item));

        el.addEventListener("keydown", event => { if (event.key === "Enter") openItem(item); });

        iconBox.appendChild(el);

        bindDrag(el);

        return el;

    }

    function saveItems() { writeJSON(ITEMS_KEY, items); }

    function uid() { return "d" + Math.random().toString(36).slice(2, 9); }

    async function newFolder(at) {

        const name = await window.aeroAsk("New folder", "New folder");

        if (!name) return;

        const files = readJSON(FS_KEY, []);

        let fsName = name;

        let n = 2;

        while (files.some(file => file.parent === "desktop" && file.name.toLowerCase() === fsName.toLowerCase())) fsName = `${name} (${n++})`;

        const fsId = "fd" + Date.now().toString(36);

        files.push({ id: fsId, name: fsName, type: "folder", parent: "desktop" });

        writeJSON(FS_KEY, files);

        pendingAt = at;

        syncFsItems();

        window.aeroApps?.refreshExplorer();

    }

    async function newShortcut(at) {

        const text = await window.aeroAsk("New shortcut", "", {
            hint: "Type an app (notepad, paint, games, clock...) or an address like aero://music",
            placeholder: "notepad"
        });

        if (!text) return;

        const clean = text.trim();

        if (/^aero:\/\//i.test(clean)) {

            const url = clean.toLowerCase();

            addItem({ id: uid(), kind: "site", label: url.replace("aero://", "") || "Aero Net", target: url }, at);

            return;

        }

        const id = window.aeroApps?.resolve(clean);

        if (!id) { window.aeroNotify?.("New shortcut", `Aero cannot find "${clean}".`); return; }

        const title = applications[id]?.window.querySelector(".window-titlebar > span")?.textContent.trim() || clean;

        addItem({ id: uid(), kind: "app", label: title, target: id }, at);

    }

    function addItem(item, at) {

        items.push(item);

        saveItems();

        const el = makeIcon(item);

        const { cols, rows } = gridSize();

        const cell = at
            ? freeCellNear(Math.round((at.x - MARGIN - CELL / 2) / CELL), Math.round((at.y - MARGIN - CELL / 2) / CELL), el)
            : firstFreeCell(el);

        layout[item.id] = cell;

        place(el);

        saveLayout();

        window.aeroFX?.burst?.(MARGIN + cell.c * CELL + CELL / 2, MARGIN + cell.r * CELL + CELL / 2, 8);

        window.aeroSound?.play?.("pop");

        void rows;

    }

    function removeItem(item) {

        if (item.fsId) {

            // Deleting a desktop file or folder sends it to the Recycle Bin

            const files = readJSON(FS_KEY, []);

            const file = files.find(entry => entry.id === item.fsId);

            if (file && file.parent === "desktop") { file.originalParent = "desktop"; file.parent = "recycle"; writeJSON(FS_KEY, files); window.aeroApps?.refreshExplorer(); }

        }

        items = items.filter(entry => entry.id !== item.id);

        delete layout[item.id];

        saveItems();

        saveLayout();

        iconBox.querySelector(`[data-icon-id="${item.id}"]`)?.remove();

    }

    async function renameItem(item) {

        const name = await window.aeroAsk("Rename", item.label);

        if (!name) return;

        item.label = name;

        saveItems();

        iconBox.querySelector(`[data-icon-id="${item.id}"] .di-label`).textContent = name;

        if (item.fsId) {

            const files = readJSON(FS_KEY, []);

            const file = files.find(entry => entry.id === item.fsId);

            if (file) { file.name = name; writeJSON(FS_KEY, files); window.aeroApps?.refreshExplorer(); }

        }

    }

    /* ---------- Desktop folder <-> file system sync ---------- */

    let pendingAt = null;

    function syncFsItems() {

        const files = readJSON(FS_KEY, []);

        const onDesk = files.filter(file => file.parent === "desktop" && file.type !== "drive");

        // Drop icons whose file left the desktop

        items.filter(item => item.fsId && !onDesk.some(file => file.id === item.fsId)).forEach(item => {

            items = items.filter(entry => entry.id !== item.id);

            delete layout[item.id];

            iconBox.querySelector(`[data-icon-id="${item.id}"]`)?.remove();

        });

        onDesk.forEach(file => {

            let item = items.find(entry => entry.fsId === file.id);

            if (!item) {

                item = { id: "f" + file.id, kind: file.type === "folder" ? "folder" : "file", label: file.name, fsId: file.id, target: file.id };

                items.push(item);

                const el = makeIcon(item);

                const { cols } = gridSize();

                layout[item.id] = pendingAt
                    ? freeCellNear(Math.round((pendingAt.x - MARGIN - CELL / 2) / CELL), Math.round((pendingAt.y - MARGIN - CELL / 2) / CELL), el)
                    : firstFreeCell(el);

                pendingAt = null;

                place(el);

                window.aeroFX?.burst?.(MARGIN + layout[item.id].c * CELL + CELL / 2, MARGIN + layout[item.id].r * CELL + CELL / 2, 6);

            } else if (item.label !== file.name) {

                item.label = file.name;

                const label = iconBox.querySelector(`[data-icon-id="${item.id}"] .di-label`);

                if (label) label.textContent = file.name;

            }

        });

        saveItems();

        saveLayout();

    }

    window.addEventListener("storage", event => { if (event.key === FS_KEY) syncFsItems(); });

    window.aeroDesk = { sync: syncFsItems, openItem, items: () => items };

    /* ---------- Icon + desktop context menus ---------- */

    const iconMenu = document.createElement("div");

    iconMenu.id = "icon-menu";

    iconMenu.className = "ctx-menu";

    iconMenu.hidden = true;

    iconMenu.setAttribute("role", "menu");

    document.body.appendChild(iconMenu);

    let menuTarget = null;

    document.addEventListener("contextmenu", event => {

        const el = event.target.closest?.("#desktop-icons .desktop-icon");

        if (!el) return;

        event.preventDefault();

        event.stopPropagation();

        const item = items.find(entry => entry.id === el.dataset.iconId);

        menuTarget = { el, item };

        iconMenu.innerHTML = `<button role="menuitem" data-a="open">Open</button>${item ? '<button role="menuitem" data-a="rename">Rename</button><button role="menuitem" data-a="delete">Delete</button>' : ""}`;

        iconMenu.hidden = false;

        iconMenu.style.left = `${Math.min(event.clientX, innerWidth - 180)}px`;
        iconMenu.style.top = `${Math.min(event.clientY, innerHeight - 140)}px`;

    }, true);

    iconMenu.addEventListener("click", event => {

        const action = event.target.closest("button")?.dataset.a;

        iconMenu.hidden = true;

        if (!action || !menuTarget) return;

        const { el, item } = menuTarget;

        if (action === "open") { item ? openItem(item) : el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); }
        if (action === "rename" && item) renameItem(item);
        if (action === "delete" && item) removeItem(item);

    });

    document.addEventListener("pointerdown", event => { if (!iconMenu.hidden && !iconMenu.contains(event.target)) iconMenu.hidden = true; }, true);

    // Extra entries in the desktop's right-click menu

    const desktopMenu = document.getElementById("desktop-menu");

    let menuAt = { x: 200, y: 200 };

    desktop.addEventListener("contextmenu", event => { menuAt = { x: event.clientX, y: event.clientY }; });

    if (desktopMenu) {

        const extra = document.createElement("div");

        extra.innerHTML = `
            <button role="menuitem" data-act2="folder">📁 New folder</button>
            <button role="menuitem" data-act2="shortcut">🔗 New shortcut…</button>
            <button role="menuitem" data-act2="sticky">📝 New sticky note</button>
            <button role="menuitem" data-act2="sort">▦ Auto-arrange icons</button>
            <button role="menuitem" data-act2="desk">🗔 Next virtual desktop</button>
            <hr>`;

        desktopMenu.prepend(...extra.children);

        desktopMenu.addEventListener("click", event => {

            const act = event.target.closest("button")?.dataset.act2;

            if (!act) return;

            if (act === "folder") newFolder(menuAt);
            if (act === "shortcut") newShortcut(menuAt);
            if (act === "sticky") newSticky(menuAt);
            if (act === "sort") { layout = {}; arrange(); }
            if (act === "desk") switchDesktop((currentDesk + 1) % DESKS);

        });

    }

    /* ---------- Build the grid ---------- */

    items.forEach(makeIcon);

    allIcons().forEach(bindDrag);

    syncFsItems();

    arrange();

    new ResizeObserver(() => { arrange(); }).observe(desktop);

    /* ====================================
       STICKY NOTES
       ==================================== */

    const COLOURS = ["#fff3a0", "#bfeeff", "#ffc7dc", "#d4f7a8"];

    let notes = readJSON(STICKY_KEY, []) || [];

    function saveNotes() { writeJSON(STICKY_KEY, notes); }

    function drawNote(note) {

        let el = desktop.querySelector(`[data-note="${note.id}"]`);

        if (!el) {

            el = document.createElement("div");

            el.className = "sticky";

            el.dataset.note = note.id;

            el.innerHTML = `<div class="st-head"><button class="st-colour" title="Change colour">●</button><button class="st-pen" title="Doodle (Shift+click clears)">✏️</button><span></span><button class="st-x" title="Delete note">×</button></div><div class="st-body" contenteditable="plaintext-only" spellcheck="false"></div><canvas class="st-doodle" width="380" height="252"></canvas>`;

            desktop.appendChild(el);

            const head = el.querySelector(".st-head");

            const body = el.querySelector(".st-body");

            head.addEventListener("pointerdown", event => {

                if (event.target.closest("button")) return;

                const sx = event.clientX - note.x;
                const sy = event.clientY - note.y;

                head.setPointerCapture(event.pointerId);

                const move = e => {

                    note.x = Math.max(0, Math.min(desktop.clientWidth - 60, e.clientX - sx));
                    note.y = Math.max(0, Math.min(desktop.clientHeight - 100, e.clientY - sy));

                    el.style.left = `${note.x}px`;
                    el.style.top = `${note.y}px`;

                };

                const up = () => { head.removeEventListener("pointermove", move); head.removeEventListener("pointerup", up); saveNotes(); };

                head.addEventListener("pointermove", move);
                head.addEventListener("pointerup", up);

                el.style.zIndex = 6;

            });

            el.querySelector(".st-colour").addEventListener("click", () => {

                note.colour = COLOURS[(COLOURS.indexOf(note.colour) + 1) % COLOURS.length];

                el.style.setProperty("--note", note.colour);

                saveNotes();

            });

            el.querySelector(".st-x").addEventListener("click", () => {

                notes = notes.filter(entry => entry.id !== note.id);

                saveNotes();

                el.classList.add("leaving");

                setTimeout(() => el.remove(), 250);

            });

            let timer = 0;

            body.addEventListener("input", () => {

                note.text = body.textContent;

                clearTimeout(timer);

                timer = setTimeout(saveNotes, 400);

            });

            body.textContent = note.text || "";

            // Doodle layer: pointer drawing over the text, saved with the note

            const canvas = el.querySelector(".st-doodle");

            const pen = el.querySelector(".st-pen");

            const g = canvas.getContext("2d");

            g.lineCap = "round";
            g.lineJoin = "round";
            g.lineWidth = 5;
            g.strokeStyle = "#2a4a6a";

            if (note.doodle) { const image = new Image(); image.onload = () => g.drawImage(image, 0, 0); image.src = note.doodle; }

            let drawing = false;

            pen.addEventListener("click", event => {

                if (event.shiftKey) { g.clearRect(0, 0, canvas.width, canvas.height); note.doodle = ""; saveNotes(); return; }

                el.classList.toggle("doodling");

                pen.classList.toggle("on", el.classList.contains("doodling"));

            });

            const at = event => {

                const rect = canvas.getBoundingClientRect();

                return [(event.clientX - rect.left) / rect.width * canvas.width, (event.clientY - rect.top) / rect.height * canvas.height];

            };

            canvas.addEventListener("pointerdown", event => {

                if (!el.classList.contains("doodling")) return;

                drawing = true;

                canvas.setPointerCapture(event.pointerId);

                const [x, y] = at(event);

                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + 0.1, y);
                g.stroke();

            });

            canvas.addEventListener("pointermove", event => {

                if (!drawing) return;

                const [x, y] = at(event);

                g.lineTo(x, y);
                g.stroke();

            });

            const end = () => {

                if (!drawing) return;

                drawing = false;

                try { note.doodle = canvas.toDataURL("image/png"); } catch { /* ignore */ }

                saveNotes();

            };

            canvas.addEventListener("pointerup", end);
            canvas.addEventListener("pointercancel", end);

        }

        el.style.left = `${note.x}px`;
        el.style.top = `${note.y}px`;
        el.style.setProperty("--note", note.colour);
        el.style.setProperty("--tilt", `${note.tilt || 0}deg`);

        return el;

    }

    function newSticky(at) {

        const note = {
            id: "n" + Date.now().toString(36),
            x: Math.max(10, (at?.x ?? 300) - 80),
            y: Math.max(10, (at?.y ?? 200) - 20),
            colour: COLOURS[notes.length % COLOURS.length],
            text: "",
            tilt: Math.round((Math.random() - 0.5) * 6)
        };

        notes.push(note);

        saveNotes();

        const el = drawNote(note);

        setTimeout(() => el.querySelector(".st-body").focus(), 50);

        window.aeroSound?.play?.("bloop");

    }

    notes.forEach(drawNote);

    window.aeroSticky = { create: newSticky };

    /* ====================================
       VIRTUAL DESKTOPS
       ==================================== */

    const DESKS = 3;

    let currentDesk = 0;

    const switcher = document.createElement("div");

    switcher.id = "vd-switch";

    switcher.setAttribute("role", "group");

    switcher.setAttribute("aria-label", "Virtual desktops");

    for (let i = 0; i < DESKS; i++) {

        const button = document.createElement("button");

        button.textContent = String(i + 1);

        button.title = `Desktop ${i + 1} (Ctrl+Alt+${i + 1})`;

        button.addEventListener("click", () => switchDesktop(i));

        switcher.appendChild(button);

    }

    taskbar?.insertBefore(switcher, document.getElementById("show-desktop"));

    function paintSwitcher() {

        [...switcher.children].forEach((button, i) => {

            button.classList.toggle("on", i === currentDesk);

            const count = Object.values(applications).filter(app => app.isOpen && (app.vd ?? 0) === i).length;

            button.dataset.count = count || "";

        });

    }

    function applyDesk(direction = 0) {

        Object.values(applications).forEach(app => {

            const hide = app.isOpen && (app.vd ?? 0) !== currentDesk;

            const wasHidden = app.window.classList.contains("vd-hidden");

            app.window.classList.toggle("vd-hidden", hide);

            app.task?.classList.toggle("vd-hidden", hide);

            if (!hide && wasHidden && direction && !reduced.matches) {

                app.window.classList.remove("vd-in-left", "vd-in-right");

                void app.window.offsetWidth;

                app.window.classList.add(direction > 0 ? "vd-in-right" : "vd-in-left");

                setTimeout(() => app.window.classList.remove("vd-in-left", "vd-in-right"), 420);

            }

        });

        paintSwitcher();

    }

    function switchDesktop(index) {

        if (index === currentDesk || index < 0 || index >= DESKS) return;

        const direction = index > currentDesk ? 1 : -1;

        currentDesk = index;

        applyDesk(direction);

        window.aeroSound?.play?.("whoosh");

        window.dispatchEvent(new CustomEvent("aero:desktop-switch", { detail: index }));

    }

    // Windows opened on a desktop belong to it; reopening one pulls it here

    const baseOpen = openApplication;

    openApplication = function (appID) {

        const app = applications[appID];

        if (app) {

            const wasOpen = app.isOpen && app.window.style.display === "flex";

            if (!wasOpen || (app.vd ?? 0) !== currentDesk) app.vd = currentDesk;

            app.window.classList.remove("vd-hidden");

            app.task?.classList.remove("vd-hidden");

        }

        baseOpen(appID);

        paintSwitcher();

    };

    ["aero:window-close", "aero:window-minimise"].forEach(type => window.addEventListener(type, () => setTimeout(paintSwitcher, 400)));

    window.addEventListener("aero:window-open", () => setTimeout(paintSwitcher, 50));

    document.addEventListener("keydown", event => {

        if (!(event.ctrlKey && event.altKey)) return;

        const n = Number(event.key);

        if (n >= 1 && n <= DESKS) {

            event.preventDefault();

            switchDesktop(n - 1);

        }

        // Ctrl+Alt+Shift+digit moves the active window (shifted digits arrive as symbols)

        const shifted = { "!": 1, "@": 2, "#": 3 }[event.key];

        if (shifted) {

            event.preventDefault();

            const active = Object.values(applications).find(app => app.window.classList.contains("is-active") && app.isOpen);

            if (active) { active.vd = shifted - 1; applyDesk(shifted - 1 > currentDesk ? 1 : -1); window.aeroNotify?.("Virtual desktops", `Moved to desktop ${shifted}.`); }

        }

        if (event.key === "ArrowRight") { event.preventDefault(); switchDesktop(Math.min(DESKS - 1, currentDesk + 1)); }
        if (event.key === "ArrowLeft") { event.preventDefault(); switchDesktop(Math.max(0, currentDesk - 1)); }

    });

    window.aeroDesktops = { switchTo: switchDesktop, current: () => currentDesk, count: () => DESKS, of: id => applications[id]?.vd ?? 0, move(id, desk) { const app = applications[id]; if (!app || desk < 0 || desk >= DESKS) return false; app.vd = desk; applyDesk(0); paintSwitcher(); return true; } };

    paintSwitcher();

    /* ====================================
       WINDOW FRAMES TINTED BY THE WALLPAPER BEHIND THEM
       ==================================== */

    const sampler = document.createElement("canvas");

    const SW = 48;
    const SH = 27;

    sampler.width = SW;
    sampler.height = SH;

    const sctx = sampler.getContext("2d", { willReadFrequently: true });

    let sampled = false;

    function loadWallpaperSample() {

        const layer = document.getElementById("wallpaper-layer");

        const match = (layer?.style.backgroundImage || 'url("assets/wallpapers/default.webp")').match(/url\(["']?(.*?)["']?\)/);

        if (!match) return;

        const image = new Image();

        image.onload = () => {

            try {

                sctx.drawImage(image, 0, 0, SW, SH);

                sctx.getImageData(0, 0, 1, 1);

                sampled = true;

                tintAll();

            } catch { sampled = false; }

        };

        image.src = match[1];

    }

    function tintFor(el) {

        if (!sampled) return null;

        const rect = el.getBoundingClientRect();

        if (!rect.width) return null;

        const x0 = Math.max(0, Math.floor(rect.left / innerWidth * SW));
        const x1 = Math.min(SW, Math.max(x0 + 1, Math.ceil(rect.right / innerWidth * SW)));
        const y0 = Math.max(0, Math.floor(rect.top / innerHeight * SH));
        const y1 = Math.min(SH, Math.max(y0 + 1, Math.ceil(rect.bottom / innerHeight * SH)));

        const data = sctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;

        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;

        for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }

        r /= count; g /= count; b /= count;

        // Lift towards a pastel so text stays readable

        const lift = 0.35;

        return `rgba(${Math.round(r + (255 - r) * lift)}, ${Math.round(g + (255 - g) * lift)}, ${Math.round(b + (255 - b) * lift)}, 0.30)`;

    }

    function tintWindow(app) {

        if (app.window.style.display !== "flex") return;

        const tint = tintFor(app.window);

        if (tint) app.window.style.setProperty("--win-tint", tint);

    }

    function tintAll() { Object.values(applications).forEach(tintWindow); }

    const wallLayer = document.getElementById("wallpaper-layer");

    if (wallLayer) new MutationObserver(loadWallpaperSample).observe(wallLayer, { attributes: true, attributeFilter: ["style"] });

    setTimeout(loadWallpaperSample, 600);

    window.addEventListener("aero:window-open", event => setTimeout(() => { const app = applications[event.detail]; if (app) tintWindow(app); }, 60));

    document.addEventListener("pointerup", () => setTimeout(tintAll, 40));

    window.addEventListener("resize", () => setTimeout(tintAll, 120));

    /* ====================================
       PARALLAX WALLPAPER
       ==================================== */

    let parFrame = 0;
    let parX = 0;
    let parY = 0;

    function paintParallax() {

        parFrame = 0;

        root.style.setProperty("--par-x", `${parX.toFixed(1)}px`);
        root.style.setProperty("--par-y", `${parY.toFixed(1)}px`);

    }

    function parallaxOn() { return settings().parallax !== false && !reduced.matches; }

    document.addEventListener("pointermove", event => {

        if (!parallaxOn() || event.pointerType === "touch") return;

        parX = -(event.clientX / innerWidth - 0.5) * 22;
        parY = -(event.clientY / innerHeight - 0.5) * 14;

        if (!parFrame) parFrame = requestAnimationFrame(paintParallax);

    }, { passive: true });

    window.addEventListener("deviceorientation", event => {

        if (!parallaxOn() || event.gamma == null) return;

        parX = -Math.max(-1, Math.min(1, event.gamma / 30)) * 11;
        parY = -Math.max(-1, Math.min(1, (event.beta - 45) / 30)) * 7;

        if (!parFrame) parFrame = requestAnimationFrame(paintParallax);

    }, { passive: true });

    /* ====================================
       ORB RIPPLES + START BURST
       ==================================== */

    document.querySelectorAll("#boot-screen .aero-orb, #shutdown-screen .aero-orb, #welcome-screen .welcome-orb").forEach(orb => {

        for (let i = 0; i < 3; i++) {

            const ring = document.createElement("i");

            ring.className = "orb-ripple";

            ring.style.animationDelay = `${i * 0.9}s`;

            orb.appendChild(ring);

        }

    });

    document.getElementById("start-button")?.addEventListener("click", () => {

        const rect = document.getElementById("start-button").getBoundingClientRect();

        window.aeroFX?.burst?.(rect.left + rect.width / 2, rect.top + rect.height / 2, 7);

    });

    /* ====================================
       SHARE LINKS
       ==================================== */

    const WALLS = {
        paradise: "default", aqua: "american-aqua", grass: "green-grass", fish: "fish-family",
        sunset: "sunset-meadow", night: "night-bay", sakura: "sakura-sky", winter: "winter-glass", deep: "deep-aqua", cyberpunk: "cyberpunk", vaporwave: "vaporwave"
    };

    const THEMES = ["aqua", "meadow", "sunset", "night", "sakura", "winter", "cyberpunk", "vaporwave"];

    function shareLink() {

        const s = settings();

        const params = new URLSearchParams();

        if (THEMES.includes(s.theme)) params.set("theme", s.theme);

        const file = String(s.wallpaper || "").match(/wallpapers\/([\w-]+)\.webp$/)?.[1];

        const key = Object.keys(WALLS).find(name => WALLS[name] === file);

        if (key) params.set("wall", key);

        return `${location.origin}${location.pathname}${params.toString() ? "?" + params : ""}`;

    }

    function applyShared() {

        const params = new URLSearchParams(location.search);

        const theme = params.get("theme");

        const wall = params.get("wall");

        const patch = {};

        if (THEMES.includes(theme)) patch.theme = theme;

        if (wall && WALLS[wall]) patch.wallpaper = `assets/wallpapers/${WALLS[wall]}.webp`;

        if (!Object.keys(patch).length) return;

        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings(), ...patch })); } catch { /* ignore */ }

        params.delete("theme");
        params.delete("wall");

        history.replaceState(null, "", `${location.pathname}${params.toString() ? "?" + params : ""}`);

        // Reload once so every layer starts from the shared look

        location.reload();

    }

    window.aeroShare = {
        link: shareLink,
        copy() {

            const url = shareLink();

            const done = () => window.aeroNotify?.("Link copied", "Anyone who opens it gets your theme and wallpaper.");

            if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => window.prompt("Copy this link:", url));
            else window.prompt("Copy this link:", url);

            return url;

        }
    };

    applyShared();

})();
