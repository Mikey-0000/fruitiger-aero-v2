
// ========================================
// AERO EXPLORER
// Virtual File System
// ========================================

const STORAGE_KEY = "aeroFileSystemV1";

const fileGrid = document.getElementById("file-grid");
const addressBar = document.getElementById("address-bar");
const searchInput = document.getElementById("search-input");

const locationTitle = document.getElementById("location-title");
const folderDescription = document.getElementById("folder-description");

const itemCount = document.getElementById("item-count");
const selectionStatus = document.getElementById("selection-status");

const viewer = document.getElementById("file-viewer");
const viewerTitle = document.getElementById("viewer-title");
const fileContent = document.getElementById("file-content");

let selectedFile = null;
let editingFile = null;

let currentLocation = "computer";

let navigationHistory = ["computer"];
let historyIndex = 0;

let listView = false;

// ========================================
// DEFAULT FILE SYSTEM
// ========================================

function createDefaultFiles() {

    return [

        {
            id: "computer",
            name: "Computer",
            type: "folder",
            parent: null
        },

        {
            id: "drive-c",
            name: "Local Disk (C:)",
            type: "drive",
            parent: "computer"
        },

        {
            id: "desktop",
            name: "Desktop",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "documents",
            name: "Documents",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "pictures",
            name: "Pictures",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "music",
            name: "Music",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "downloads",
            name: "Downloads",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "system",
            name: "AERO System",
            type: "folder",
            parent: "drive-c"
        },

        {
            id: "recycle",
            name: "Recycle Bin",
            type: "folder",
            parent: null
        },

        {
            id: "welcome",
            name: "Welcome.txt",
            type: "text",
            parent: "documents",
            content:
                "Welcome to AERO OS!\n\n" +
                "Your own nostalgic virtual operating system.\n\n" +
                "Explore, create and personalise your world."
        },

        {
            id: "readme",
            name: "README.txt",
            type: "text",
            parent: "desktop",
            content:
                "AERO OS\n" +
                "Frutiger Aero Virtual Desktop\n\n" +
                "Double-click files to open them."
        },

        {
            id: "system-info",
            name: "System Information.txt",
            type: "text",
            parent: "system",
            content:
                "Operating System: AERO OS\n" +
                "Version: 1.0\n" +
                "File System: Virtual Storage\n" +
                "Network: AERO NET"
        }

    ];

}

// ========================================
// LOCAL STORAGE
// ========================================

function loadFiles() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {

            const parsed = JSON.parse(saved);

            if (Array.isArray(parsed)) {

                return parsed;

            }

        }

    } catch (error) {

        console.error("Unable to load files:", error);

    }

    return createDefaultFiles();

}

let files = loadFiles();

function saveFiles() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(files)
        );

        return true;

    } catch (error) {

        alert("Unable to save. Browser storage may be full.");

        return false;

    }

}

function generateID() {

    return "file-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2, 9);

}

function getFile(id) {

    return files.find(file => file.id === id);

}

// ========================================
// NAVIGATION
// ========================================

function navigateTo(id, recordHistory = true) {

    const location = getFile(id);

    if (!location) return;

    if (
        location.type !== "folder" &&
        location.type !== "drive"
    ) return;

    currentLocation = id;

    selectedFile = null;

    searchInput.value = "";

    if (recordHistory) {

        navigationHistory =
            navigationHistory.slice(0, historyIndex + 1);

        navigationHistory.push(id);

        historyIndex = navigationHistory.length - 1;

    }

    renderFiles();

}

function getPath(id) {

    const parts = [];

    let current = getFile(id);

    const visited = new Set();

    while (current && !visited.has(current.id)) {

        visited.add(current.id);

        parts.unshift(current.name);

        current = getFile(current.parent);

    }

    return parts.join(" > ");

}

document.getElementById("back-button")
    .addEventListener("click", () => {

        if (historyIndex > 0) {

            historyIndex--;

            navigateTo(
                navigationHistory[historyIndex],
                false
            );

        }

    });

document.getElementById("forward-button")
    .addEventListener("click", () => {

        if (historyIndex < navigationHistory.length - 1) {

            historyIndex++;

            navigateTo(
                navigationHistory[historyIndex],
                false
            );

        }

    });

document.getElementById("up-button")
    .addEventListener("click", () => {

        const location = getFile(currentLocation);

        if (location && location.parent) {

            navigateTo(location.parent);

        }

    });

// Sidebar navigation

const sidebarLocations = {

    "Computer": "computer",
    "Local Disk (C:)": "drive-c",
    "Desktop": "desktop",
    "Documents": "documents",
    "Pictures": "pictures",
    "Music": "music",
    "Downloads": "downloads",
    "Recycle Bin": "recycle"

};

document.querySelectorAll("[data-location]")
    .forEach(button => {

        button.addEventListener("click", () => {

            const id =
                sidebarLocations[button.dataset.location];

            navigateTo(id);

        });

    });

// ========================================
// FILE ICONS
// ========================================

function getIcon(file) {

    switch (file.type) {

        case "drive":
            return "💽";

        case "folder":
            return "📁";

        case "text":
            return "📄";

        case "image":
            return "🖼️";

        case "audio":
            return "🎵";

        default:
            return "📃";

    }

}

function getTypeName(file) {

    switch (file.type) {

        case "drive":
            return "Local Disk";

        case "folder":
            return "File Folder";

        case "text":
            return "Text Document";

        default:
            return "File";

    }

}

// ========================================
// RENDER FILES
// ========================================

function renderFiles() {

    const location = getFile(currentLocation);

    if (!location) {

        navigateTo("computer", false);

        return;

    }

    fileGrid.replaceChildren();

    addressBar.value = getPath(currentLocation);

    locationTitle.textContent = location.name;

    folderDescription.textContent =
        currentLocation === "recycle"
            ? "Deleted files and folders"
            : "Browse your virtual files and folders";

    const query = searchInput.value.toLowerCase();

    const visibleFiles = files.filter(file =>

        file.parent === currentLocation &&

        file.name.toLowerCase().includes(query)

    );

    visibleFiles.sort((a, b) => {

        const aFolder = a.type === "folder";
        const bFolder = b.type === "folder";

        if (aFolder !== bFolder) {

            return aFolder ? -1 : 1;

        }

        return a.name.localeCompare(b.name);

    });

    itemCount.textContent =
        `${visibleFiles.length} items`;

    selectionStatus.textContent =
        selectedFile
            ? `${selectedFile.name} selected`
            : "Ready";

    document.getElementById("back-button").disabled =
        historyIndex === 0;

    document.getElementById("forward-button").disabled =
        historyIndex === navigationHistory.length - 1;

    document.getElementById("up-button").disabled =
        !location.parent;

    const canCreate =
        currentLocation !== "computer" &&
        currentLocation !== "recycle";

    document.getElementById("new-folder").disabled =
        !canCreate;

    document.getElementById("new-file").disabled =
        !canCreate;

    document.querySelectorAll("[data-location]")
        .forEach(button => {

            button.classList.toggle(

                "active",

                sidebarLocations[button.dataset.location]
                    === currentLocation

            );

        });

    if (visibleFiles.length === 0) {

        const empty = document.createElement("p");

        empty.className = "empty-folder";

        empty.textContent = query
            ? "No matching files."
            : "This folder is empty.";

        fileGrid.appendChild(empty);

        return;

    }

    visibleFiles.forEach(file => {

        const item = document.createElement("div");

        item.className = "file-item";

        item.tabIndex = 0;

        item.setAttribute("role", "button");

        item.setAttribute("aria-label", file.name);

        if (selectedFile && selectedFile.id === file.id) {

            item.classList.add("selected");

        }

        const icon = document.createElement("span");

        icon.className = "file-icon";

        icon.textContent = getIcon(file);

        const name = document.createElement("span");

        name.className = "file-name";

        name.textContent = file.name;

        const type = document.createElement("span");

        type.className = "file-type";

        type.textContent = getTypeName(file);

        item.append(icon, name, type);

        if (file.type === "drive") {

            const capacity = document.createElement("div");

            capacity.className = "drive-capacity";

            const used = document.createElement("div");

            used.className = "drive-used";

            capacity.appendChild(used);

            const space = document.createElement("span");

            space.className = "file-type";

            space.textContent = "68 GB free of 100 GB";

            item.append(capacity, space);

        }

        item.addEventListener("click", () => {

            selectFile(file, item);

        });

        item.addEventListener("dblclick", () => {

            openFile(file);

        });

        item.addEventListener("keydown", event => {

            if (event.key === "Enter") {

                openFile(file);

            }

            if (event.key === " ") {

                event.preventDefault();

                selectFile(file, item);

            }

        });

        fileGrid.appendChild(item);

    });

}

function selectFile(file, element) {

    selectedFile = file;

    document.querySelectorAll(".file-item")
        .forEach(item => {

            item.classList.remove("selected");

        });

    element.classList.add("selected");

    selectionStatus.textContent =
        `${file.name} selected`;

}

// ========================================
// OPEN FILES
// ========================================

function openFile(file) {

    if (currentLocation === "recycle") {

        restoreFile(file);

        return;

    }

    if (
        file.type === "folder" ||
        file.type === "drive"
    ) {

        navigateTo(file.id);

        return;

    }

    if (file.type === "text") {

        editingFile = file;

        viewerTitle.textContent = file.name;

        fileContent.value = file.content || "";

        viewer.showModal();

    }

}

// ========================================
// CREATE FOLDERS AND FILES
// ========================================

function nameExists(name, excludeID = null) {

    return files.some(file =>

        file.parent === currentLocation &&

        file.id !== excludeID &&

        file.name.toLowerCase() === name.toLowerCase()

    );

}

function validName(name) {

    return name &&
        !/[\\/:*?"<>|]/.test(name) &&
        name !== "." &&
        name !== "..";

}

function createFile(type) {

    if (
        currentLocation === "computer" ||
        currentLocation === "recycle"
    ) return;

    const defaultName = type === "folder"
        ? "New Folder"
        : "New Document.txt";

    const input = prompt(

        "Enter a name:",

        defaultName

    );

    if (input === null) return;

    let name = input.trim();

    if (!validName(name)) {

        alert("Invalid file name.");

        return;

    }

    if (type === "text" && !name.endsWith(".txt")) {

        name += ".txt";

    }

    if (nameExists(name)) {

        alert("A file or folder with that name already exists.");

        return;

    }

    const file = {

        id: generateID(),

        name: name,

        type: type,

        parent: currentLocation

    };

    if (type === "text") {

        file.content = "";

    }

    files.push(file);

    if (!saveFiles()) {

        files.pop();

        return;

    }

    renderFiles();

}

document.getElementById("new-folder")
    .addEventListener("click", () => {

        createFile("folder");

    });

document.getElementById("new-file")
    .addEventListener("click", () => {

        createFile("text");

    });

// ========================================
// PROTECTED SYSTEM FILES
// ========================================

const protectedFiles = new Set([

    "computer",
    "drive-c",
    "desktop",
    "documents",
    "pictures",
    "music",
    "downloads",
    "system",
    "recycle"

]);

// ========================================
// RENAME
// ========================================

function renameSelectedFile() {

    if (!selectedFile) {

        alert("Select a file or folder first.");

        return;

    }

    if (protectedFiles.has(selectedFile.id)) {

        alert("System folders cannot be renamed.");

        return;

    }

    if (currentLocation === "recycle") {

        alert("Restore the file before renaming it.");

        return;

    }

    const input = prompt(

        "Enter a new name:",

        selectedFile.name

    );

    if (input === null) return;

    const name = input.trim();

    if (!validName(name)) {

        alert("Invalid file name.");

        return;

    }

    if (nameExists(name, selectedFile.id)) {

        alert("That name is already in use.");

        return;

    }

    const oldName = selectedFile.name;

    selectedFile.name = name;

    if (!saveFiles()) {

        selectedFile.name = oldName;

    }

    renderFiles();

}

document.getElementById("rename-file")
    .addEventListener("click", renameSelectedFile);

// ========================================
// RECYCLE BIN
// ========================================

function deleteSelectedFile() {

    if (!selectedFile) {

        alert("Select a file or folder first.");

        return;

    }

    if (protectedFiles.has(selectedFile.id)) {

        alert("System folders cannot be deleted.");

        return;

    }

    const file = selectedFile;

    if (currentLocation === "recycle") {

        const confirmed = confirm(

            `Permanently delete "${file.name}"?`

        );

        if (!confirmed) return;

        const previousFiles = files;

        const deletedIDs = new Set();

        function collectChildren(id) {

            if (deletedIDs.has(id)) return;

            deletedIDs.add(id);

            files.filter(item => item.parent === id)
                .forEach(item => collectChildren(item.id));

        }

        collectChildren(file.id);

        files = files.filter(

            item => !deletedIDs.has(item.id)

        );

        if (!saveFiles()) {

            files = previousFiles;

            return;

        }

    } else {

        const confirmed = confirm(

            `Move "${file.name}" to the Recycle Bin?`

        );

        if (!confirmed) return;

        const oldParent = file.parent;

        file.originalParent = oldParent;

        file.parent = "recycle";

        if (!saveFiles()) {

            file.parent = oldParent;

            delete file.originalParent;

            return;

        }

    }

    selectedFile = null;

    renderFiles();

}

document.getElementById("delete-file")
    .addEventListener("click", deleteSelectedFile);

// Restore deleted files

function restoreFile(file) {

    const confirmed = confirm(

        `Restore "${file.name}"?`

    );

    if (!confirmed) return;

    const originalParent = file.originalParent;

    const parent = getFile(originalParent);

    let destination = "documents";

    if (parent) {

        let ancestor = parent;

        let insideRecycle = false;

        while (ancestor) {

            if (ancestor.id === "recycle") {

                insideRecycle = true;

                break;

            }

            ancestor = getFile(ancestor.parent);

        }

        if (!insideRecycle) {

            destination = parent.id;

        }

    }

    const duplicate = files.some(item =>

        item.parent === destination &&

        item.name.toLowerCase() === file.name.toLowerCase()

    );

    if (duplicate) {

        alert("A file with that name already exists in the destination.");

        return;

    }

    file.parent = destination;

    delete file.originalParent;

    if (!saveFiles()) {

        file.parent = "recycle";

        file.originalParent = originalParent;

        return;

    }

    selectedFile = null;

    renderFiles();

}

// ========================================
// TEXT FILE EDITOR
// ========================================

document.getElementById("close-viewer")
    .addEventListener("click", () => {

        viewer.close();

        editingFile = null;

    });

document.getElementById("save-file")
    .addEventListener("click", () => {

        if (!editingFile) return;

        const oldContent = editingFile.content;

        editingFile.content = fileContent.value;

        if (!saveFiles()) {

            editingFile.content = oldContent;

            return;

        }

        viewer.close();

        editingFile = null;

        selectionStatus.textContent = "File saved.";

    });

// ========================================
// SEARCH AND VIEW
// ========================================

searchInput.addEventListener("input", () => {

    selectedFile = null;

    renderFiles();

});

document.getElementById("view-button")
    .addEventListener("click", () => {

        listView = !listView;

        fileGrid.classList.toggle(

            "list-view",

            listView

        );

    });

// Keyboard shortcuts

document.addEventListener("keydown", event => {

    if (
        viewer.open ||
        event.target.matches("input, textarea")
    ) return;

    if (event.key === "Delete") {

        deleteSelectedFile();

    }

    if (event.key === "F2") {

        event.preventDefault();

        renameSelectedFile();

    }

});

// ========================================
// INITIALISE
// ========================================

// ========================================
// RECYCLE BIN COMMANDS
// ========================================

const restoreButton =
    document.getElementById("restore-file");

const restoreAllButton =
    document.getElementById("restore-all");

const emptyRecycleButton =
    document.getElementById("empty-recycle");

// Update Recycle Bin toolbar

const originalRenderFiles = renderFiles;

renderFiles = function () {

    originalRenderFiles();

    const insideRecycleBin =
        currentLocation === "recycle";

    restoreButton.hidden = !insideRecycleBin;

    restoreAllButton.hidden = !insideRecycleBin;

    emptyRecycleButton.hidden = !insideRecycleBin;

};

// Restore selected file

restoreButton.addEventListener("click", () => {

    if (!selectedFile) {

        alert("Select a file to restore.");

        return;

    }

    restoreFile(selectedFile);

});

// Restore all files

restoreAllButton.addEventListener("click", () => {

    const deletedFiles = files.filter(
        file => file.parent === "recycle"
    );

    if (!deletedFiles.length) {

        alert("The Recycle Bin is empty.");

        return;

    }

    if (!confirm("Restore all deleted files?")) return;

    const backup = JSON.stringify(files);

    let restored = 0;

    deletedFiles.forEach(file => {

        let parent = getFile(file.originalParent);

        let ancestor = parent;

        while (ancestor && ancestor.id !== "recycle") {

            ancestor = getFile(ancestor.parent);

        }

        if (ancestor || !parent) {

            parent = getFile("documents");

        }

        const duplicate = files.some(item =>

            item.parent === parent.id &&

            item.name.toLowerCase() ===
                file.name.toLowerCase()

        );

        if (duplicate) return;

        file.parent = parent.id;

        delete file.originalParent;

        restored++;

    });

    if (!saveFiles()) {

        files = JSON.parse(backup);

        selectedFile = null;

        renderFiles();

        return;

    }

    selectedFile = null;

    renderFiles();

    selectionStatus.textContent =
        `${restored} files restored.`;

});

// Empty Recycle Bin

emptyRecycleButton.addEventListener("click", () => {

    const deletedFiles = files.filter(
        file => file.parent === "recycle"
    );

    if (!deletedFiles.length) {

        alert("The Recycle Bin is already empty.");

        return;

    }

    const confirmed = confirm(

        "Permanently delete all files in the Recycle Bin?"

    );

    if (!confirmed) return;

    const previousFiles = files;

    const deletedIDs = new Set();

    function collectDeletedFiles(id) {

        if (deletedIDs.has(id)) return;

        deletedIDs.add(id);

        files.filter(file => file.parent === id)
            .forEach(file => {

                collectDeletedFiles(file.id);

            });

    }

    deletedFiles.forEach(file => {

        collectDeletedFiles(file.id);

    });

    files = files.filter(
        file => !deletedIDs.has(file.id)
    );

    if (!saveFiles()) {

        files = previousFiles;

        return;

    }

    selectedFile = null;

    renderFiles();

    selectionStatus.textContent =
        "Recycle Bin emptied.";

});

renderFiles();
// ========================================
// SHARED FILE SYSTEM SYNCHRONISATION
// ========================================

// Initialise storage if it does not exist

if (localStorage.getItem(STORAGE_KEY) === null) {

    saveFiles();

}

// Update Explorer when another application saves files

window.addEventListener("storage", event => {

    if (event.key !== STORAGE_KEY) return;

    if (viewer.open) {

        viewer.close();

        editingFile = null;

        alert("The file system changed. Please reopen your document.");

    }

    files = loadFiles();

    selectedFile = null;

    if (!getFile(currentLocation)) {

        currentLocation = "computer";

    }

    renderFiles();

});
