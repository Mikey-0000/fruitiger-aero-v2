// ========================================
// AERO NET: tabs and bookmarks
// Works on top of script.js (browserHistory, historyIndex, navigateTo...)
// ========================================

(() => {

    "use strict";

    const TABS_KEY = "aeroNetTabsV1";
    const MARKS_KEY = "aeroNetBookmarksV1";

    const tabBar = document.getElementById("tab-bar");
    const marksBar = document.getElementById("bookmarks-bar");
    const starButton = document.getElementById("bookmark-button");

    let tabs = [];
    let active = 0;
    let marks = [];

    function titleFor(url) {

        if (url === "aero://home") return "New Tab";

        if (url === "aero://history") return "History";

        if (/^https?:\/\//i.test(url)) { try { return new URL(url).hostname; } catch { return url; } }

        if (url.startsWith("aero://search?")) {

            return "Search: " + (new URLSearchParams(url.split("?")[1]).get("q") || "");

        }

        const site = websites.find(item => item.url === url);

        return site ? `${site.icon} ${site.title}` : url;

    }

    function load(key, fallback) {

        try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
        catch { return fallback; }

    }

    function save() {

        try {

            localStorage.setItem(TABS_KEY, JSON.stringify({ tabs, active }));
            localStorage.setItem(MARKS_KEY, JSON.stringify(marks));

        } catch { /* storage unavailable */ }

    }

    // Copy the live browser state into the active tab

    function capture() {

        const tab = tabs[active];

        if (!tab) return;

        tab.history = browserHistory.slice();
        tab.index = historyIndex;

    }

    function show(i) {

        active = i;

        const tab = tabs[i];

        browserHistory = tab.history.slice();
        historyIndex = Math.min(tab.index, browserHistory.length - 1);

        updateNavigation();

        navigateTo(browserHistory[historyIndex], false);

        render();

    }

    function newTab(url = "aero://home") {

        capture();

        tabs.push({ history: [url], index: 0 });

        show(tabs.length - 1);

        save();

    }

    function closeTab(i) {

        if (tabs.length === 1) {

            tabs[0] = { history: ["aero://home"], index: 0 };

            show(0);

            save();

            return;

        }

        capture();

        tabs.splice(i, 1);

        show(Math.min(i === active ? Math.max(0, i - 1) : (i < active ? active - 1 : active), tabs.length - 1));

        save();

    }

    function render() {

        tabBar.replaceChildren();

        tabs.forEach((tab, i) => {

            const url = tab.history[tab.index] || "aero://home";

            const el = document.createElement("div");

            el.className = "tab" + (i === active ? " active" : "");

            el.setAttribute("role", "tab");

            el.innerHTML = '<span class="t-title"></span><button class="t-close" aria-label="Close tab">×</button>';

            el.querySelector(".t-title").textContent = titleFor(url);

            el.addEventListener("click", event => {

                if (event.target.closest(".t-close")) { closeTab(i); return; }

                if (i !== active) { capture(); show(i); save(); }

            });

            tabBar.appendChild(el);

        });

        const plus = document.createElement("button");

        plus.id = "new-tab";

        plus.textContent = "+";

        plus.title = "New tab";

        plus.addEventListener("click", () => newTab());

        tabBar.appendChild(plus);

        renderMarks();

    }

    // ---- Bookmarks

    function currentURL() { return browserHistory[historyIndex]; }

    function renderMarks() {

        marksBar.replaceChildren();

        const url = currentURL();

        starButton.classList.toggle("on", marks.some(mark => mark.url === url));

        starButton.textContent = starButton.classList.contains("on") ? "★" : "☆";

        if (!marks.length) {

            const empty = document.createElement("span");

            empty.className = "marks-empty";

            empty.textContent = "Press ☆ to bookmark a page";

            marksBar.appendChild(empty);

            return;

        }

        marks.forEach(mark => {

            const button = document.createElement("button");

            button.className = "mark";

            button.textContent = titleFor(mark.url);

            button.addEventListener("click", () => { navigateTo(mark.url, true); afterNavigate(); });

            button.addEventListener("contextmenu", event => {

                event.preventDefault();

                marks = marks.filter(item => item !== mark);

                save();

                renderMarks();

            });

            button.title = "Right-click to remove";

            marksBar.appendChild(button);

        });

    }

    starButton.addEventListener("click", () => {

        const url = currentURL();

        const existing = marks.findIndex(mark => mark.url === url);

        if (existing >= 0) marks.splice(existing, 1);
        else if (url !== "aero://home") marks.push({ url });

        save();

        renderMarks();

    });

    // Keep the active tab in step with navigation done inside script.js

    function afterNavigate() {

        capture();

        const tab = tabs[active];

        const element = tabBar.children[active];

        if (element) element.querySelector(".t-title").textContent = titleFor(tab.history[tab.index]);

        renderMarks();

        save();

    }

    ["click", "keydown"].forEach(type => {

        document.addEventListener(type, () => setTimeout(afterNavigate, 60), true);

    });

    // Ctrl+T / Ctrl+W

    document.addEventListener("keydown", event => {

        if (!(event.ctrlKey || event.metaKey)) return;

        if (event.key === "t") { event.preventDefault(); newTab(); }
        if (event.key === "w") { event.preventDefault(); closeTab(active); }

    });

    // ---- Start

    const saved = load(TABS_KEY, null);

    if (saved && Array.isArray(saved.tabs) && saved.tabs.length) {

        tabs = saved.tabs;
        active = Math.min(saved.active || 0, tabs.length - 1);

    } else {

        tabs = [{ history: ["aero://home"], index: 0 }];

    }

    const savedMarks = load(MARKS_KEY, null);

    marks = Array.isArray(savedMarks)
        ? savedMarks
        : [{ url: "aero://music" }, { url: "aero://paint" }, { url: "aero://weather" }, { url: "aero://calculator" }];

    show(active);

})();
