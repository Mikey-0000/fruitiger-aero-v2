// Aero Net website database

const websites = [
    {
        title: "Aero Music",
        url: "aero://music",
        description: "Discover music and explore your favourite albums.",
        icon: "🎵",
        file: "sites/music/index.html"
    },
    {
        title: "Aqua World",
        url: "aero://aquarium",
        description: "Explore a peaceful interactive underwater world.",
        icon: "🐠",
        file: "sites/aquarium/index.html"
    },
    {
    title: "Aero Social",
    url: "aero://social",
    description: "Connect with friends and explore community profiles.",
    icon: "👥",
    file: "sites/social/index.html"
},
    {
    title: "Aero Games",
    url: "aero://games",
    description: "Play nostalgic browser games and compete for high scores.",
    icon: "🎮",
    file: "sites/games/index.html"
},
    {
        title: "Aero Paint",
        url: "aero://paint",
        description: "Draw with glossy brushes, bubbles and sparkles, then save your art.",
        icon: "🎨",
        file: "sites/paint/index.html"
    },
    {
        title: "Aero Weather",
        url: "aero://weather",
        description: "Animated skies and a five-day forecast for five cities (simulated).",
        icon: "🌤️",
        file: "sites/weather/index.html"
    },
    {
        title: "Aero Photos",
        url: "aero://photos",
        description: "Browse your wallpaper collection and set one with a click.",
        icon: "🖼️",
        file: "sites/photos/index.html"
    },
    {
        title: "Bubble Pop",
        url: "aero://bubblepop",
        description: "Pop as many bubbles as you can in 45 seconds. Chase golden ones.",
        icon: "🫧",
        file: "sites/bubblepop/index.html"
    },
    {
        title: "Aero Calculator",
        url: "aero://calculator",
        description: "A glossy calculator with keyboard support.",
        icon: "🧮",
        file: "sites/calculator/index.html"
    },
    {
        title: "Aero To-Do",
        url: "aero://todo",
        description: "Keep track of your tasks. Saved in your browser.",
        icon: "✅",
        file: "sites/todo/index.html"
    },
    {
        title: "Aero Pixels",
        url: "aero://pixels",
        description: "Draw pixel art on a 24 by 24 grid and save it as a PNG.",
        icon: "🟦",
        file: "sites/pixel/index.html"
    },
];

// Quick-link tiles on the homepage

function renderQuickLinks() {

    const nav = document.getElementById("quick-links");

    if (!nav) return;

    nav.innerHTML = "";

    websites.forEach((website, index) => {

        const tile = document.createElement("button");

        tile.className = "quick-tile";

        tile.style.animationDelay = `${index * 60}ms`;

        tile.innerHTML = `<span class="tile-icon">${website.icon}</span><strong>${website.title}</strong><small>${website.description}</small>`;

        tile.addEventListener("click", () => openWebsite(website.url));

        nav.appendChild(tile);

    });

}

// HTML elements

const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const homepage = document.getElementById("homepage");
const addressBar = document.getElementById("address-bar");
const searchResults = document.getElementById("search-results");
const websiteContent = document.getElementById("website-content");

// Browser controls

const homeButton = document.getElementById("home-button");
const refreshButton = document.getElementById("refresh-button");
const backButton = document.getElementById("back-button");
const forwardButton = document.getElementById("forward-button");
const goButton = document.getElementById("go-button");

// Browser history

let browserHistory = ["aero://home"];
let historyIndex = 0;

// Update navigation buttons

function updateNavigation() {

    backButton.disabled = historyIndex === 0;

    forwardButton.disabled =
        historyIndex === browserHistory.length - 1;

}

// Record browser history

function addToHistory(url) {

    if (browserHistory[historyIndex] === url) return;

    browserHistory = browserHistory.slice(0, historyIndex + 1);

    browserHistory.push(url);

    historyIndex = browserHistory.length - 1;

    logVisit(url);

    updateNavigation();

}

// Search engine

function searchWebsites(recordHistory = true) {

    const query = searchInput.value.toLowerCase().trim();

    if (query === "") return;

    homepage.style.display = "flex";
    homepage.classList.add("search-mode");

    websiteContent.hidden = true;

    addressBar.value =
        `aero://search?q=${encodeURIComponent(query)}`;

    if (recordHistory) {
        addToHistory(addressBar.value);
    }

    const results = websites.filter(website =>
        website.title.toLowerCase().includes(query) ||
        website.description.toLowerCase().includes(query) ||
        website.url.toLowerCase().includes(query)
    );

    searchResults.innerHTML = "";

    // No results found

    if (results.length === 0) {

        searchResults.innerHTML = "<p>No results on Aero Net.</p>";

        addEngineRow(query);

        window.scrollTo(0, 0);

        return;

    }

    // Generate clickable search results

    results.forEach(website => {

        const result = document.createElement("div");

        result.className = "search-result";

        result.innerHTML = `
            <h3>
                <a href="${website.url}">
                    ${website.title}
                </a>
            </h3>
            <span>${website.url}</span>
            <p>${website.description}</p>
        `;

        result.querySelector("a").addEventListener("click", (e) => {

            e.preventDefault();

            openWebsite(website.url);

        });

        searchResults.appendChild(result);

    });

    addEngineRow(query);

    window.scrollTo(0, 0);

}

// Search the real web: these sites refuse to be framed, so they open in a new tab

function addEngineRow(query) {

    const q = encodeURIComponent(query);

    const engines = [
        ["Google", "https://www.google.com/search?q=" + q],
        ["DuckDuckGo", "https://duckduckgo.com/?q=" + q],
        ["Bing", "https://www.bing.com/search?q=" + q],
        ["YouTube", "https://www.youtube.com/results?search_query=" + q],
        ["Wikipedia", "https://en.wikipedia.org/w/index.php?search=" + q]
    ];

    const row = document.createElement("div");

    row.className = "engine-row";

    row.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:16px 0;align-items:center";

    row.innerHTML = "<span style=\"color:#25618a\">Search the web:</span>";

    engines.forEach(([name, url]) => {

        const a = document.createElement("a");

        a.href = url;

        a.target = "_blank";

        a.rel = "noopener";

        a.textContent = name;

        a.style.cssText = "padding:6px 14px;border-radius:99px;border:1px solid #5aaedc;background:linear-gradient(#fff,#cfeeff);color:#0b4a73;text-decoration:none;font-weight:600";

        row.appendChild(a);

    });

    searchResults.appendChild(row);

    renderGoogleInline(query, row);

}

// Google inside Aero Net: google.com itself refuses to be framed, so this uses a
// Google Programmable Search Engine (free, you create it once and paste its ID).

function renderGoogleInline(query, row) {

    let cx = "";

    try { cx = localStorage.getItem("aeroNetCseCx") || ""; } catch (e) {}

    const box = document.createElement("div");

    box.style.cssText = "margin:8px 0 24px";

    if (!cx) {

        const b = document.createElement("button");

        b.type = "button";

        b.textContent = "Set up Google inside Aero Net";

        b.style.cssText = "padding:8px 16px;border-radius:99px;border:1px solid #5aaedc;background:linear-gradient(#fff,#cfeeff);color:#0b4a73;font-weight:600;cursor:pointer";

        b.addEventListener("click", () => {

            const v = prompt("Create a free Programmable Search Engine at programmablesearchengine.google.com (turn on 'Search the entire web'), then paste its Search engine ID (cx) here:");

            if (v && v.trim()) {

                try { localStorage.setItem("aeroNetCseCx", v.trim()); } catch (e) {}

                searchInput.value = query;

                searchWebsites();

            }

        });

        box.appendChild(b);

        searchResults.appendChild(box);

        return;

    }

    box.innerHTML = '<div class="gcse-searchresults-only" data-queryParameterName="gq"></div>';

    searchResults.appendChild(box);

    const old = document.getElementById("gcse-script");

    if (old) old.remove();

    history.replaceState(null, "", "?gq=" + encodeURIComponent(query));

    const sc = document.createElement("script");

    sc.id = "gcse-script";

    sc.async = true;

    sc.src = "https://cse.google.com/cse.js?cx=" + encodeURIComponent(cx);

    document.head.appendChild(sc);

}

// Return to homepage

function goHome(recordHistory = true) {

    addressBar.value = "aero://home";

    homepage.style.display = "flex";
    homepage.classList.remove("search-mode");

    websiteContent.hidden = true;

    searchInput.value = "";

    searchResults.innerHTML = "";

    if (recordHistory) {
        addToHistory(addressBar.value);
    }

    window.scrollTo(0, 0);

}

// Open individual websites

function openWebsite(url, recordHistory = true) {

    const website = websites.find(site => site.url === url);

    if (!website) return;

    addressBar.value = url;

    if (recordHistory) {
        addToHistory(url);
    }

    homepage.style.display = "none";

    searchResults.innerHTML = "";

    websiteContent.hidden = false;
    if (website.file) {

    websiteContent.innerHTML = `
        <iframe
            src="${website.file}"
            title="${website.title}"
            class="site-frame">
        </iframe>
    `;

    window.scrollTo(0, 0);

    return;
}
    websiteContent.innerHTML = `
        <h1>${website.title}</h1>

        <p>${website.description}</p>

        <div class="under-construction">
            <h2>Website under construction</h2>
            <p>Coming soon to Aero Net.</p>
        </div>
    `;

    window.scrollTo(0, 0);

}

// Navigate to an internal address

function navigateTo(url, recordHistory = false) {

    if (url === "aero://home") {

        goHome(recordHistory);

    } else if (url.startsWith("aero://search?")) {

        const params = new URLSearchParams(url.split("?")[1]);

        searchInput.value = params.get("q") || "";

        searchWebsites(recordHistory);

    } else if (url === "aero://history") {

        showHistoryPage(recordHistory);

    } else if (/^https?:\/\//i.test(url)) {

        openExternal(url, recordHistory);

    } else {

        openWebsite(url, recordHistory);

    }

}

// Real websites: shown in a frame. Many sites refuse this, so a way out is always offered.

function openExternal(url, recordHistory = true) {

    let u;

    try { u = new URL(url); } catch { return; }

    if (!/^https?:$/.test(u.protocol)) return;

    addressBar.value = u.href;

    if (recordHistory) addToHistory(u.href);

    homepage.style.display = "none";

    searchResults.innerHTML = "";

    websiteContent.hidden = false;

    websiteContent.innerHTML = "";

    const note = document.createElement("div");

    note.className = "ext-note";

    const text = document.createElement("span");

    text.textContent = "Real website. Some sites refuse to appear inside Aero Net; if this stays blank, ";

    const link = document.createElement("a");

    link.href = u.href;

    link.target = "_blank";

    link.rel = "noopener noreferrer";

    link.textContent = "open it in a new tab";

    note.append(text, link, document.createTextNode("."));

    const frame = document.createElement("iframe");

    frame.className = "site-frame";

    frame.title = u.hostname;

    frame.referrerPolicy = "no-referrer";

    frame.sandbox = "allow-scripts allow-forms allow-popups allow-same-origin";

    frame.src = u.href;

    websiteContent.append(note, frame);

    window.scrollTo(0, 0);

}

// History page

function showHistoryPage(recordHistory = true) {

    addressBar.value = "aero://history";

    if (recordHistory) addToHistory("aero://history");

    homepage.style.display = "none";

    searchResults.innerHTML = "";

    websiteContent.hidden = false;

    websiteContent.innerHTML = "";

    const wrap = document.createElement("div");

    wrap.className = "history-page";

    const h = document.createElement("h1");

    h.textContent = "History";

    wrap.appendChild(h);

    let log = [];

    try { log = JSON.parse(localStorage.getItem("aeroNetVisitsV1") || "[]") || []; } catch { log = []; }

    if (!log.length) {

        const p = document.createElement("p");

        p.textContent = "Nothing here yet. Pages you visit will show up.";

        wrap.appendChild(p);

    }

    log.slice().reverse().forEach(entry => {

        const row = document.createElement("a");

        row.href = "#";

        row.className = "history-row";

        const t = document.createElement("b");

        t.textContent = entry.url.replace(/^aero:\/\//, "aero://");

        const when = document.createElement("small");

        when.textContent = new Date(entry.t).toLocaleString();

        row.append(t, when);

        row.addEventListener("click", ev => { ev.preventDefault(); navigateTo(entry.url, true); });

        wrap.appendChild(row);

    });

    if (log.length) {

        const clear = document.createElement("button");

        clear.textContent = "Clear history";

        clear.className = "history-clear";

        clear.addEventListener("click", () => { try { localStorage.removeItem("aeroNetVisitsV1"); } catch { /* ignore */ } showHistoryPage(false); });

        wrap.appendChild(clear);

    }

    websiteContent.appendChild(wrap);

}

function logVisit(url) {

    if (url === "aero://history") return;

    try {

        const log = JSON.parse(localStorage.getItem("aeroNetVisitsV1") || "[]") || [];

        log.push({ url, t: Date.now() });

        localStorage.setItem("aeroNetVisitsV1", JSON.stringify(log.slice(-200)));

    } catch { /* ignore */ }

}

// Address bar navigation

function openAddress() {

    const url = addressBar.value.trim();

    if (url === "") return;

    if (
        url === "aero://home" ||
        url === "aero://history" ||
        /^https?:\/\/\S+$/i.test(url) ||
        url.startsWith("aero://search?") ||
        websites.some(site => site.url === url)
    ) {

        navigateTo(url, true);

    } else if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(url) && !/\s/.test(url)) {

        navigateTo("https://" + url, true);

    } else {

        searchInput.value = url;

        searchWebsites();

    }

}

// Search button

searchButton.addEventListener("click", () => {

    searchWebsites();

});

// Search using Enter

searchInput.addEventListener("keydown", (e) => {

    if (e.key === "Enter") {
        searchWebsites();
    }

});

// Home button

homeButton.addEventListener("click", () => {

    goHome();

});

// Back button

backButton.addEventListener("click", () => {

    if (historyIndex > 0) {

        historyIndex--;

        navigateTo(browserHistory[historyIndex]);

        updateNavigation();

    }

});

// Forward button

forwardButton.addEventListener("click", () => {

    if (historyIndex < browserHistory.length - 1) {

        historyIndex++;

        navigateTo(browserHistory[historyIndex]);

        updateNavigation();

    }

});

// Refresh button

refreshButton.addEventListener("click", () => {

    navigateTo(browserHistory[historyIndex]);

});

// Go button

goButton.addEventListener("click", openAddress);

// Address bar Enter key

addressBar.addEventListener("keydown", (e) => {

    if (e.key === "Enter") {
        openAddress();
    }

});

// Initialise Aero Net

goHome(false);

updateNavigation();

renderQuickLinks();
