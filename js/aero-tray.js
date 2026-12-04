/* ========================================
   AERO OS - TRAY + KEYBOARD LAYER (v2.4)
   - Clock and calendar flyout
   - Notification centre (history, clear, do not disturb)
   - Run box (Win+R / Ctrl+Alt+R)
   - F1 shortcut sheet, arrow-key menu navigation
   - Accessibility modes, backup and restore
   ======================================== */

(() => {

    "use strict";

    const root = document.documentElement;
    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");
    const tray = document.getElementById("system-tray");

    if (!desktop || !taskbar) return;

    const SETTINGS_KEY = "aeroSystemSettingsV1";
    const NOTIF_KEY = "aeroNotifHistoryV1";
    const RUN_KEY = "aeroRunHistoryV1";

    const readJSON = (key, fallback) => {

        try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
        catch { return fallback; }

    };

    const writeJSON = (key, value) => {

        try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }

    };

    const settings = () => readJSON(SETTINGS_KEY, {}) || {};

    const p2 = n => String(n).padStart(2, "0");

    /* ====================================
       ACCESSIBILITY MODES
       ==================================== */

    function applyA11y() {

        const s = settings();

        const flags = [];

        if (s.highContrast) flags.push("contrast");
        if (s.largeText) flags.push("large");
        if (s.reduceGlass) flags.push("flat");

        root.dataset.a11y = flags.join(" ");

        if (s.reduceGlass) window.aeroFX?.setQuality?.("low");

    }

    window.addEventListener("storage", event => { if (event.key === SETTINGS_KEY) applyA11y(); });

    applyA11y();

    /* ====================================
       FLYOUT SHELL
       ==================================== */

    function makeFlyout(id) {

        const el = document.createElement("div");

        el.id = id;

        el.className = "tray-flyout";

        el.hidden = true;

        document.body.appendChild(el);

        return el;

    }

    const flyouts = [];

    function closeFlyouts(except) {

        flyouts.forEach(flyout => { if (flyout !== except) flyout.hidden = true; });

    }

    function place(flyout, anchor) {

        const rect = anchor.getBoundingClientRect();

        flyout.hidden = false;

        const width = flyout.offsetWidth;

        flyout.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))}px`;

        flyout.style.bottom = `${innerHeight - rect.top + 10}px`;

    }

    document.addEventListener("pointerdown", event => {

        if (event.target.closest(".tray-flyout, #system-tray, #bell-button")) return;

        closeFlyouts();

    }, true);

    document.addEventListener("keydown", event => { if (event.key === "Escape") closeFlyouts(); });

    /* ====================================
       CLOCK + CALENDAR FLYOUT
       ==================================== */

    const clockFly = makeFlyout("clock-flyout");

    flyouts.push(clockFly);

    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();

    function clockSVG(now) {

        const h = now.getHours() % 12;
        const m = now.getMinutes();
        const s = now.getSeconds();

        const rot = (deg, len, width, colour) => `<line x1="60" y1="66" x2="60" y2="${60 - len}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" transform="rotate(${deg} 60 60)"/>`;

        let ticks = "";

        for (let i = 0; i < 12; i++) ticks += `<line x1="60" y1="10" x2="60" y2="${i % 3 ? 15 : 19}" stroke="#1d5b82" stroke-width="${i % 3 ? 2 : 3.5}" transform="rotate(${i * 30} 60 60)"/>`;

        return `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
            <defs><radialGradient id="cf" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#d7effc"/><stop offset="1" stop-color="#8cc9ea"/></radialGradient></defs>
            <circle cx="60" cy="60" r="56" fill="url(#cf)" stroke="#fff" stroke-width="3"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(40,110,160,.45)"/>
            ${ticks}${rot((h + m / 60) * 30, 30, 4.5, "#123f5c")}${rot((m + s / 60) * 6, 44, 3, "#1d5b82")}${rot(s * 6, 48, 1.4, "#e0452f")}
            <circle cx="60" cy="60" r="3.5" fill="#e0452f"/></svg>`;

    }

    function renderClock() {

        if (clockFly.hidden) return;

        const now = new Date();

        const s = settings();

        const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: s.clockFormat === "12" });

        const title = new Date(viewYear, viewMonth, 1).toLocaleDateString([], { month: "long", year: "numeric" });

        const first = new Date(viewYear, viewMonth, 1);

        const offset = (first.getDay() + 6) % 7;

        const days = new Date(viewYear, viewMonth + 1, 0).getDate();

        let cells = "";

        for (let i = 0; i < offset; i++) cells += "<i></i>";

        for (let d = 1; d <= days; d++) {

            const today = d === now.getDate() && viewMonth === now.getMonth() && viewYear === now.getFullYear();

            cells += `<b class="${today ? "today" : ""}">${d}</b>`;

        }

        clockFly.innerHTML = `
            <div class="cf-top">${clockSVG(now)}<div><div class="cf-time">${time}</div><div class="cf-date">${now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div></div></div>
            <div class="cf-nav"><button data-m="-1" aria-label="Previous month">‹</button><strong>${title}</strong><button data-m="1" aria-label="Next month">›</button></div>
            <div class="cf-grid"><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>${cells}</div>
            <button class="cf-link" data-settings="datetime">Change date and time settings…</button>`;

    }

    clockFly.addEventListener("click", event => {

        const step = event.target.closest("[data-m]");

        if (step) {

            viewMonth += Number(step.dataset.m);

            if (viewMonth < 0) { viewMonth = 11; viewYear--; }
            if (viewMonth > 11) { viewMonth = 0; viewYear++; }

            renderClock();

            return;

        }

        if (event.target.closest("[data-settings]")) {

            closeFlyouts();

            window.aeroGlam?.openSettingsPage("datetime");

        }

    });

    tray?.addEventListener("click", () => {

        if (!clockFly.hidden) { clockFly.hidden = true; return; }

        closeFlyouts(clockFly);

        viewYear = new Date().getFullYear();
        viewMonth = new Date().getMonth();

        clockFly.hidden = false;

        renderClock();

        place(clockFly, tray);

    });

    setInterval(renderClock, 1000);

    /* ====================================
       NOTIFICATION CENTRE
       ==================================== */

    const bell = document.createElement("button");

    bell.id = "bell-button";

    bell.title = "Notifications";

    bell.setAttribute("aria-label", "Notifications");

    bell.innerHTML = '🔔<i class="badge" hidden>0</i>';

    taskbar.insertBefore(bell, tray);

    const centre = makeFlyout("notif-centre");

    flyouts.push(centre);

    let history = readJSON(NOTIF_KEY, []) || [];

    let unread = 0;
    const collapsedGroups = new Set();

    let quiet = !!settings().doNotDisturb;

    function paintBell() {

        const badge = bell.querySelector(".badge");

        badge.hidden = !unread;

        badge.textContent = unread > 9 ? "9+" : String(unread);

        bell.classList.toggle("quiet", quiet);

    }

    function renderCentre() {

        centre.innerHTML = `
            <div class="nc-head"><strong>Notifications</strong>
                <label class="nc-dnd"><input type="checkbox" ${quiet ? "checked" : ""}> Do not disturb</label>
                <button class="nc-clear">Clear all</button></div>
            <div class="nc-list"></div>`;

        const list = centre.querySelector(".nc-list");

        if (!history.length) {

            const empty = document.createElement("div");

            empty.className = "nc-empty";

            empty.textContent = "No new notifications.";

            list.appendChild(empty);

        }

        const groups = new Map();
        history.forEach((item, idx) => { const k = item.title; if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ item, idx }); });
        groups.forEach((rows, title) => {
            const grp = document.createElement("div"); grp.className = "nc-group";
            const collapsed = collapsedGroups.has(title);
            const head = document.createElement("button"); head.className = "nc-ghead"; head.dataset.group = title;
            head.innerHTML = `<span class="nc-orb">${title.trim().charAt(0).toUpperCase() || "A"}</span><b></b><em>${rows.length}</em><i>${collapsed ? "▸" : "▾"}</i>`;
            head.querySelector("b").textContent = title; grp.appendChild(head);
            if (!collapsed) rows.forEach(({ item, idx }) => {
                const row = document.createElement("div"); row.className = "nc-item";
                const when = new Date(item.t);
                row.innerHTML = `<div><p></p><small></small><div class="nc-actions"><button data-act="open" data-i="${idx}">Open</button><button data-act="snooze" data-i="${idx}">Snooze 5 min</button><button data-act="dismiss" data-i="${idx}">Dismiss</button></div></div>`;
                row.querySelector("p").textContent = item.text;
                row.querySelector("small").textContent = `${p2(when.getHours())}:${p2(when.getMinutes())}`;
                grp.appendChild(row);
            });
            list.appendChild(grp);
        });

    }

    centre.addEventListener("click", event => {

        if (event.target.closest(".nc-clear")) { history = []; writeJSON(NOTIF_KEY, history); renderCentre(); return; }
        const gh = event.target.closest(".nc-ghead");
        if (gh) { const k = gh.dataset.group; collapsedGroups.has(k) ? collapsedGroups.delete(k) : collapsedGroups.add(k); renderCentre(); return; }
        const ab = event.target.closest("[data-act]");
        if (ab) {
            const item = history[+ab.dataset.i]; if (!item) return;
            if (ab.dataset.act === "dismiss") { history.splice(+ab.dataset.i, 1); writeJSON(NOTIF_KEY, history); renderCentre(); }
            else if (ab.dataset.act === "snooze") { const { title, text } = item; history.splice(+ab.dataset.i, 1); writeJSON(NOTIF_KEY, history); renderCentre(); setTimeout(() => window.aeroNotify?.(title, text), 5 * 60 * 1000); window.aeroNotify?.("Snoozed", "I'll remind you again in 5 minutes."); }
            else { const id = window.aeroApps?.resolve?.(item.title) || window.aeroApps?.resolve?.(String(item.title).split(" ")[0]); if (id) window.openApplication?.(id); centre.hidden = true; }
        }

    });

    centre.addEventListener("change", event => {

        if (event.target.matches(".nc-dnd input")) {

            quiet = event.target.checked;

            try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings(), doNotDisturb: quiet })); } catch { /* ignore */ }

            paintBell();

        }

    });

    bell.addEventListener("click", () => {

        if (!centre.hidden) { centre.hidden = true; return; }

        closeFlyouts(centre);

        unread = 0;

        paintBell();

        renderCentre();

        place(centre, bell);

    });

    function record(title, text) {

        history.unshift({ title: String(title), text: String(text), t: Date.now() });

        history = history.slice(0, 40);

        writeJSON(NOTIF_KEY, history);

        if (centre.hidden) { unread++; paintBell(); } else renderCentre();

    }

    // script.js publishes aeroNotify after this file loads on some paths, so wrap whenever it appears

    function wrapNotify() {

        const base = window.aeroNotify;

        if (typeof base !== "function" || base.aeroWrapped) return typeof base === "function";

        const wrapped = (title, text) => {

            record(title, text);

            if (!quiet && !window.__aeroFocusOn) base(title, text);

        };

        wrapped.aeroWrapped = true;

        window.aeroNotify = wrapped;

        return true;

    }

    if (!wrapNotify()) {

        let tries = 0;

        const timer = setInterval(() => { if (wrapNotify() || ++tries > 100) clearInterval(timer); }, 100);

    }

    paintBell();

    /* ====================================
       RUN BOX
       ==================================== */

    const run = document.createElement("form");

    run.id = "run-box";

    run.hidden = true;

    run.innerHTML = `
        <div class="rb-head"><span>🏃</span><strong>Run</strong></div>
        <p>Type the name of a program, an aero:// address, or a command such as lock.</p>
        <input type="text" id="run-input" list="run-suggest" autocomplete="off" spellcheck="false" aria-label="Open">
        <datalist id="run-suggest"></datalist>
        <div class="rb-msg" aria-live="polite"></div>
        <div class="rb-buttons"><button type="submit" class="rb-ok">OK</button><button type="button" class="rb-cancel">Cancel</button></div>`;

    document.body.appendChild(run);

    const runInput = run.querySelector("#run-input");

    const runMsg = run.querySelector(".rb-msg");

    let runHistory = readJSON(RUN_KEY, []) || [];

    let runIndex = 0;

    function fillSuggestions() {

        const names = ["snip", "bootlog", "notepad", "explorer", "media", "net", "settings", "terminal", "taskmgr", "paint", "photos", "games", "clock", "mail", "calc", "todo", "recorder", "chat", "snip", "aero://music", "aero://paint", "aero://calculator", "aero://todo", "aero://pixels", "lock", "restart", "shutdown", "help"];

        run.querySelector("#run-suggest").innerHTML = [...new Set([...runHistory, ...names])].map(name => `<option value="${name.replace(/"/g, "")}">`).join("");

    }

    function openRun() {

        if (desktop.inert) return;

        closeFlyouts();

        runMsg.textContent = "";

        runInput.value = "";

        runIndex = runHistory.length;

        fillSuggestions();

        run.hidden = false;

        setTimeout(() => runInput.focus(), 30);

    }

    function closeRun() { run.hidden = true; }

    function fail(message) {

        runMsg.textContent = message;

        runInput.classList.remove("wrong");

        void runInput.offsetWidth;

        runInput.classList.add("wrong");

        window.aeroSound?.play?.("error");

    }

    function execute(text) {

        const t = text.trim();

        const l = t.toLowerCase();

        if (!t) return false;

        if (l === "help" || l === "?") { runMsg.textContent = "Try: notepad, paint, games, clock, terminal, taskmgr, aero://music, lock, theme sakura"; return false; }

        if (l === "snip" || l === "screenshot") { closeRun(); setTimeout(() => window.aeroSnip?.take(), 250); return true; }

        if (["lock", "restart", "shutdown"].includes(l)) { closeRun(); window.aeroSystem?.[l]?.(); return true; }

        if (/^theme\s+\w+$/.test(l)) {

            const name = l.split(/\s+/)[1];

            if (!["aqua", "meadow", "sunset", "night", "sakura", "winter", "cyberpunk", "vaporwave"].includes(name)) { fail("Themes: aqua, meadow, sunset, night, sakura, winter, cyberpunk, vaporwave."); return false; }

            try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings(), theme: name })); } catch { /* ignore */ }

            window.dispatchEvent(new StorageEvent("storage", { key: SETTINGS_KEY }));

            closeRun();

            return true;

        }

        if (/^aero:\/\//.test(l)) {

            closeRun();

            window.aeroApps?.callFrame("aero-net", win => typeof win.navigateTo === "function" ? (win.navigateTo(l, true), true) : false);

            return true;

        }

        if (window.aeroRunExtra?.(l)) { closeRun(); return true; }

        const id = window.aeroApps?.resolve(l);

        if (id) { closeRun(); window.aeroApps.open(id); return true; }

        fail(`Aero cannot find '${t}'. Check the name and try again.`);

        return false;

    }

    run.addEventListener("submit", event => {

        event.preventDefault();

        const text = runInput.value;

        if (execute(text) && text.trim()) {

            runHistory = [text.trim(), ...runHistory.filter(item => item !== text.trim())].slice(0, 12);

            writeJSON(RUN_KEY, runHistory);

        }

    });

    run.querySelector(".rb-cancel").addEventListener("click", closeRun);

    runInput.addEventListener("keydown", event => {

        if (event.key === "Escape") closeRun();

        if (event.key === "ArrowUp" && runIndex > 0) { runInput.value = runHistory[--runIndex] || ""; event.preventDefault(); }

        if (event.key === "ArrowDown") { runInput.value = runIndex < runHistory.length - 1 ? runHistory[++runIndex] : ((runIndex = runHistory.length), ""); event.preventDefault(); }

        event.stopPropagation();

    });

    document.addEventListener("keydown", event => {

        if (event.key.toLowerCase() === "r" && (event.metaKey || (event.ctrlKey && event.altKey))) {

            event.preventDefault();

            run.hidden ? openRun() : closeRun();

        }

        if (event.key === "Escape" && !run.hidden) closeRun();

    });

    // A "Run..." link in the Start menu

    const rightColumn = document.querySelector("#start-menu .sm-right");

    if (rightColumn) {

        const link = document.createElement("button");

        link.className = "sm-link";

        link.textContent = "Run…";

        link.addEventListener("click", () => { document.getElementById("start-menu").style.display = "none"; setTimeout(openRun, 80); });

        rightColumn.insertBefore(link, rightColumn.querySelector(".start-power-controls"));

    }

    window.aeroRun = { open: openRun, execute };

    // A closed or minimised app keeps keyboard focus inside its hidden frame; take it back so shortcuts work

    ["aero:window-close", "aero:window-minimise"].forEach(type => window.addEventListener(type, () => {

        setTimeout(() => { if (document.activeElement?.tagName === "IFRAME") { document.activeElement.blur(); window.focus(); } }, 50);

    }));

    /* ====================================
       TASK MANAGER SHORTCUT + F1 SHEET
       ==================================== */

    document.addEventListener("keydown", event => {

        if (event.ctrlKey && event.shiftKey && event.key === "Escape") {

            event.preventDefault();

            if (!desktop.inert) window.aeroApps?.open("taskmgr");

        }

    });

    const sheet = document.createElement("div");

    sheet.id = "shortcut-sheet";

    sheet.hidden = true;

    sheet.setAttribute("role", "dialog");

    sheet.setAttribute("aria-label", "Keyboard shortcuts");

    const SHORTCUTS = [
        ["Windows", [["Alt+Tab / Flip 3D", "Switch windows"], ["Ctrl+Alt+← →", "Snap left or right"], ["Ctrl+Alt+↑ ↓", "Maximise or restore"], ["Shake a window", "Minimise the others"], ["Win+D", "Show the desktop"]]],
        ["System", [["Ctrl+Alt+R or Win+R", "Run box"], ["Ctrl+Shift+Esc", "Task Manager"], ["Alt+L or Win+L", "Lock"], ["Ctrl+Alt+1 2 3", "Virtual desktops"], ["F1", "This sheet"]]],
        ["Apps", [["Ctrl+T / Ctrl+W", "New or close tab in Aero Net"], ["Alt+1 to 5", "Open an app"], ["↑ ↓ then Enter", "Move through menus"], ["Type “bloop”", "Summon the mascot"]]]
    ];

    sheet.innerHTML = `<div class="ss-box"><h2>Keyboard shortcuts</h2><div class="ss-cols">${SHORTCUTS.map(([title, rows]) => `<div><h3>${title}</h3>${rows.map(([keys, what]) => `<p><kbd>${keys}</kbd><span>${what}</span></p>`).join("")}</div>`).join("")}</div><p class="ss-foot">Press F1 or Esc to close</p></div>`;

    document.body.appendChild(sheet);

    function toggleSheet(force) {

        const show = force ?? sheet.hidden;

        sheet.hidden = !show;

    }

    sheet.addEventListener("pointerdown", event => { if (event.target === sheet) toggleSheet(false); });

    document.addEventListener("keydown", event => {

        if (event.key === "F1") { event.preventDefault(); if (!desktop.inert) toggleSheet(); }

        if (event.key === "Escape" && !sheet.hidden) toggleSheet(false);

    });

    window.aeroShortcuts = { toggle: toggleSheet };

    /* ====================================
       ARROW-KEY NAVIGATION IN MENUS
       ==================================== */

    const MENUS = ["#start-menu .sm-left", "#desktop-menu", "#jump-list", "#icon-menu", "#notif-centre .nc-head"];

    function focusables(container) {

        return [...container.querySelectorAll("button, input[type=search]")].filter(el => !el.hidden && !el.disabled && el.offsetParent !== null);

    }

    document.addEventListener("keydown", event => {

        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

        const container = MENUS.map(selector => document.querySelector(selector)).find(el => el && el.contains(document.activeElement) && !el.closest("[hidden]"));

        if (!container) {

            // Start menu open with nothing focused: ArrowDown enters it

            const start = document.getElementById("start-menu");

            if (start && start.style.display === "block" && !start.contains(document.activeElement) && event.key === "ArrowDown") {

                event.preventDefault();

                focusables(start.querySelector(".sm-left"))[0]?.focus();

            }

            return;

        }

        const list = focusables(container);

        const index = list.indexOf(document.activeElement);

        if (index < 0) return;

        event.preventDefault();

        const next = event.key === "ArrowDown" ? (index + 1) % list.length : (index - 1 + list.length) % list.length;

        list[next].focus();

    });

    // Focus the first item when the context menus open

    ["#desktop-menu", "#jump-list", "#icon-menu"].forEach(selector => {

        const menu = document.querySelector(selector);

        if (!menu) return;

        new MutationObserver(() => { if (!menu.hidden) setTimeout(() => focusables(menu)[0]?.focus({ preventScroll: true }), 40); }).observe(menu, { attributes: true, attributeFilter: ["hidden"] });

    });

    /* ====================================
       BACKUP AND RESTORE
       ==================================== */

    function exportBackup() {

        const data = {};

        const keys = window.__aeroProfile ? window.__aeroProfile.keys() : Object.keys(localStorage);

        keys.forEach(key => { if (key && key.startsWith("aero") && key !== "aeroActiveProfile" && key !== "aeroProfileList") data[key] = localStorage.getItem(key); });

        const blob = new Blob([JSON.stringify({ app: "AERO OS", version: 2, date: new Date().toISOString(), data })], { type: "application/json" });

        const link = document.createElement("a");

        link.href = URL.createObjectURL(blob);

        link.download = `aero-os-backup-${new Date().toISOString().slice(0, 10)}.json`;

        link.click();

        setTimeout(() => URL.revokeObjectURL(link.href), 4000);

        window.aeroNotify?.("Backup saved", `${Object.keys(data).length} items saved to a file.`);

    }

    async function importBackup(file) {

        try {

            if (!file || file.size > 25 * 1024 * 1024) throw new Error("too big");

            const parsed = JSON.parse(await file.text());

            if (!parsed || parsed.app !== "AERO OS" || typeof parsed.data !== "object") throw new Error("not a backup");

            const allowed = await (window.aeroUAC ? window.aeroUAC.ask({ program: "AERO Backup", text: "Restoring replaces your desktop, files, notes and settings with this backup. Continue?", yes: "Restore", no: "Cancel" }) : true);

            if (!allowed) return false;

            let count = 0;

            Object.entries(parsed.data).forEach(([key, value]) => {

                if (/^aero[A-Za-z0-9]*V?\d*$/.test(key) && typeof value === "string") { localStorage.setItem(key, value); count++; }

            });

            window.aeroNotify?.("Backup restored", `${count} items restored. Reloading...`);

            setTimeout(() => location.reload(), 1200);

            return true;

        } catch {

            window.aeroNotify?.("Restore failed", "That file is not a valid AERO OS backup.");

            return false;

        }

    }

    window.aeroBackup = { export: exportBackup, import: importBackup };

})();
