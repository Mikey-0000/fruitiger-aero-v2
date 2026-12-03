/* ========================================
   AERO OS - EXPERIENCE ENGINE (v2)
   Lightweight: everything pointer-driven is
   batched into a single requestAnimationFrame
   and only touches compositor properties.
   ======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const desktop = document.getElementById("desktop");
    const taskbar = document.getElementById("taskbar");
    const pinnedApps = [...document.querySelectorAll(".pinned-app")];

    if (!desktop) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    /* ========================================
       POINTER FRAME (dock zoom + cursor light)
       ======================================== */

    const light = document.createElement("div");

    light.className = "aero-cursor-light";

    light.setAttribute("aria-hidden", "true");

    desktop.prepend(light);

    let pointerX = -1000;
    let pointerY = -1000;
    let frameQueued = false;
    let dockActive = false;

    function paintPointer() {

        frameQueued = false;

        light.style.transform =
            `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;

        // Dock magnification only runs while the pointer is near the taskbar

        const nearDock = pointerY > window.innerHeight - 150;

        if (reducedMotion.matches || (!nearDock && !dockActive)) return;

        dockActive = nearDock;

        for (const app of pinnedApps) {

            const rect = app.getBoundingClientRect();

            const distance = nearDock
                ? Math.hypot(
                    pointerX - (rect.left + rect.width / 2),
                    pointerY - (rect.top + rect.height / 2)
                )
                : Infinity;

            const scale = 1 + Math.max(0, 1 - distance / 110) * 0.38;

            app.style.setProperty("--dock-scale", scale.toFixed(3));

            // Spotlight follows the pointer across each icon

            app.style.setProperty(
                "--spot-x",
                `${Math.max(0, Math.min(100, ((pointerX - rect.left) / rect.width) * 100))}%`
            );

        }

    }

    document.addEventListener("pointermove", event => {

        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!frameQueued) {

            frameQueued = true;

            requestAnimationFrame(paintPointer);

        }

    }, { passive: true });

    document.addEventListener("pointerleave", () => {

        pointerY = -1000;

        if (!frameQueued) {

            frameQueued = true;

            requestAnimationFrame(paintPointer);

        }

    });

    /* ========================================
       SYSTEM NOTIFICATIONS
       ======================================== */

    const TOAST_MS = 4200;

    function notify(title, message) {

        // Keep the stack tidy: at most three toasts

        const existing = desktop.querySelectorAll(".aero-notification");

        if (existing.length >= 3) existing[0].remove();

        const notification = document.createElement("div");

        notification.className = "aero-notification";

        notification.setAttribute("role", "status");

        notification.style.setProperty("--toast-ms", `${TOAST_MS}ms`);

        const orb = document.createElement("span");
        const body = document.createElement("div");
        const heading = document.createElement("h3");
        const description = document.createElement("p");
        const timer = document.createElement("i");

        orb.className = "toast-orb";
        orb.textContent = "A";
        timer.className = "toast-timer";

        heading.textContent = title;
        description.textContent = message;

        body.append(heading, description);

        notification.append(orb, body, timer);

        desktop.appendChild(notification);

        setTimeout(() => {

            notification.classList.add("leaving");

            setTimeout(() => notification.remove(), 400);

        }, TOAST_MS);

    }

    window.aeroNotify = notify;

    setTimeout(() => {

        notify(
            "Welcome to AERO OS",
            "Pop the bubbles. Press Alt + Q for Flip 3D."
        );

    }, 1200);

    /* ========================================
       KEYBOARD SHORTCUTS (Alt + 1-5)
       ======================================== */

    const shortcuts = {

        "1": "aero-net",
        "2": "explorer",
        "3": "media-player",
        "4": "notepad",
        "5": "settings"

    };

    document.addEventListener("keydown", event => {

        if (!event.altKey || event.ctrlKey || event.metaKey) return;

        const app = shortcuts[event.key];

        if (!app) return;

        const launcher = document.getElementById(`${app}-launch`);

        if (launcher) {

            event.preventDefault();
            launcher.click();

        }

    });

    console.log(
        "%c AERO OS v2 - Experience Engine Online ",
        "background:#126b83;color:white;padding:10px;"
    );

});
