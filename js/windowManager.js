
// ========================================
// AERO OS WINDOW MANAGER
// ========================================

const applications = {};

let highestZIndex = 10;
let activeDrag = null;

// ========================================
// REGISTER APPLICATION
// ========================================

function registerApplication(appID) {

    const app = {

        id: appID,

        icon: document.getElementById(`${appID}-icon`),

        window: document.getElementById(`${appID}-window`),

        launcher: document.getElementById(`${appID}-launch`),

        task: document.getElementById(`${appID}-task`),

        close: document.getElementById(`${appID}-close`),

        minimise: document.getElementById(`${appID}-minimise`),

        maximise: document.getElementById(`${appID}-maximise`),

        previousLeft: "",

        previousTop: "",

        isOpen: false

    };

    if (!app.window) return;

    app.titleBar = app.window.querySelector(
        ".window-titlebar"
    );

    applications[appID] = app;

    // Initially hide application

    app.window.style.display = "none";

    if (app.task) {

        app.task.style.display = "none";

    }

    // Desktop shortcut

    if (app.icon) {

        app.icon.addEventListener("dblclick", () => {

            openApplication(appID);

        });

    }

    // Start menu launcher

    if (app.launcher) {

        app.launcher.addEventListener("click", () => {

            openApplication(appID);

            document.getElementById("start-menu")
                .style.display = "none";

        });

    }

    // Close button

    if (app.close) {

        app.close.addEventListener("click", () => {

            closeApplication(appID);

        });

    }

    // Minimise button

    if (app.minimise) {

        app.minimise.addEventListener("click", () => {

            minimiseApplication(appID);

        });

    }

    // Maximise button

    if (app.maximise) {

        app.maximise.addEventListener("click", () => {

            maximiseApplication(appID);

        });

    }

    // Taskbar button

    if (app.task) {

        app.task.addEventListener("click", () => {

            toggleApplication(appID);

        });

    }

    // Bring window to front

    app.window.addEventListener("pointerdown", () => {

        bringToFront(appID);

    });

    // Window dragging

    if (app.titleBar) {

        app.titleBar.addEventListener("pointerdown", event => {

            startDragging(event, appID);

        });

        app.titleBar.addEventListener("dblclick", event => {

            if (event.target.closest(".window-controls")) {

                return;

            }

            maximiseApplication(appID);

        });

    }

}

// ========================================
// OPEN APPLICATION
// ========================================

function openApplication(appID) {

    const app = applications[appID];

    if (!app) return;

    const wasVisible = app.window.style.display === "flex";

    app.window.style.display = "flex";

    app.isOpen = true;

    if (!wasVisible) cascadeWindow(app);

    if (app.task) {

        app.task.style.display = "flex";

    }

    bringToFront(appID);

    if (!wasVisible) {

        window.dispatchEvent(new CustomEvent("aero:window-open", { detail: appID }));

    }

}

// ========================================
// CASCADE: a newly opened window steps down-right until it no longer sits on top of another one
// ========================================

function cascadeWindow(app) {

    const win = app.window;

    if (win.classList.contains("maximised") || document.documentElement.dataset.phone === "on") return;

    const others = Object.values(applications).filter(o => o !== app && o.isOpen && o.window.style.display === "flex" && !o.window.classList.contains("maximised")).map(o => o.window.getBoundingClientRect());

    let left = parseFloat(win.style.left), top = parseFloat(win.style.top);

    if (!isFinite(left)) left = parseFloat(getComputedStyle(win).left) || 130;

    if (!isFinite(top)) top = parseFloat(getComputedStyle(win).top) || 100;

    const w = win.offsetWidth || 640, h = win.offsetHeight || 420, maxL = Math.max(20, window.innerWidth - w - 12), maxT = Math.max(20, window.innerHeight - h - 60);

    for (let i = 0; i < 24 && others.some(r => Math.abs(r.left - left) < 14 && Math.abs(r.top - top) < 14); i++) {

        left += 34;

        top += 30;

        if (left > maxL || top > maxT) { left = 50 + (i % 5) * 12; top = 40 + (i % 5) * 12; }

    }

    win.style.left = `${Math.round(Math.max(0, Math.min(left, maxL)))}px`;

    win.style.top = `${Math.round(Math.max(0, Math.min(top, maxT)))}px`;

}

// ========================================
// CLOSE APPLICATION
// ========================================

function closeApplication(appID) {

    const app = applications[appID];

    if (!app || app.leaving) return;

    window.dispatchEvent(new CustomEvent("aero:window-close", { detail: appID }));

    flyToTaskbar(app, () => {

        app.window.style.display = "none";

        app.window.classList.remove("is-active");

        app.task?.classList.remove("is-active");

        app.isOpen = false;

        if (app.task) {

            app.task.style.display = "none";

        }

    });

}

// ========================================
// MINIMISE APPLICATION
// ========================================

function minimiseApplication(appID) {

    const app = applications[appID];

    if (!app || app.leaving) return;

    window.dispatchEvent(new CustomEvent("aero:window-minimise", { detail: appID }));

    flyToTaskbar(app, () => {

        app.window.style.display = "none";

        app.window.classList.remove("is-active");

        app.task?.classList.remove("is-active");

    });

}

// ========================================
// SHRINK-TO-TASKBAR ANIMATION
// ========================================

function flyToTaskbar(app, done) {

    const win = app.window;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || typeof win.animate !== "function") {

        done();

        return;

    }

    const target =
        (app.task && app.task.style.display !== "none" ? app.task : null) ||
        document.querySelector(`.pinned-app[data-app="${app.id}"]`);

    const from = win.getBoundingClientRect();

    const to = target
        ? target.getBoundingClientRect()
        : { left: innerWidth / 2, top: innerHeight, width: 0, height: 0 };

    const dx = to.left + to.width / 2 - (from.left + from.width / 2);

    const dy = to.top + to.height / 2 - (from.top + from.height / 2);

    app.leaving = true;

    win.classList.add("is-leaving");

    // v2.8: a genie squeeze. The lower edge is pulled toward the button first,
    // so the window narrows into a funnel while it slides down.

    const tx = Math.max(8, Math.min(92, ((to.left + to.width / 2 - from.left) / Math.max(1, from.width)) * 100));

    const full = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

    const animation = win.animate(
        [
            { transform: "none", opacity: 1, filter: "blur(0px)", clipPath: full },
            { transform: `translate(${dx * 0.18}px, ${dy * 0.35}px) scale(0.92, 0.86)`, opacity: 1, filter: "blur(0px)", clipPath: `polygon(0% 0%, 100% 0%, ${tx + 14}% 100%, ${tx - 14}% 100%)`, offset: 0.4 },
            { transform: `translate(${dx * 0.7}px, ${dy * 0.78}px) scale(0.5, 0.42)`, opacity: 0.8, filter: "blur(1px)", clipPath: `polygon(${tx - 24}% 0%, ${tx + 24}% 0%, ${tx + 5}% 100%, ${tx - 5}% 100%)`, offset: 0.78 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0, filter: "blur(2px)", clipPath: `polygon(${tx - 6}% 0%, ${tx + 6}% 0%, ${tx}% 100%, ${tx}% 100%)` }
        ],
        { duration: 440, easing: "cubic-bezier(0.5, 0, 0.75, 0.3)" }
    );

    let finished = false;

    const finish = () => {

        if (finished) return;

        finished = true;

        win.classList.remove("is-leaving");

        app.leaving = false;

        done();

        if (target) rippleAt(target);

    };

    animation.onfinish = finish;
    animation.oncancel = finish;

    setTimeout(finish, 560);

}

// A glassy ripple ring on a taskbar button

function rippleAt(element) {

    const rect = element.getBoundingClientRect();

    if (!rect.width) return;

    const ring = document.createElement("span");

    ring.className = "taskbar-ripple";

    ring.style.left = `${rect.left + rect.width / 2}px`;

    ring.style.top = `${rect.top + rect.height / 2}px`;

    document.body.appendChild(ring);

    ring.addEventListener("animationend", () => ring.remove(), { once: true });

    setTimeout(() => ring.remove(), 900);

}

// ========================================
// MAXIMISE AND RESTORE
// ========================================

function maximiseApplication(appID) {

    const app = applications[appID];

    if (!app) return;

    if (app.window.classList.contains("maximised")) {

        app.window.classList.remove("maximised");

        app.window.style.left = app.previousLeft;

        app.window.style.top = app.previousTop;

        if (app.maximise) {

            app.maximise.textContent = "□";

        }

    } else {

        app.previousLeft = app.window.style.left;

        app.previousTop = app.window.style.top;

        app.window.style.left = "";

        app.window.style.top = "";

        app.window.classList.add("maximised");

        if (app.maximise) {

            app.maximise.textContent = "❐";

        }

    }

    bringToFront(appID);

}

// ========================================
// TASKBAR TOGGLE
// ========================================

function toggleApplication(appID) {

    const app = applications[appID];

    if (!app) return;

    if (app.window.style.display === "flex") {

        if (
            Number(app.window.style.zIndex) === highestZIndex
        ) {

            minimiseApplication(appID);

        } else {

            bringToFront(appID);

        }

    } else {

        openApplication(appID);

    }

}

// ========================================
// WINDOW FOCUS
// ========================================

function bringToFront(appID) {

    const app = applications[appID];

    if (!app) return;

    // Keep application windows below the taskbar

    if (highestZIndex >= 900) {

        const sortedApps = Object.values(applications)
            .sort((a, b) => {

                return Number(a.window.style.zIndex || 10) -
                    Number(b.window.style.zIndex || 10);

            });

        highestZIndex = 10;

        sortedApps.forEach(application => {

            application.window.style.zIndex =
                ++highestZIndex;

        });

    }

    highestZIndex++;

    app.window.style.zIndex = highestZIndex;

    setActiveApplication(appID);

}

// Mark the focused window and its taskbar button

function setActiveApplication(activeID) {

    Object.values(applications).forEach(application => {

        const isActive = application.id === activeID;

        application.window.classList.toggle("is-active", isActive);

        application.task?.classList.toggle("is-active", isActive);

    });

}

// ========================================
// WINDOW DRAGGING
// ========================================

function startDragging(event, appID) {

    const app = applications[appID];

    if (!app) return;

    if (event.button !== 0) return;

    if (event.target.closest(".window-controls")) return;

    if (app.window.classList.contains("maximised")) return;

    const bounds = app.window.getBoundingClientRect();

    activeDrag = {

        app: app,

        offsetX: event.clientX - bounds.left,

        offsetY: event.clientY - bounds.top

    };

    bringToFront(appID);

    app.window.classList.add("is-dragging");

    // Prevent embedded applications interrupting dragging

    document.querySelectorAll(".app-window iframe")
        .forEach(frame => {

            frame.style.pointerEvents = "none";

        });

    event.preventDefault();

}

// Move window (batched into one write per frame)

let dragFrame = 0;
let dragX = 0;
let dragY = 0;

function applyDrag() {

    dragFrame = 0;

    if (!activeDrag) return;

    activeDrag.app.window.style.left = `${dragX}px`;

    activeDrag.app.window.style.top = `${dragY}px`;

    // Drives the moving glass reflection and the bubble trail

    activeDrag.app.window.style.setProperty(
        "--sheen",
        (dragX / Math.max(1, window.innerWidth)).toFixed(3)
    );

    window.aeroFX?.trail?.(
        dragX + activeDrag.offsetX,
        dragY + activeDrag.offsetY
    );

}

document.addEventListener("pointermove", event => {

    if (!activeDrag) return;

    if (event.buttons !== 1) {

        stopDragging();

        return;

    }

    const app = activeDrag.app;

    const maxX = Math.max(0, window.innerWidth - app.window.offsetWidth);

    const maxY = Math.max(
        0,
        window.innerHeight - app.window.offsetHeight - 48
    );

    dragX = Math.max(0, Math.min(event.clientX - activeDrag.offsetX, maxX));

    dragY = Math.max(0, Math.min(event.clientY - activeDrag.offsetY, maxY));

    if (!dragFrame) {

        dragFrame = requestAnimationFrame(applyDrag);

    }

});

// Stop dragging

function stopDragging() {

    if (activeDrag) {

        applyDrag();

        activeDrag.app.window.classList.remove("is-dragging");

    }

    activeDrag = null;

    document.querySelectorAll(".app-window iframe")
        .forEach(frame => {

            frame.style.pointerEvents = "";

        });

}

document.addEventListener("pointerup", stopDragging);

document.addEventListener("pointercancel", stopDragging);

window.addEventListener("blur", stopDragging);

// ========================================
// REGISTER AERO OS APPLICATIONS
// ========================================

registerApplication("aero-net");

registerApplication("explorer");
// ========================================
// RECYCLE BIN SHORTCUT
// ========================================

const recycleBinIcon = document.getElementById("recycle-bin-icon");

function openRecycleBin() {

    openApplication("explorer");

    const explorerFrame =
        document.getElementById("explorer-browser");

    function navigateToRecycleBin() {

        explorerFrame.contentWindow.navigateTo("recycle");

    }

    if (
        typeof explorerFrame.contentWindow.navigateTo === "function"
    ) {

        navigateToRecycleBin();

    } else {

        explorerFrame.addEventListener(
            "load",
            navigateToRecycleBin,
            { once: true }
        );

    }

    document.getElementById("start-menu")
        .style.display = "none";

}

recycleBinIcon.addEventListener("dblclick", openRecycleBin);
registerApplication("media-player");
registerApplication("notepad");
registerApplication("settings");
