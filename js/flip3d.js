
/* ========================================
   AERO FLIP 3D V2.0
   Live Window Engine
   Created by Mikey0000
   ======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const desktop = document.getElementById("desktop");

    const overlay = document.getElementById("flip3d-overlay");

    const stage = document.getElementById("flip3d-stage");

    const title = document.getElementById("flip3d-title");

    const counter = document.getElementById("flip3d-counter");

    const flipButton = document.getElementById("flip3d-button");

    const previousButton =
        document.getElementById("flip3d-previous");

    const nextButton =
        document.getElementById("flip3d-next");

    const selectButton =
        document.getElementById("flip3d-select");

    let openApps = [];

    // Pointer parallax: the whole stack leans toward the mouse
    let pointerYaw = 0;
    let pointerPitch = 0;
    let tiltFrame = 0;

    let selectedIndex = 0;

    let isActive = false;

    let lastFocusedElement = null;

    let lastWheelTime = 0;

    let inertElements = [];

    const savedWindows = new Map();


    /* ====================================
       APPLICATION NAMES
       ==================================== */

    const appNames = {

        "aero-net": "Aero Net",

        "explorer": "File Explorer",

        "media-player": "Aero Media Player",

        "notepad": "Aero Notepad",

        "settings": "AERO System Settings"

    };


    /* ====================================
       FIND RUNNING APPLICATIONS
       ==================================== */

    function getOpenApplications() {

        return Object.values(applications)

            .filter(app => app.isOpen && !app.window.classList.contains("vd-hidden"))

            .sort((a, b) => {

                return Number(
                    b.window.style.zIndex || 0
                ) - Number(
                    a.window.style.zIndex || 0
                );

            });

    }


    /* ====================================
       SAVE ORIGINAL WINDOW STATES
       ==================================== */

    function saveWindowStates() {

        savedWindows.clear();

        openApps.forEach(app => {

            const element = app.window;

            const originalStyle =
                element.getAttribute("style");

            const wasMinimised =
                element.style.display === "none";

            /*
                Temporarily display minimised windows
                to measure their original dimensions.
            */

            if (wasMinimised) {

                element.style.display = "flex";

            }

            const width = element.offsetWidth;

            const height = element.offsetHeight;

            savedWindows.set(app.id, {

                style: originalStyle,

                width: width || 800,

                height: height || 500,

                minimised: wasMinimised

            });

            element.classList.add("flip3d-live");

            element.style.setProperty(

                "--flip-width",

                `${width || 800}px`

            );

            element.style.setProperty(

                "--flip-height",

                `${height || 500}px`

            );

        });

    }


    /* ====================================
       RESTORE ORIGINAL WINDOW STATES
       ==================================== */

    function restoreWindowStates() {

        openApps.forEach(app => {

            const element = app.window;

            const saved = savedWindows.get(app.id);

            if (!saved) return;

            element.classList.remove(

                "flip3d-live",

                "flip3d-selected"

            );

            if (saved.style === null) {

                element.removeAttribute("style");

            } else {

                element.setAttribute(

                    "style",

                    saved.style

                );

            }

        });

        savedWindows.clear();

    }


    /* ====================================
       LIVE 3D TRANSFORM ENGINE
       ==================================== */

    function updateWindows() {

        if (!isActive) return;

        const desktopWidth = desktop.clientWidth;

        const desktopHeight = desktop.clientHeight;

        openApps.forEach((app, index) => {

            const element = app.window;

            const saved = savedWindows.get(app.id);

            if (!saved) return;

            const distance =

                (
                    index -
                    selectedIndex +
                    openApps.length
                ) % openApps.length;

            const isSelected = distance === 0;


            /* Window spacing */

            const spacing = Math.min(

                190,

                desktopWidth * 0.13

            );

            const translateX =

                distance * spacing -
                Math.min(100, desktopWidth * 0.06);


            /* Vertical position */

            const translateY = distance * -15;


            /* 3D depth */

            const translateZ = distance * -210;


            /* Window rotation */

            const rotationY = (isSelected ? -18 : -35) + pointerYaw * (isSelected ? 1 : 0.6);

            const rotationX = 4 + pointerPitch;


            /* Fit windows inside the desktop */

            const fitScale = Math.min(

                desktopWidth * 0.62 / saved.width,

                desktopHeight * 0.55 / saved.height,

                1

            );

            const scale =

                fitScale *
                Math.max(0.65, 1 - distance * 0.07);


            /* Apply 3D transformation */

            element.style.transform = `

                translate(-50%, -50%)

                translate3d(

                    ${translateX}px,

                    ${translateY}px,

                    ${translateZ}px

                )

                rotateY(${rotationY}deg)

                rotateX(${rotationX}deg)

                scale(${scale})

            `;


            /* Window stacking order */

            element.style.zIndex = 100 - distance;


            /* Fade distant windows */

            element.style.opacity =

                distance > 3

                    ? "0"

                    : String(
                        Math.max(0.45, 1 - distance * 0.16)
                    );


            /* Highlight selected window */

            element.classList.toggle(

                "flip3d-selected",

                isSelected

            );

        });


        /* Update selected application details */

        const selected = openApps[selectedIndex];

        if (!selected) return;

        const saved = savedWindows.get(selected.id);

        title.textContent =

            appNames[selected.id] ||

            selected.id;

        counter.textContent =

            `${selectedIndex + 1} / ${openApps.length}` +

            (saved?.minimised ? " · Minimised" : "");

        previousButton.disabled = openApps.length < 2;

        nextButton.disabled = openApps.length < 2;

    }


    /* ====================================
       OPEN FLIP 3D
       ==================================== */

    function openFlip3D() {

        if (isActive) return;

        document.querySelectorAll(".tray-flyout, .x-panel, #snap-flyout, #x-switcher").forEach(el => { el.hidden = true; });

        openApps = getOpenApplications();

        if (openApps.length === 0) {

            if (typeof window.aeroNotify === "function") {

                window.aeroNotify(

                    "AERO Flip 3D",

                    "Open an application first."

                );

            } else {

                alert("Open an application first.");

            }

            return;

        }

        lastFocusedElement = document.activeElement;

        selectedIndex = 0;

        isActive = true;


        /* Close Start menu */

        document.getElementById("start-menu")
            .style.display = "none";


        /* Stop active window dragging */

        if (typeof stopDragging === "function") {

            stopDragging();

        }


        /* Save window positions and dimensions */

        saveWindowStates();


        /* Activate the 3D desktop */

        desktop.classList.add("flip3d-active");


        /* Disable background interaction */

        inertElements = [];

        Array.from(desktop.children).forEach(element => {

            if (element !== overlay && !element.inert) {

                element.inert = true;

                inertElements.push(element);

            }

        });


        /* Display the switcher */

        overlay.hidden = false;

        updateWindows();

        selectButton.focus();

    }


    /* ====================================
       CLOSE FLIP 3D
       ==================================== */

    function closeFlip3D(restoreFocus = true) {

        pointerYaw = 0;
        pointerPitch = 0;

        if (!isActive) return;

        isActive = false;

        overlay.hidden = true;


        /* Restore every original window */

        restoreWindowStates();

        desktop.classList.remove("flip3d-active");


        /* Re-enable desktop interaction */

        inertElements.forEach(element => {

            element.inert = false;

        });

        inertElements = [];


        /* Restore keyboard focus */

        if (restoreFocus) {

            lastFocusedElement?.focus({

                preventScroll: true

            });

        }

    }


    /* ====================================
       APPLICATION NAVIGATION
       ==================================== */

    function navigate(direction) {

        if (!isActive || openApps.length === 0) {

            return;

        }

        selectedIndex = (

            selectedIndex +

            direction +

            openApps.length

        ) % openApps.length;

        updateWindows();

    }


    /* ====================================
       SELECT APPLICATION
       ==================================== */

    function selectApplication() {

        if (!isActive) return;

        const app = openApps[selectedIndex];

        if (!app) return;


        /* Restore normal desktop */

        closeFlip3D(false);


        /* Open the selected application */

        openApplication(app.id);

        app.window.tabIndex = -1;

        app.window.focus({

            preventScroll: true

        });

    }


    /* ====================================
       TASKBAR BUTTON
       ==================================== */

    flipButton.addEventListener("click", () => {

        if (isActive) {

            closeFlip3D();

        } else {

            openFlip3D();

        }

    });


    /* Navigation buttons */

    previousButton.addEventListener("click", () => {

        navigate(-1);

    });

    nextButton.addEventListener("click", () => {

        navigate(1);

    });

    selectButton.addEventListener(

        "click",

        selectApplication

    );


    /* ====================================
       LIVE WINDOW CLICK DETECTION
       ==================================== */

    stage.addEventListener("click", event => {

        if (!isActive) return;

        const orderedApps = openApps

            .map((app, index) => ({

                app,

                index

            }))

            .sort((a, b) => {

                return Number(b.app.window.style.zIndex) -

                    Number(a.app.window.style.zIndex);

            });

        for (const item of orderedApps) {

            const element = item.app.window;

            if (Number(element.style.opacity) === 0) {

                continue;

            }

            const bounds = element.getBoundingClientRect();

            const insideWindow =

                event.clientX >= bounds.left &&

                event.clientX <= bounds.right &&

                event.clientY >= bounds.top &&

                event.clientY <= bounds.bottom;

            if (!insideWindow) continue;

            if (item.index === selectedIndex) {

                selectApplication();

            } else {

                selectedIndex = item.index;

                updateWindows();

            }

            return;

        }

        closeFlip3D();

    });


    /* ====================================
       KEYBOARD CONTROLS
       ==================================== */

    function handleKeyboard(event) {

        if (

            event.altKey &&

            event.code === "KeyQ"

        ) {

            event.preventDefault();

            event.stopPropagation();

            if (event.repeat) return;

            if (isActive) {

                navigate(1);

            } else {

                openFlip3D();

            }

            return;

        }

        if (!isActive) return;

        switch (event.key) {

            case "ArrowRight":

            case "ArrowDown":

                event.preventDefault();

                navigate(1);

                break;


            case "ArrowLeft":

            case "ArrowUp":

                event.preventDefault();

                navigate(-1);

                break;


            case "Enter":

                event.preventDefault();

                selectApplication();

                break;


            case "Escape":

                event.preventDefault();

                closeFlip3D();

                break;


            case "Tab":

                event.preventDefault();

                navigate(event.shiftKey ? -1 : 1);

                break;

        }

    }

    document.addEventListener(

        "keydown",

        handleKeyboard,

        true

    );


    /* ====================================
       EMBEDDED APPLICATION SUPPORT
       ==================================== */

    function bindFrameKeyboard(frame) {

        try {

            const frameDocument = frame.contentDocument;

            if (!frameDocument) return;

            frameDocument.removeEventListener(

                "keydown",

                handleKeyboard,

                true

            );

            frameDocument.addEventListener(

                "keydown",

                handleKeyboard,

                true

            );

        } catch {

            // Cross-origin iframe protection.

        }

    }

    document.querySelectorAll(".app-window iframe")

        .forEach(frame => {

            bindFrameKeyboard(frame);

            frame.addEventListener("load", () => {

                bindFrameKeyboard(frame);

            });

        });


    /* ====================================
       POINTER TILT
       ==================================== */

    document.addEventListener("pointermove", event => {

        if (!isActive) return;

        const nx = event.clientX / window.innerWidth * 2 - 1;
        const ny = event.clientY / window.innerHeight * 2 - 1;

        pointerYaw = nx * 14;
        pointerPitch = -ny * 7;

        cancelAnimationFrame(tiltFrame);

        tiltFrame = requestAnimationFrame(updateWindows);

    });

    /* ====================================
       MOUSE WHEEL NAVIGATION
       ==================================== */

    overlay.addEventListener("wheel", event => {

        if (!isActive) return;

        event.preventDefault();

        const now = Date.now();

        if (now - lastWheelTime < 300) {

            return;

        }

        lastWheelTime = now;

        navigate(event.deltaY > 0 ? 1 : -1);

    }, {

        passive: false

    });


    /* ====================================
       RESPONSIVE WINDOW TRANSFORMS
       ==================================== */

    window.addEventListener("resize", () => {

        if (isActive) {

            updateWindows();

        }

    });


    /* ====================================
       PUBLIC API
       ==================================== */

    window.aeroFlip3D = {

        open: openFlip3D,

        close: closeFlip3D,

        next: () => navigate(1),

        previous: () => navigate(-1),

        select: selectApplication,

        isActive: () => isActive

    };

});
