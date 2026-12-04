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
        document.documentElement.dataset.uifont = s.uiFont || "segoe";
        document.documentElement.dataset.density = s.uiDensity || "cozy";
        document.documentElement.dataset.lightapps = s.lightApps === false ? "off" : "on";
    }
    addEventListener("storage", e => { if (e.key === KEY) apply(); });
    apply();
})();


// v2.8 soft glass: shared tokens + material for every app page
(() => {
    const me = document.currentScript && document.currentScript.src;
    if (!me) return;
    const NEW = /\/apps\/(studio|draw|maps|vault|terrarium|pixel|focus|mindmap|codelab|synth|blocks|photolab|beats|notesplus|planner|peers|ide|playground|arcade2|widgets|themes|aeroweb|wxstudio|photobooth|paintplus|calcplus|flashcards|sysmon|aquagames|boardgames|garden|wallmaker|backup|trophies|chimelab)\//;
    const name = (location.pathname.match(/\/apps\/([^/]+)\//) || [])[1] || "";
    document.documentElement.dataset.gapp = (NEW.test(location.pathname) ? "new " : "") + name;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = me.replace(/js\/app-base\.js(\?.*)?$/, "css/glass-app.css");
    document.head.appendChild(link);
    const m = document.createElement("link");
    m.rel = "stylesheet"; m.media = "(max-width: 700px)";
    m.href = me.replace(/js\/app-base\.js(\?.*)?$/, "css/app-mobile.css");
    document.head.appendChild(m);
    const lt = document.createElement("link");
    lt.rel = "stylesheet"; lt.href = me.replace(/js\/app-base\.js(\?.*)?$/, "css/app-light.css");
    document.head.appendChild(lt);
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

// v2.6.5: draw a small picture of this app for the taskbar preview and window switcher
(() => {
    if (parent === window) return;
    const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    function cssText() {
        let out = "";
        for (const sheet of document.styleSheets) { try { for (const rule of sheet.cssRules) out += rule.cssText + "\n"; } catch { /* cross-origin sheet */ } }
        return out;
    }
    function snapshot(width) {
        return new Promise(resolve => {
            try {
                const W = Math.max(200, innerWidth), H = Math.max(150, innerHeight);
                const clone = document.documentElement.cloneNode(true);
                const live = document.documentElement.querySelectorAll("canvas"), copy = clone.querySelectorAll("canvas");
                copy.forEach((c, i) => { try { const img = document.createElement("img"); img.setAttribute("src", live[i].toDataURL("image/png")); img.setAttribute("style", `width:${live[i].clientWidth}px;height:${live[i].clientHeight}px;${c.getAttribute("style") || ""}`); c.replaceWith(img); } catch { /* tainted */ } });
                const liveF = document.querySelectorAll("input,textarea,select"), copyF = clone.querySelectorAll("input,textarea,select");
                copyF.forEach((f, i) => { const v = liveF[i].value; if (f.tagName === "TEXTAREA") f.textContent = v; else if (f.tagName === "SELECT") { [...f.options].forEach((o, j) => { if (j === liveF[i].selectedIndex) o.setAttribute("selected", ""); else o.removeAttribute("selected"); }); } else { f.setAttribute("value", v); if (liveF[i].checked) f.setAttribute("checked", ""); } });
                clone.querySelectorAll("script,iframe,link,audio,video").forEach(n => n.remove());
                const style = document.createElement("style"); style.textContent = cssText(); (clone.querySelector("head") || clone).appendChild(style);
                clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
                const xml = new XMLSerializer().serializeToString(clone);
                const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="100%" height="100%">${xml}</foreignObject></svg>`;
                const img = new Image();
                img.onload = () => { try { const c = document.createElement("canvas"); c.width = width; c.height = Math.round(width * H / W); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL("image/jpeg", 0.7)); } catch { resolve(null); } };
                img.onerror = () => resolve(null);
                img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
            } catch { resolve(null); }
        });
    }
    addEventListener("message", async e => {
        if (e.origin !== location.origin || e.data?.aero !== "snapshot-request") return;
        const url = await snapshot(Math.min(480, +e.data.width || 320));
        try { e.source.postMessage({ aero: "snapshot", id: e.data.id, url }, location.origin); } catch { /* gone */ }
    });
})();
/* clipboard history: tell the shell what was copied */
(() => {
    const grab = () => { try { const a = document.activeElement; let t = ""; if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA") && typeof a.selectionStart === "number") t = a.value.slice(a.selectionStart, a.selectionEnd); if (!t) t = String(getSelection()); if (t && t.trim()) parent.postMessage({ aero: "clip", text: t.slice(0, 2000) }, location.origin); } catch { /* ignore */ } };
    document.addEventListener("copy", grab, true); document.addEventListener("cut", grab, true);
})();


// v4.4: the green orb cursor inside every app page
(() => {
    const me = document.currentScript && document.currentScript.src; if (!me) return;
    const sc = document.createElement("script"); sc.src = me.replace(/app-base\.js(\?.*)?$/, "aero-cursor.js"); sc.defer = true; document.head.appendChild(sc);
})();
