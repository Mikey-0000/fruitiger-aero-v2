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
