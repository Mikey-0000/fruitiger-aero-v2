// ========================================
// EXPLORER EXTRAS: breadcrumbs, preview pane, icon sizes
// Layered on script.js (shares its globals).
// ========================================

(() => {

    "use strict";

    const layout = document.querySelector(".explorer-layout");
    const toolbar = document.querySelector(".toolbar");

    // ---- Breadcrumbs

    const addressInput = document.getElementById("address-bar");

    const crumbs = document.createElement("nav");

    crumbs.id = "crumbs";

    crumbs.setAttribute("aria-label", "Location");

    addressInput.after(crumbs);

    addressInput.classList.add("visually-hidden");

    function renderCrumbs() {

        crumbs.replaceChildren();

        const trail = [];

        let current = getFile(currentLocation);

        const seen = new Set();

        while (current && !seen.has(current.id)) {

            seen.add(current.id);

            trail.unshift(current);

            current = getFile(current.parent);

        }

        trail.forEach((folder, index) => {

            if (index) {

                const sep = document.createElement("span");

                sep.className = "crumb-sep";

                sep.textContent = "›";

                crumbs.appendChild(sep);

            }

            const button = document.createElement("button");

            button.className = "crumb";

            button.textContent = folder.name;

            button.addEventListener("click", () => navigateTo(folder.id));

            crumbs.appendChild(button);

        });

    }

    // ---- Preview pane

    const pane = document.createElement("aside");

    pane.id = "preview-pane";

    pane.innerHTML = `
        <div class="pv-art"></div>
        <h3 class="pv-name">No selection</h3>
        <p class="pv-type">Select a file to preview it.</p>
        <pre class="pv-body" hidden></pre>
    `;

    layout.appendChild(pane);

    function renderPreview() {

        const art = pane.querySelector(".pv-art");
        const name = pane.querySelector(".pv-name");
        const type = pane.querySelector(".pv-type");
        const body = pane.querySelector(".pv-body");

        body.hidden = true;

        if (!selectedFile) {

            art.textContent = "🗂️";
            name.textContent = "No selection";
            type.textContent = "Select a file to preview it.";

            return;

        }

        art.textContent = getIcon(selectedFile);

        name.textContent = selectedFile.name;

        type.textContent = getTypeName(selectedFile);

        if (selectedFile.type === "text") {

            const text = (selectedFile.content || "").trim();

            body.textContent = text ? text.slice(0, 600) + (text.length > 600 ? "…" : "") : "(empty document)";

            body.hidden = false;

            type.textContent += ` · ${(selectedFile.content || "").length} characters`;

        } else if (selectedFile.type === "folder" || selectedFile.type === "drive") {

            const count = files.filter(item => item.parent === selectedFile.id).length;

            type.textContent += ` · ${count} item${count === 1 ? "" : "s"}`;

        }

    }

    // ---- View sizes: medium icons, large icons, list

    const modes = ["medium", "large", "list"];

    let mode = "medium";

    try { mode = localStorage.getItem("aeroExplorerViewV1") || "medium"; } catch { /* ignore */ }

    if (!modes.includes(mode)) mode = "medium";

    function applyMode() {

        fileGrid.classList.toggle("list-view", mode === "list");
        fileGrid.classList.toggle("view-large", mode === "large");

        const button = document.getElementById("view-button");

        button.textContent = `View: ${mode === "list" ? "List" : mode === "large" ? "Large icons" : "Icons"}`;

        listView = mode === "list";

    }

    const oldButton = document.getElementById("view-button");

    const viewButton = oldButton.cloneNode(true);

    oldButton.replaceWith(viewButton);

    viewButton.addEventListener("click", () => {

        mode = modes[(modes.indexOf(mode) + 1) % modes.length];

        try { localStorage.setItem("aeroExplorerViewV1", mode); } catch { /* ignore */ }

        applyMode();

    });

    // ---- Hook the existing render and select functions

    const baseRender = renderFiles;

    renderFiles = function () {

        baseRender();

        renderCrumbs();

        renderPreview();

    };

    const baseSelect = selectFile;

    selectFile = function (file, element) {

        baseSelect(file, element);

        renderPreview();

    };

    applyMode();

    renderFiles();

})();

// ========================================
// v2.5: live sync, copy / cut / paste, inline rename, drag and drop
// ========================================

(() => {

    "use strict";

    const KEY = "aeroFileSystemV1";

    function reloadFromStorage() {

        try {

            const saved = JSON.parse(localStorage.getItem(KEY) || "null");

            if (Array.isArray(saved) && saved.length) {

                files = saved;

                if (selectedFile) selectedFile = files.find(file => file.id === selectedFile.id) || null;

                renderFiles();

            }

        } catch { /* ignore */ }

    }

    window.addEventListener("storage", event => { if (event.key === KEY) reloadFromStorage(); });

    window.addEventListener("message", event => {

        if (event.origin === location.origin && event.data?.aero === "reload-files") reloadFromStorage();

    });

    // ---- Clipboard

    let clip = null;

    const bar = document.querySelector(".command-bar");

    const copyButton = document.createElement("button");
    const cutButton = document.createElement("button");
    const pasteButton = document.createElement("button");

    copyButton.textContent = "⧉ Copy";
    cutButton.textContent = "✂ Cut";
    pasteButton.textContent = "📋 Paste";

    pasteButton.disabled = true;

    bar?.insertBefore(pasteButton, document.getElementById("rename-file"));
    bar?.insertBefore(cutButton, pasteButton);
    bar?.insertBefore(copyButton, cutButton);

    function uniqueName(name) {

        const dot = name.lastIndexOf(".");
        const base = dot > 0 ? name.slice(0, dot) : name;
        const ext = dot > 0 ? name.slice(dot) : "";

        let candidate = `${base} - Copy${ext}`;
        let n = 2;

        while (nameExists(candidate)) candidate = `${base} - Copy (${n++})${ext}`;

        return candidate;

    }

    function isInside(id, ancestorID) {

        let node = getFile(id);

        while (node) {

            if (node.id === ancestorID) return true;

            node = getFile(node.parent);

        }

        return false;

    }

    function setClip(mode) {

        if (!selectedFile || protectedFiles.has(selectedFile.id) || currentLocation === "recycle") return;

        clip = { mode, id: selectedFile.id };

        pasteButton.disabled = false;

        document.querySelectorAll(".file-item").forEach(item => item.classList.toggle("is-cut", mode === "cut" && item.dataset.fileId === clip.id));

    }

    function cloneTree(file, parentID) {

        const copy = { ...file, id: generateID() + Math.random().toString(36).slice(2, 5), parent: parentID };

        delete copy.originalParent;

        files.push(copy);

        files.filter(child => child.parent === file.id).forEach(child => cloneTree(child, copy.id));

        return copy;

    }

    function paste() {

        if (!clip || currentLocation === "recycle" || currentLocation === "computer") return;

        const source = getFile(clip.id);

        if (!source) { clip = null; pasteButton.disabled = true; return; }

        if (isInside(currentLocation, source.id)) { alert("You cannot paste a folder into itself."); return; }

        const before = JSON.stringify(files);

        if (clip.mode === "cut") {

            if (source.parent === currentLocation) { clip = null; pasteButton.disabled = true; return; }

            if (nameExists(source.name, source.id)) { alert("A file with that name already exists here."); return; }

            source.parent = currentLocation;

            clip = null;

            pasteButton.disabled = true;

        } else {

            const copy = cloneTree(source, currentLocation);

            if (nameExists(copy.name, copy.id)) copy.name = uniqueName(source.name);

        }

        if (!saveFiles()) { files = JSON.parse(before); return; }

        renderFiles();

        try { parent.postMessage({ aero: "refresh-desktop" }, location.origin); } catch { /* standalone */ }

    }

    copyButton.addEventListener("click", () => setClip("copy"));
    cutButton.addEventListener("click", () => setClip("cut"));
    pasteButton.addEventListener("click", paste);

    // ---- Inline rename

    function inlineRename() {

        if (!selectedFile || protectedFiles.has(selectedFile.id) || currentLocation === "recycle") return;

        const item = fileGrid.querySelector(`.file-item[data-file-id="${CSS.escape(selectedFile.id)}"]`);

        const label = item?.querySelector(".file-name");

        if (!label) return;

        const file = selectedFile;

        const input = document.createElement("input");

        input.className = "inline-rename";
        input.value = file.name;
        input.maxLength = 60;

        label.replaceWith(input);

        input.focus();
        input.setSelectionRange(0, file.name.lastIndexOf(".") > 0 ? file.name.lastIndexOf(".") : file.name.length);

        let done = false;

        const finish = commit => {

            if (done) return;

            done = true;

            const name = input.value.trim();

            if (commit && name && name !== file.name) {

                if (!validName(name) || nameExists(name, file.id)) {

                    alert(!validName(name) ? "Invalid file name." : "A file with that name already exists.");

                } else {

                    const old = file.name;

                    file.name = name;

                    if (!saveFiles()) file.name = old;

                    try { parent.postMessage({ aero: "refresh-desktop" }, location.origin); } catch { /* standalone */ }

                }

            }

            renderFiles();

        };

        input.addEventListener("keydown", event => {

            event.stopPropagation();

            if (event.key === "Enter") finish(true);
            if (event.key === "Escape") finish(false);

        });

        input.addEventListener("blur", () => finish(true));
        input.addEventListener("click", event => event.stopPropagation());
        input.addEventListener("dblclick", event => event.stopPropagation());

    }

    document.addEventListener("keydown", event => {

        if (event.target.matches?.("input, textarea")) return;

        const mod = event.ctrlKey || event.metaKey;

        if (event.key === "F2") { event.preventDefault(); inlineRename(); }

        if (mod && event.key.toLowerCase() === "c") { event.preventDefault(); setClip("copy"); }
        if (mod && event.key.toLowerCase() === "x") { event.preventDefault(); setClip("cut"); }
        if (mod && event.key.toLowerCase() === "v") { event.preventDefault(); paste(); }

        if (event.key === "Delete") { event.preventDefault(); deleteSelectedFile(); }

    });

    // ---- Drag items out (to the desktop) and in (from the desktop or from a real computer)

    fileGrid.addEventListener("dragstart", event => {

        const item = event.target.closest?.(".file-item");

        if (!item?.dataset.fileId || protectedFiles.has(item.dataset.fileId)) { event.preventDefault(); return; }

        event.dataTransfer.setData("application/x-aero-file", item.dataset.fileId);
        event.dataTransfer.effectAllowed = "move";

    });

    new MutationObserver(() => {

        fileGrid.querySelectorAll(".file-item:not([draggable])").forEach(item => {

            if (!protectedFiles.has(item.dataset.fileId)) item.draggable = true;

        });

    }).observe(fileGrid, { childList: true });

    const READABLE = { "text/plain": "text", "text/markdown": "text", "application/json": "text" };

    fileGrid.addEventListener("dragover", event => { if (event.dataTransfer.types.includes("Files") && currentLocation !== "recycle" && currentLocation !== "computer") { event.preventDefault(); fileGrid.classList.add("drop-ready"); } });
    fileGrid.addEventListener("dragleave", () => fileGrid.classList.remove("drop-ready"));

    fileGrid.addEventListener("drop", event => {

        fileGrid.classList.remove("drop-ready");

        if (!event.dataTransfer.files?.length) return;

        event.preventDefault();

        try { window.parent.aeroSystem2?.importFiles(event.dataTransfer.files, currentLocation); } catch { /* standalone */ }

    });

    void READABLE;

})();
