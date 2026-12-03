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

// Language packs: load the shared translator next to this file
(() => {
    if (window.__aeroI18n) return;
    const me = document.currentScript && document.currentScript.src;
    if (!me) return;
    const tag = document.createElement("script");
    tag.src = me.replace(/app-base\.js(\?.*)?$/, "i18n.js");
    document.head.appendChild(tag);
})();

// v2.6: right-click menus drawn by the shell, wired per app
(() => {
    const path = location.pathname;
    if (parent === window) return;
    let seq = 0; const waiting = {};
    addEventListener("message", e => { if (e.origin === location.origin && e.data?.aero === "ctx-pick" && waiting[e.data.token]) { const f = waiting[e.data.token]; delete waiting[e.data.token]; f(e.data.id); } });
    function menu(e, items, onPick) {
        e.preventDefault(); const token = ++seq; waiting[token] = onPick;
        try { parent.postMessage({ aero: "ctx", x: e.clientX, y: e.clientY, items, token }, location.origin); } catch { /* standalone */ }
    }
    const btn = label => [...document.querySelectorAll("button")].find(b => b.textContent.trim().endsWith(label));
    const click = label => btn(label)?.click();
    const ready = fn => (document.readyState === "complete" ? fn() : addEventListener("load", fn));
    if (/\/notepad\//.test(path)) ready(() => {
        const ed = document.getElementById("editor"); if (!ed) return;
        ed.addEventListener("contextmenu", e => menu(e, [{ id: "cut", label: "Cut" }, { id: "copy", label: "Copy" }, { id: "paste", label: "Paste" }, { id: "all", label: "Select all" }, "-", { id: "find", label: "Find & Replace" }, { id: "save", label: "Save" }], id => {
            ed.focus();
            if (id === "cut") document.execCommand("cut"); else if (id === "copy") document.execCommand("copy");
            else if (id === "paste") navigator.clipboard?.readText?.().then(t => document.execCommand("insertText", false, t)).catch(() => {});
            else if (id === "all") ed.select(); else if (id === "find") document.getElementById("find-button")?.click(); else if (id === "save") document.getElementById("save-button")?.click();
        }));
    });
    if (/\/paint\//.test(path)) ready(() => {
        const board = document.getElementById("board"); if (!board) return;
        board.addEventListener("contextmenu", e => menu(e, [{ id: "undo", label: "Undo" }, { id: "layer", label: "New layer" }, "-", { id: "save", label: "Save to Pictures" }, { id: "png", label: "Download PNG" }], id => {
            ({ undo: "undo", layer: "add", save: "save", png: "png" }[id] && document.getElementById({ undo: "undo", layer: "add", save: "save", png: "png" }[id])?.click());
        }));
    });
    if (/\/explorer\//.test(path)) ready(() => {
        const grid = document.getElementById("file-grid") || document.querySelector(".file-grid") || document.querySelector("main"); if (!grid) return;
        document.addEventListener("contextmenu", e => {
            if (!e.target.closest("#file-grid, .file-grid, .file-area, main")) return;
            const item = e.target.closest("[data-file-id]");
            if (item) { item.click(); menu(e, [{ id: "open", label: "Open" }, "-", { id: "copy", label: "Copy" }, { id: "cut", label: "Cut" }, { id: "rename", label: "Rename" }, { id: "delete", label: "Delete" }], id => {
                if (id === "open") item.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); else if (id === "copy") click("Copy"); else if (id === "cut") click("Cut"); else if (id === "rename") document.getElementById("rename-file")?.click(); else if (id === "delete") document.getElementById("delete-file")?.click();
            }); }
            else menu(e, [{ id: "folder", label: "New folder" }, { id: "file", label: "New file" }, "-", { id: "paste", label: "Paste" }], id => {
                if (id === "folder") document.getElementById("new-folder")?.click(); else if (id === "file") document.getElementById("new-file")?.click(); else click("Paste");
            });
        });
    });
})();

// v2.6: shell hotkeys keep working while focus is inside an app window
(() => {
    if (parent === window) return;
    addEventListener("keydown", e => {
        if (e.isComposing || !(e.ctrlKey || e.altKey || e.metaKey || e.key === "F1")) return;
        let ok = false;
        try { ok = !!parent.aeroKeys?.handles?.(e); } catch { return; }
        if (!ok) return;
        const copy = new parent.KeyboardEvent("keydown", { key: e.key, code: e.code, ctrlKey: e.ctrlKey, altKey: e.altKey, shiftKey: e.shiftKey, metaKey: e.metaKey, bubbles: true, cancelable: true });
        parent.document.dispatchEvent(copy);
        if (copy.defaultPrevented) e.preventDefault();
    }, true);
})();
