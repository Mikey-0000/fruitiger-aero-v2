// ========================================
// AERO OS START MENU
// ========================================

const startButton = document.getElementById("start-button");

const startMenu = document.getElementById("start-menu");

// Toggle Start Menu

startButton.addEventListener("click", () => {

    if (startMenu.style.display === "block") {

        startMenu.style.display = "none";

    } else {

        startMenu.style.display = "block";

    }

});

// Close Start Menu when clicking elsewhere

document.addEventListener("click", event => {

    if (

        !startMenu.contains(event.target) &&

        !startButton.contains(event.target)

    ) {

        startMenu.style.display = "none";

    }

});

// Close Start Menu when interacting with an iframe

window.addEventListener("blur", () => {

    setTimeout(() => {

        if (document.activeElement?.tagName === "IFRAME") {

            startMenu.style.display = "none";

        }

    }, 0);

});

// Close Start Menu using Escape

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        startMenu.style.display = "none";

    }

});
/* ========================================
   PINNED TASKBAR APPLICATIONS
   ======================================== */

document.querySelectorAll(".pinned-app").forEach(button => {

    button.addEventListener("click", () => {

        const app = button.dataset.app;

        const launcher = document.getElementById(
            `${app}-launch`
        );

        if (launcher) {
            launcher.click();
        }

    });

});