// ========================================
// AERO NOTEPAD
// ========================================

const STORAGE_KEY = "aeroFileSystemV1";

// HTML elements

const editor = document.getElementById("editor");

const documentName = document.getElementById("document-name");
const saveStatus = document.getElementById("save-status");

const openDialog = document.getElementById("open-dialog");
const findDialog = document.getElementById("find-dialog");

const fileList = document.getElementById("file-list");

const autoSave = document.getElementById("auto-save");

let currentFileID = null;
let currentFileName = "Untitled.txt";
let unsavedChanges = false;
let autoSaveTimer = null;
let originalContent = "";

// ========================================
// VIRTUAL FILE SYSTEM
// ========================================

function loadFiles() {

    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {

        throw new Error("File system has not been initialised.");

    }

    const files = JSON.parse(saved);

    if (!Array.isArray(files)) {

        throw new Error("Invalid file system.");

    }

    return files;

}

function saveFiles(files) {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(files)
        );

        return true;

    } catch (error) {

        alert("Unable to save the document.");

        console.error(error);

        return false;

    }

}

function generateID() {

    return "file-" + Date.now() + "-" +
        Math.random().toString(36).slice(2, 9);

}

// Check whether a file is inside the Recycle Bin

function isDeleted(file, files) {

    const visited = new Set();

    let current = file;

    while (current && !visited.has(current.id)) {

        if (current.id === "recycle") {

            return true;

        }

        visited.add(current.id);

        current = files.find(
            item => item.id === current.parent
        );

    }

    return false;

}

// ========================================
// DOCUMENT STATUS
// ========================================

function updateTitle() {

    documentName.textContent =
        currentFileName + (unsavedChanges ? " *" : "");

}

function updateCounters() {

    const content = editor.value;

    const words = content.trim()
        ? content.trim().split(/\s+/).length
        : 0;

    const lines = content.split("\n").length;

    document.getElementById("word-count")
        .textContent = `Words: ${words}`;

    document.getElementById("character-count")
        .textContent = `Characters: ${content.length}`;

    document.getElementById("line-count")
        .textContent = `Lines: ${lines}`;

}

function confirmDiscard() {

    if (!unsavedChanges) return true;

    return confirm(
        "Discard unsaved changes?"
    );

}

editor.addEventListener("input", () => {

    unsavedChanges = editor.value !== originalContent;

    saveStatus.textContent = unsavedChanges
        ? "Unsaved changes"
        : "Saved";

    updateTitle();

    updateCounters();

    clearTimeout(autoSaveTimer);

    if (autoSave.checked && currentFileID && unsavedChanges) {

        autoSaveTimer = setTimeout(() => {

            saveDocument(false, true);

        }, 1200);

    }

});

// ========================================
// NEW DOCUMENT
// ========================================

function newDocument() {

    if (!confirmDiscard()) return;

    clearTimeout(autoSaveTimer);

    currentFileID = null;

    currentFileName = "Untitled.txt";

    editor.value = "";

    originalContent = "";

    unsavedChanges = false;

    saveStatus.textContent = "New document";

    updateTitle();

    updateCounters();

    editor.focus();

}

document.getElementById("new-button")
    .addEventListener("click", newDocument);

// ========================================
// OPEN DOCUMENT
// ========================================

function getPath(file, files) {

    const parts = [];
    const visited = new Set();

    let parent = files.find(
        item => item.id === file.parent
    );

    while (parent && !visited.has(parent.id)) {

        visited.add(parent.id);

        parts.unshift(parent.name);

        parent = files.find(
            item => item.id === parent.parent
        );

    }

    return parts.join(" > ");

}

function showOpenDialog() {

    let files;

    try {

        files = loadFiles();

    } catch (error) {

        alert("Open File Explorer first.");

        return;

    }

    fileList.replaceChildren();

    const documents = files.filter(file =>

        file.type === "text" &&
        !isDeleted(file, files)

    );

    if (!documents.length) {

        fileList.textContent = "No documents found.";

    }

    documents.forEach(file => {

        const button = document.createElement("button");

        button.className = "file-option";

        button.textContent = "📄 " + file.name;

        const path = document.createElement("small");

        path.textContent = getPath(file, files);

        button.appendChild(path);

        button.addEventListener("click", () => {

            if (!confirmDiscard()) return;

            if (openDocument(file.id)) {

                openDialog.close();

            }

        });

        fileList.appendChild(button);

    });

    openDialog.showModal();

}

function openDocument(id) {

    try {

        const files = loadFiles();

        const file = files.find(item => item.id === id);

        if (!file || file.type !== "text" ||
            isDeleted(file, files)) {

            alert("This document is no longer available.");

            return false;

        }

        clearTimeout(autoSaveTimer);

        currentFileID = file.id;

        currentFileName = file.name;

        editor.value = file.content || "";

        originalContent = editor.value;

        unsavedChanges = false;

        saveStatus.textContent = "Document opened";

        updateTitle();

        updateCounters();

        editor.focus();

        return true;

    } catch (error) {

        alert("Unable to open document.");

        return false;

    }

}

document.getElementById("open-button")
    .addEventListener("click", showOpenDialog);

document.getElementById("cancel-open")
    .addEventListener("click", () => {

        openDialog.close();

    });

// ========================================
// SAVE DOCUMENT
// ========================================

function saveDocument(saveAs = false, automatic = false) {

    clearTimeout(autoSaveTimer);

    let files;

    try {

        files = loadFiles();

    } catch (error) {

        saveStatus.textContent = "File system unavailable";

        if (!automatic) {

            alert("Open File Explorer first.");

        }

        return false;

    }

    let file = files.find(
        item => item.id === currentFileID
    );

    // Save existing document

    if (currentFileID && !saveAs) {

        if (!file || isDeleted(file, files)) {

            saveStatus.textContent = "File deleted — use Save As";

            if (!automatic) {

                alert("This file was deleted. Use Save As.");

            }

            return false;

        }

        // Prevent overwriting changes made in Explorer

        if ((file.content || "") !== originalContent) {

            if (automatic) {

                saveStatus.textContent = "Save conflict";

                return false;

            }

            if (!confirm(
                "This file changed in another application. Overwrite it?"
            )) return false;

        }

        file.content = editor.value;

    } else {

        // Create a new document

        const input = prompt(
            "Enter a document name:",
            currentFileName
        );

        if (input === null) return false;

        let name = input.trim();

        if (!name || /[\\/:*?"<>|]/.test(name) ||
            name === "." || name === "..") {

            alert("Invalid file name.");

            return false;

        }

        if (!name.toLowerCase().endsWith(".txt")) {

            name += ".txt";

        }

        const destination = files.find(
            item => item.id === "documents"
        );

        if (!destination) {

            alert("Documents folder not found.");

            return false;

        }

        const duplicate = files.some(item =>

            item.parent === "documents" &&
            item.name.toLowerCase() === name.toLowerCase()

        );

        if (duplicate) {

            alert("A file with this name already exists.");

            return false;

        }

        file = {

            id: generateID(),

            name: name,

            type: "text",

            parent: "documents",

            content: editor.value

        };

        files.push(file);

    }

    if (!saveFiles(files)) return false;

    currentFileID = file.id;

    currentFileName = file.name;

    originalContent = editor.value;

    unsavedChanges = false;

    saveStatus.textContent = automatic
        ? "Automatically saved"
        : "Document saved";

    updateTitle();

    return true;

}

document.getElementById("save-button")
    .addEventListener("click", () => {

        saveDocument();

    });

document.getElementById("save-as-button")
    .addEventListener("click", () => {

        saveDocument(true);

    });

// ========================================
// DOWNLOAD TEXT FILE
// ========================================

document.getElementById("download-button")
    .addEventListener("click", () => {

        const blob = new Blob(
            [editor.value],
            { type: "text/plain;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = currentFileName;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        saveStatus.textContent = "Document exported";

    });

// ========================================
// FONT SETTINGS
// ========================================

document.getElementById("font-family")
    .addEventListener("change", event => {

        editor.style.fontFamily = event.target.value;

    });

document.getElementById("font-size")
    .addEventListener("change", event => {

        editor.style.fontSize =
            event.target.value + "px";

    });

document.getElementById("word-wrap")
    .addEventListener("change", event => {

        editor.wrap = event.target.checked
            ? "soft"
            : "off";

        editor.classList.toggle(
            "no-wrap",
            !event.target.checked
        );

    });

autoSave.addEventListener("change", () => {

    clearTimeout(autoSaveTimer);

    if (autoSave.checked && currentFileID && unsavedChanges) {

        saveDocument(false, true);

    }

});

// ========================================
// FIND AND REPLACE
// ========================================

document.getElementById("find-button")
    .addEventListener("click", () => {

        findDialog.showModal();

    });

document.getElementById("close-find")
    .addEventListener("click", () => {

        findDialog.close();

    });

document.getElementById("find-next")
    .addEventListener("click", () => {

        const query =
            document.getElementById("find-input").value;

        if (!query) return;

        let index = editor.value.indexOf(
            query,
            editor.selectionEnd
        );

        if (index === -1) {

            index = editor.value.indexOf(query);

        }

        if (index === -1) {

            alert("Text not found.");

            return;

        }

        findDialog.close();

        editor.focus();

        editor.setSelectionRange(
            index,
            index + query.length
        );

    });

document.getElementById("replace-all")
    .addEventListener("click", () => {

        const query =
            document.getElementById("find-input").value;

        const replacement =
            document.getElementById("replace-input").value;

        if (!query) return;

        const parts = editor.value.split(query);

        const count = parts.length - 1;

        editor.value = parts.join(replacement);

        editor.dispatchEvent(new Event("input"));

        findDialog.close();

        saveStatus.textContent =
            `${count} occurrences replaced`;

    });

// ========================================
// KEYBOARD SHORTCUTS
// ========================================

document.addEventListener("keydown", event => {

    if (!event.ctrlKey) return;

    switch (event.key.toLowerCase()) {

        case "s":

            event.preventDefault();

            saveDocument(event.shiftKey);

            break;

        case "o":

            event.preventDefault();

            if (!openDialog.open && !findDialog.open) {

                showOpenDialog();

            }

            break;

        case "n":

            event.preventDefault();

            newDocument();

            break;

        case "f":

            event.preventDefault();

            if (!findDialog.open && !openDialog.open) {

                findDialog.showModal();

            }

            break;

    }

});

window.addEventListener("beforeunload", event => {

    if (unsavedChanges) {

        event.preventDefault();

        event.returnValue = "";

    }

});

// ========================================
// INITIALISE
// ========================================

updateTitle();

updateCounters();