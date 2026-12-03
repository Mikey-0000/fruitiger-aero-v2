
/* ========================================
   AERO GADGET ENGINE
   Created by Mikey0000
   ======================================== */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "aeroDesktopGadgetsV1";
    const NOTES_KEY = "aeroGadgetNotes";

    const desktop = document.getElementById("desktop");

    const sidebar = document.getElementById("gadget-sidebar");

    const container = document.getElementById("gadget-container");

    const gallery = document.getElementById("gadget-gallery");

    const galleryGrid = document.getElementById("gadget-gallery-grid");

    const showButton = document.getElementById("show-gadgets-button");

    const startedAt = Date.now();

    let photoIndex = 0;
    let calendarDate = "";

    const photos = [
        "assets/wallpapers/default.webp",
        "assets/wallpapers/american-aqua.webp",
        "assets/wallpapers/green-grass.webp",
        "assets/wallpapers/fish-family.webp"
    ];


    /* ====================================
       AVAILABLE GADGETS
       ==================================== */

    const gadgets = {

        clock: {
            name: "Analogue Clock",
            icon: "🕰️"
        },

        calendar: {
            name: "Calendar",
            icon: "📅"
        },

        weather: {
            name: "Weather",
            icon: "☀️"
        },

        monitor: {
            name: "System Monitor",
            icon: "📊"
        },

        notes: {
            name: "Sticky Notes",
            icon: "📝"
        },

        photos: {
            name: "Photo Slideshow",
            icon: "🖼️"
        },

        digital: {
            name: "Digital Clock",
            icon: "⏱️"
        }

    };


    /* ====================================
       STORAGE
       ==================================== */

    function readStorage(key, fallback) {

        try {

            return localStorage.getItem(key) ?? fallback;

        } catch {

            return fallback;

        }

    }


    function writeStorage(key, value) {

        try {

            localStorage.setItem(key, value);

        } catch (error) {

            console.warn("Unable to save gadget data.", error);

        }

    }


    function loadState() {

        const defaults = {

            visible: true,

            active: [
                "clock",
                "weather",
                "calendar"
            ],

            positions: {}

        };

        try {

            const saved = JSON.parse(
                readStorage(STORAGE_KEY, "null")
            );

            if (!saved) {

                return defaults;

            }

            return {

                visible: saved.visible !== false,

                active: Array.isArray(saved.active)
                    ? [...new Set(saved.active)].filter(
                        id => Object.hasOwn(gadgets, id)
                    )
                    : defaults.active,

                positions: saved.positions || {}

            };

        } catch {

            return defaults;

        }

    }


    let state = loadState();


    function saveState() {

        writeStorage(
            STORAGE_KEY,
            JSON.stringify(state)
        );

    }


    /* ====================================
       GADGET TEMPLATES
       ==================================== */

    function getTemplate(id) {

        switch (id) {

            case "clock":

                return `
                    <div class="clock-face">

                        <div class="clock-numbers"></div>

                        <div class="clock-hand hour-hand"></div>

                        <div class="clock-hand minute-hand"></div>

                        <div class="clock-hand second-hand"></div>

                        <div class="clock-centre"></div>

                        <div class="clock-reflection"></div>

                    </div>

                    <div class="clock-caption">
                        AERO TIME
                    </div>
                `;


            case "calendar":

                return `
                    <div class="calendar-month"></div>

                    <div class="calendar-grid"></div>
                `;


            case "weather":

                return `
                    <div class="weather-main">

                        <span class="weather-icon">☀️</span>

                        <span class="weather-temperature">
                            24°C
                        </span>

                    </div>

                    <div class="weather-location">
                        Aero Paradise
                    </div>

                    <div class="weather-description">
                        Sunny · Clear skies
                    </div>

                    <div class="weather-demo">
                        Simulated weather
                    </div>
                `;


            case "monitor":

                return `
                    <div class="monitor-label">

                        <span>JS HEAP</span>

                        <span id="heap-value">--</span>

                    </div>

                    <div class="monitor-track">

                        <div
                            id="heap-meter"
                            class="monitor-fill">
                        </div>

                    </div>

                    <div class="monitor-info">

                        <div id="monitor-cores"></div>

                        <div id="monitor-memory"></div>

                        <div id="monitor-resolution"></div>

                        <div id="monitor-uptime"></div>

                    </div>
                `;


            case "notes":

                return `
                    <textarea
                        class="gadget-notes"
                        aria-label="Sticky notes"
                        placeholder="Write something...">
                    </textarea>

                    <div class="notes-status">
                        Automatically saved
                    </div>
                `;


            case "photos":

                return `
                    <img
                        class="gadget-photo"
                        alt="AERO wallpaper">

                    <div class="photo-controls">

                        <button
                            class="photo-previous"
                            title="Previous photograph">
                            ←
                        </button>

                        <span class="photo-count"></span>

                        <button
                            class="photo-next"
                            title="Next photograph">
                            →
                        </button>

                    </div>
                `;


            case "digital":

                return `
                    <div class="digital-time">
                        00:00:00
                    </div>

                    <div class="digital-date"></div>

                    <div class="digital-uptime"></div>
                `;


            default:

                return "";

        }

    }


    /* ====================================
       CREATE GADGET
       ==================================== */

    function createGadget(id) {

        const gadget = document.createElement("article");

        gadget.className = `aero-gadget ${id}-gadget`;

        gadget.dataset.gadget = id;

        gadget.id = `gadget-${id}`;

        gadget.innerHTML = `

            <div class="gadget-heading">

                <span>${gadgets[id].name}</span>

                <button
                    class="gadget-drag"
                    title="Drag gadget"
                    aria-label="Drag ${gadgets[id].name}">
                    ⠿
                </button>

                <button
                    class="gadget-close"
                    title="Remove gadget"
                    aria-label="Remove ${gadgets[id].name}">
                    ×
                </button>

            </div>

            ${getTemplate(id)}

        `;

        gadget.querySelector(".gadget-close")
            .addEventListener("click", () => {

                removeGadget(id);

            });


        /* Restore detached position */

        const position = state.positions[id];

        if (
            position &&
            Number.isFinite(position.x) &&
            Number.isFinite(position.y)
        ) {

            gadget.classList.add("detached");

            desktop.appendChild(gadget);

            setPosition(
                gadget,
                position.x,
                position.y
            );

        } else {

            container.appendChild(gadget);

        }

        initialiseGadget(gadget, id);

        enableDragging(gadget);

    }


    /* ====================================
       INITIALISE GADGET
       ==================================== */

    function initialiseGadget(gadget, id) {

        if (id === "clock") {

            createClockNumbers(gadget);

        }


        if (id === "calendar") {

            updateCalendar();

        }


        if (id === "notes") {

            const textarea = gadget.querySelector(
                ".gadget-notes"
            );

            textarea.value = readStorage(
                NOTES_KEY,
                ""
            );

            textarea.addEventListener("input", () => {

                writeStorage(
                    NOTES_KEY,
                    textarea.value
                );

            });

        }


        if (id === "photos") {

            gadget.querySelector(".photo-previous")
                .addEventListener("click", () => {

                    changePhoto(-1);

                });

            gadget.querySelector(".photo-next")
                .addEventListener("click", () => {

                    changePhoto(1);

                });

            updatePhoto();

        }

        updateGadgets();

    }


    /* ====================================
       ADD AND REMOVE GADGETS
       ==================================== */

    function addGadget(id) {

        if (
            !Object.hasOwn(gadgets, id) ||
            state.active.includes(id)
        ) {

            return;

        }

        state.active.push(id);

        createGadget(id);

        saveState();

        renderGallery();

        if (!state.visible) {

            setSidebarVisible(true);

        }

    }


    function removeGadget(id) {

        document.getElementById(`gadget-${id}`)
            ?.remove();

        state.active = state.active.filter(
            gadget => gadget !== id
        );

        delete state.positions[id];

        saveState();

        renderGallery();

    }


    /* ====================================
       GADGET GALLERY
       ==================================== */

    function renderGallery() {

        galleryGrid.innerHTML = "";

        Object.entries(gadgets).forEach(
            ([id, gadget]) => {

                const button = document.createElement(
                    "button"
                );

                button.className = "gallery-gadget";

                const installed = state.active.includes(id);

                button.disabled = installed;

                button.innerHTML = `

                    <span class="gallery-icon">
                        ${gadget.icon}
                    </span>

                    <span class="gallery-name">
                        ${gadget.name}
                    </span>

                    <span class="gallery-action">
                        ${installed ? "Installed" : "+ Add Gadget"}
                    </span>

                `;

                button.addEventListener("click", () => {

                    addGadget(id);

                });

                galleryGrid.appendChild(button);

            }
        );

    }


    function openGallery() {

        renderGallery();

        gallery.hidden = false;

        document.getElementById(
            "close-gadget-gallery"
        ).focus();

    }


    function closeGallery() {

        gallery.hidden = true;

    }


    /* ====================================
       SIDEBAR VISIBILITY
       ==================================== */

    function setSidebarVisible(visible) {

        state.visible = visible;

        sidebar.hidden = !visible;

        showButton.hidden = visible;

        saveState();

    }


    /* ====================================
       DRAGGABLE GADGETS
       ==================================== */

    function setPosition(gadget, x, y) {

        const taskbarHeight =
            document.getElementById("taskbar")
                ?.offsetHeight || 64;

        const maxX = Math.max(
            0,
            desktop.clientWidth - gadget.offsetWidth
        );

        const maxY = Math.max(
            0,
            desktop.clientHeight -
            taskbarHeight -
            gadget.offsetHeight
        );

        const left = Math.max(
            0,
            Math.min(x, maxX)
        );

        const top = Math.max(
            0,
            Math.min(y, maxY)
        );

        gadget.style.left = `${left}px`;

        gadget.style.top = `${top}px`;

        return {
            x: left,
            y: top
        };

    }


    function dockGadget(gadget) {

        const id = gadget.dataset.gadget;

        gadget.classList.remove("detached");

        gadget.style.left = "";

        gadget.style.top = "";

        container.appendChild(gadget);

        delete state.positions[id];

        saveState();

    }


    function enableDragging(gadget) {

        const handle = gadget.querySelector(
            ".gadget-drag"
        );

        handle.addEventListener("dblclick", () => {

            dockGadget(gadget);

        });

        handle.addEventListener("pointerdown", event => {

            if (event.button !== 0) {

                return;

            }

            event.preventDefault();

            const rect = gadget.getBoundingClientRect();

            const desktopRect =
                desktop.getBoundingClientRect();

            const startX = event.clientX;
            const startY = event.clientY;

            const offsetX = event.clientX - rect.left;
            const offsetY = event.clientY - rect.top;

            let dragging = false;

            handle.setPointerCapture(event.pointerId);


            function move(moveEvent) {

                const distance = Math.hypot(
                    moveEvent.clientX - startX,
                    moveEvent.clientY - startY
                );

                if (!dragging && distance < 5) {

                    return;

                }

                if (!dragging) {

                    dragging = true;

                    gadget.classList.add(
                        "detached",
                        "dragging"
                    );

                    desktop.appendChild(gadget);

                    handle.setPointerCapture(
                        event.pointerId
                    );

                }

                setPosition(

                    gadget,

                    moveEvent.clientX -
                    desktopRect.left -
                    offsetX,

                    moveEvent.clientY -
                    desktopRect.top -
                    offsetY

                );

            }


            function stop() {

                handle.removeEventListener(
                    "pointermove",
                    move
                );

                handle.removeEventListener(
                    "pointerup",
                    stop
                );

                handle.removeEventListener(
                    "pointercancel",
                    stop
                );

                if (
                    handle.hasPointerCapture(event.pointerId)
                ) {

                    handle.releasePointerCapture(
                        event.pointerId
                    );

                }

                if (!dragging) {

                    return;

                }

                gadget.classList.remove("dragging");

                state.positions[gadget.dataset.gadget] = {

                    x: parseFloat(gadget.style.left),

                    y: parseFloat(gadget.style.top)

                };

                saveState();

            }

            handle.addEventListener(
                "pointermove",
                move
            );

            handle.addEventListener(
                "pointerup",
                stop
            );

            handle.addEventListener(
                "pointercancel",
                stop
            );

        });

    }


    /* ====================================
       ANALOGUE CLOCK
       ==================================== */

    function createClockNumbers(gadget) {

        const numbers = gadget.querySelector(
            ".clock-numbers"
        );

        numbers.innerHTML = "";

        for (let number = 1; number <= 12; number++) {

            const angle = number * Math.PI / 6;

            const x = 50 + Math.sin(angle) * 39;

            const y = 50 - Math.cos(angle) * 39;

            const span = document.createElement("span");

            span.className = "clock-number";

            span.textContent = number;

            span.style.left = `${x}%`;

            span.style.top = `${y}%`;

            numbers.appendChild(span);

        }

    }


    function updateClock(now) {

        const clock = document.getElementById(
            "gadget-clock"
        );

        if (!clock) {

            return;

        }

        const seconds = now.getSeconds();

        const minutes = now.getMinutes();

        const hours = now.getHours();

        const hourAngle =
            (hours % 12) * 30 +
            minutes * 0.5;

        const minuteAngle =
            minutes * 6 +
            seconds * 0.1;

        const secondAngle = seconds * 6;

        clock.querySelector(".hour-hand")
            .style.transform =
            `translateX(-50%) rotate(${hourAngle}deg)`;

        clock.querySelector(".minute-hand")
            .style.transform =
            `translateX(-50%) rotate(${minuteAngle}deg)`;

        clock.querySelector(".second-hand")
            .style.transform =
            `translateX(-50%) rotate(${secondAngle}deg)`;

    }


    /* ====================================
       CALENDAR
       ==================================== */

    function updateCalendar() {

        const calendar = document.getElementById(
            "gadget-calendar"
        );

        if (!calendar) {

            return;

        }

        const now = new Date();

        const year = now.getFullYear();

        const month = now.getMonth();

        const today = now.getDate();

        calendarDate = now.toDateString();

        const firstDay = (
            new Date(year, month, 1).getDay() + 6
        ) % 7;

        const daysInMonth =
            new Date(year, month + 1, 0).getDate();

        const monthTitle = calendar.querySelector(
            ".calendar-month"
        );

        const grid = calendar.querySelector(
            ".calendar-grid"
        );

        monthTitle.textContent =
            now.toLocaleDateString("en-GB", {

                month: "long",

                year: "numeric"

            });

        grid.innerHTML = "";

        const weekdays = [
            "M", "T", "W", "T", "F", "S", "S"
        ];

        weekdays.forEach(day => {

            const element = document.createElement("span");

            element.className =
                "calendar-day calendar-weekday";

            element.textContent = day;

            grid.appendChild(element);

        });

        for (let i = 0; i < firstDay; i++) {

            const empty = document.createElement("span");

            empty.className = "calendar-day";

            grid.appendChild(empty);

        }

        for (let day = 1; day <= daysInMonth; day++) {

            const element = document.createElement("span");

            element.className = "calendar-day";

            element.textContent = day;

            if (day === today) {

                element.classList.add("calendar-today");

                element.setAttribute(
                    "aria-current",
                    "date"
                );

            }

            grid.appendChild(element);

        }

    }


    /* ====================================
       SYSTEM UPTIME
       ==================================== */

    function getUptime() {

        const seconds = Math.floor(
            (Date.now() - startedAt) / 1000
        );

        const hours = Math.floor(seconds / 3600);

        const minutes = Math.floor(
            (seconds % 3600) / 60
        );

        const remainingSeconds = seconds % 60;

        return [

            hours,

            minutes,

            remainingSeconds

        ].map(value =>

            String(value).padStart(2, "0")

        ).join(":");

    }


    /* ====================================
       SYSTEM MONITOR
       ==================================== */

    function updateMonitor() {

        const monitor = document.getElementById(
            "gadget-monitor"
        );

        if (!monitor) {

            return;

        }

        const memory = performance.memory;

        const meter = document.getElementById(
            "heap-meter"
        );

        const value = document.getElementById(
            "heap-value"
        );

        if (
            memory &&
            memory.jsHeapSizeLimit > 0
        ) {

            const percentage = Math.min(

                100,

                memory.usedJSHeapSize /
                memory.jsHeapSizeLimit * 100

            );

            meter.style.width = `${percentage}%`;

            value.textContent =
                `${percentage.toFixed(1)}%`;

        } else {

            meter.style.width = "0%";

            value.textContent = "Unavailable";

        }

        document.getElementById(
            "monitor-cores"
        ).textContent =
            `Logical cores: ${navigator.hardwareConcurrency || "N/A"}`;

        document.getElementById(
            "monitor-memory"
        ).textContent =
            `Device RAM: ${
                navigator.deviceMemory
                    ? `~${navigator.deviceMemory} GB`
                    : "N/A"
            }`;

        document.getElementById(
            "monitor-resolution"
        ).textContent =
            `Screen: ${screen.width} × ${screen.height}`;

        document.getElementById(
            "monitor-uptime"
        ).textContent =
            `Uptime: ${getUptime()}`;

    }


    /* ====================================
       PHOTO SLIDESHOW
       ==================================== */

    function updatePhoto() {

        const gadget = document.getElementById(
            "gadget-photos"
        );

        if (!gadget) {

            return;

        }

        const image = gadget.querySelector(
            ".gadget-photo"
        );

        image.onerror = () => {

            image.onerror = null;

            image.src = photos[0];

        };

        image.src = photos[photoIndex];

        gadget.querySelector(
            ".photo-count"
        ).textContent =
            `${photoIndex + 1} / ${photos.length}`;

    }


    function changePhoto(direction) {

        photoIndex = (

            photoIndex +
            direction +
            photos.length

        ) % photos.length;

        updatePhoto();

    }


    /* ====================================
       DIGITAL CLOCK
       ==================================== */

    function updateDigitalClock(now) {

        const gadget = document.getElementById(
            "gadget-digital"
        );

        if (!gadget) {

            return;

        }

        let settings = {};

        try {

            settings = JSON.parse(

                readStorage(
                    "aeroSystemSettingsV1",
                    "{}"
                )

            ) || {};

        } catch {

            settings = {};

        }

        gadget.querySelector(
            ".digital-time"
        ).textContent =
            now.toLocaleTimeString("en-GB", {

                hour: "2-digit",

                minute: "2-digit",

                second: "2-digit",

                hour12: settings.clockFormat === "12"

            });

        gadget.querySelector(
            ".digital-date"
        ).textContent =
            now.toLocaleDateString("en-GB", {

                weekday: "long",

                day: "numeric",

                month: "short"

            });

        gadget.querySelector(
            ".digital-uptime"
        ).textContent =
            `UPTIME: ${getUptime()}`;

    }


    /* ====================================
       UPDATE ALL GADGETS
       ==================================== */

    function updateGadgets() {

        const now = new Date();

        updateClock(now);

        updateDigitalClock(now);

        updateMonitor();

        if (calendarDate !== now.toDateString()) {

            updateCalendar();

        }

    }


    /* ====================================
       EVENT LISTENERS
       ==================================== */

    document.getElementById("add-gadget-button")
        .addEventListener("click", openGallery);


    document.getElementById("close-gadget-gallery")
        .addEventListener("click", closeGallery);


    document.getElementById("hide-gadgets-button")
        .addEventListener("click", () => {

            setSidebarVisible(false);

        });


    showButton.addEventListener("click", () => {

        setSidebarVisible(true);

    });


    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            !gallery.hidden
        ) {

            closeGallery();

        }

    });


    window.addEventListener("resize", () => {

        document.querySelectorAll(
            ".aero-gadget.detached"
        ).forEach(gadget => {

            state.positions[gadget.dataset.gadget] =
                setPosition(

                    gadget,

                    parseFloat(gadget.style.left),

                    parseFloat(gadget.style.top)

                );

        });

        saveState();

    });


    /* ====================================
       PUBLIC GADGET API
       ==================================== */

    window.aeroGadgets = {

        add: addGadget,

        remove: removeGadget,

        show: () => setSidebarVisible(true),

        hide: () => setSidebarVisible(false),

        openGallery,

        resetPositions: () => {

            document.querySelectorAll(
                ".aero-gadget.detached"
            ).forEach(dockGadget);

        }

    };


    /* ====================================
       START GADGET ENGINE
       ==================================== */

    state.active.forEach(createGadget);

    setSidebarVisible(state.visible);

    renderGallery();

    updateGadgets();

    setInterval(updateGadgets, 1000);

    setInterval(() => {

        if (
            document.getElementById("gadget-photos")
        ) {

            changePhoto(1);

        }

    }, 8000);

});
