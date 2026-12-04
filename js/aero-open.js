/* AERO OS v3.2 "open anything": one opener for files, folders, URLs and real files from your computer.
   - aeroOpen.file(f)    open an FS file in the right app (text/code -> Notepad, images -> Photos, audio, PDF, video, else Quick Look)
   - aeroOpen.url(u)     open a web address in Aero Browser 2
   - aeroOpen.real(File) import a file from your own computer (drop it on the desktop or use Open file...)
   Palette rows, Run words and drag-and-drop all go through here. */
(() => {
    "use strict";
    const FSK = "aeroFileSystemV1";
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
    const notify = (t, x) => window.aeroNotify?.(t, x);
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const ext = n => (String(n).match(/\.([a-z0-9]+)$/i) || [, ""])[1].toLowerCase();
    const TEXT = /^(txt|md|markdown|json|csv|tsv|log|js|mjs|ts|jsx|tsx|css|scss|html|htm|xml|yml|yaml|toml|ini|cfg|conf|py|rb|go|rs|java|c|h|cpp|hpp|cs|php|sh|bat|sql|svg|tex|rtf)$/;
    const IMG = /^(png|jpe?g|gif|webp|bmp|avif|ico)$/, AUD = /^(mp3|wav|ogg|oga|m4a|flac|aac|opus)$/, VID = /^(mp4|webm|mov|m4v|ogv)$/;
    const session = new Map();            // files too big to keep in localStorage, held for this session only
    const A = () => window.aeroApps;
    const fsAll = () => { A()?.ensureFS?.(); const v = read(FSK, []); return Array.isArray(v) ? v : []; };

    function kind(f) {
        const e = ext(f.name), c = String(f.content || "");
        if (f.type === "image" || IMG.test(e) || /^data:image\//.test(c)) return "image";
        if (f.type === "audio" || AUD.test(e) || /^data:audio\//.test(c)) return "audio";
        if (VID.test(e) || /^data:video\//.test(c)) return "video";
        if (e === "pdf" || /^data:application\/pdf/.test(c)) return "pdf";
        if (f.type === "folder" || f.type === "drive") return "folder";
        if (f.type === "text" || TEXT.test(e) || !/^data:/.test(c)) return "text";
        return "other";
    }

    function file(f) {
        if (!f) return false;
        const k = kind(f);
        if (k === "folder") { A()?.open("explorer"); return true; }
        if (k === "image") { A()?.open("photos", { fileId: f.id }); return true; }
        if (k === "audio") { A()?.open("media-player", { fileId: f.id }); return true; }
        if (k === "pdf") { A()?.open("viewer", { fileId: f.id }); return true; }
        if (k === "text") { A()?.open("notepad", { fileId: f.id }); return true; }
        return !!window.aeroQuickLook?.open(f);
    }

    const isUrl = s => /^(https?:\/\/|aero:\/\/)\S+$/i.test(s) || /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|io|dev|app|co|uk|edu|gov|info|me|tv|gg|ai|xyz)(\/\S*)?$/i.test(s);
    function url(u) {
        u = String(u).trim(); if (!isUrl(u)) return false;
        if (!/^(https?|aero):\/\//i.test(u)) u = "https://" + u;
        A()?.open("aeroweb");
        let tries = 0;
        const go = () => { const w = document.getElementById("aeroweb-browser")?.contentWindow; if (w?.__web) { w.__web.newTab(u); return; } if (++tries < 40) setTimeout(go, 150); };
        go(); return true;
    }

    function addToFS(name, content, type, parent) {
        const all = fsAll(), f = { id: "up" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, type, parent, content };
        all.push(f);
        try { localStorage.setItem(FSK, JSON.stringify(all)); A()?.refreshExplorer?.(); return f; } catch { return null; }
    }
    function readAs(file, asText) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; asText ? r.readAsText(file) : r.readAsDataURL(file); }); }

    async function real(file0) {
        const name = file0.name || "file", e = ext(name), mime = file0.type || "";
        const k = IMG.test(e) || /^image\//.test(mime) ? "image" : AUD.test(e) || /^audio\//.test(mime) ? "audio" : VID.test(e) || /^video\//.test(mime) ? "video" : e === "pdf" ? "pdf" : TEXT.test(e) || /^text\//.test(mime) ? "text" : "other";
        const parent = k === "image" ? "pictures" : k === "audio" ? "music" : "documents";
        if (k === "text" && file0.size < 1.5e6) {
            const f = addToFS(name, await readAs(file0, true), "text", parent);
            if (f) { notify("Imported", `${name} saved to ${parent}.`); file(f); return f; }
        }
        if (file0.size < 1.8e6 && k !== "text") {
            const f = addToFS(name, await readAs(file0, false), k === "image" ? "image" : k === "audio" ? "audio" : "file", parent);
            if (f) { notify("Imported", `${name} saved to ${parent}.`); file(f); return f; }
        }
        // too big to keep: hold it for this session and preview it
        const u = await readAs(file0, false), f = { id: "sess" + Date.now(), name, type: "file", content: u };
        session.set(f.id, f);
        if (k === "text") f.content = await readAs(file0, true);
        notify("Opened for this session", `${name} is too big to store, so it is not saved.`);
        window.aeroQuickLook?.open(f) || notify("Can't preview", name);
        return f;
    }

    function pick() {
        const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.style.display = "none";
        i.onchange = () => { [...i.files].forEach(f => real(f)); i.remove(); };
        document.body.appendChild(i); i.click();
    }

    // drop real files anywhere on the desktop
    let dragDepth = 0;
    const hint = document.createElement("div"); hint.id = "drop-hint"; hint.hidden = true; hint.textContent = "Drop to open"; document.body.appendChild(hint);
    const hasFiles = e => [...(e.dataTransfer?.types || [])].includes("Files");
    addEventListener("dragenter", e => { if (hasFiles(e)) { dragDepth++; hint.hidden = false; } });
    addEventListener("dragleave", e => { if (hasFiles(e) && --dragDepth <= 0) { dragDepth = 0; hint.hidden = true; } });
    addEventListener("dragover", e => { if (hasFiles(e)) e.preventDefault(); });
    addEventListener("drop", e => { dragDepth = 0; hint.hidden = true; if (!hasFiles(e)) return; if (e.target.closest?.("input[type=file]")) return; e.preventDefault(); [...e.dataTransfer.files].forEach(f => real(f)); });
    // paste an image or file
    addEventListener("paste", e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable) return; const fs = [...(e.clipboardData?.files || [])]; if (fs.length) { e.preventDefault(); fs.forEach(f => real(f)); } });

    function byName(n) { const q = String(n).trim().toLowerCase(); const all = fsAll().filter(f => f.name); return all.find(f => f.name.toLowerCase() === q) || all.find(f => f.name.toLowerCase().replace(/\.[a-z0-9]+$/, "") === q) || all.find(f => f.name.toLowerCase().includes(q)); }

    window.aeroOpen = { file, url, real, pick, kind, isUrl, byName, any(q) { q = String(q).trim(); if (!q) return false; if (isUrl(q)) return url(q); const f = byName(q); if (f) return file(f); const a = A()?.resolve?.(q); if (a) { A().open(a.id || a); return true; } return false; }, session: () => session.size };

    /* palette */
    (window.aeroPaletteExtra = window.aeroPaletteExtra || []).push((q, ql, match) => {
        const out = [], t = q.trim();
        if (!t) return out;
        if (isUrl(t)) { out.push({ k: "Web", t: `Open ${t}`, s: "in Aero Browser 2", go: () => url(t) }); out.push({ k: "Web", t: `Open ${t}`, s: "in a real browser tab", go: () => window.open(/^https?:/i.test(t) ? t : "https://" + t.replace(/^aero:\/\//, ""), "_blank", "noopener") }); }
        if (match("open file", "import file", "upload", "from computer")) out.push({ k: "Files", t: "Open a file from your computer…", s: "or drop one on the desktop", go: pick });
        if (t.length > 2) {
            fsAll().filter(f => f.name && f.type !== "drive" && f.name.toLowerCase().includes(ql)).slice(0, 5).forEach(f => {
                if (kind(f) === "text" || kind(f) === "image") out.push({ k: "Open with", t: `${f.name} in Quick Look`, s: kind(f), go: () => window.aeroQuickLook?.open(f) });
                if (kind(f) === "text") out.push({ k: "Open with", t: `${f.name} in Aero IDE`, s: "", go: () => { A()?.open("ide"); } });
            });
            out.push({ k: "Web", t: `Search the web for "${t}"`, s: "Aero Browser 2", go: () => url("aero://search?q=" + encodeURIComponent(t)) });
            out.push({ k: "Web", t: `Search Google for "${t}"`, s: "real browser tab", go: () => window.open("https://www.google.com/search?q=" + encodeURIComponent(t), "_blank", "noopener") });
        }
        return out;
    });

    /* Run words */
    const prev = window.aeroRunExtra3;
    window.aeroRunExtra3 = l => {
        let m;
        if ((m = l.match(/^(?:open|go to|goto|visit)\s+(.+)$/))) { if (window.aeroOpen.any(m[1])) return true; }
        if (isUrl(l)) return url(l);
        if (l === "open file" || l === "import" || l === "upload") { pick(); return true; }
        return prev ? prev(l) : false;
    };
})();
