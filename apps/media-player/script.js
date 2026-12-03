
// ========================================
// AERO MEDIA PLAYER
// ========================================

const musicPath = "../../aero-net/sites/music/";

// ========================================
// MUSIC LIBRARY
// ========================================

const songs = [

    {
        id: "stay-with-me",
        title: "Mayonaka no Door - Stay With Me",
        artist: "Miki Matsubara",
        file: musicPath + "songs/Mayonaka-no-Door -  Stay-With-Me.mp3.m4a",
        cover: musicPath + "covers/Miki.webp"
    },

    {
        id: "heartbeat-heartbreak",
        title: "Heartbeat, Heartbreak",
        artist: "Shihoko Hirata",
        file: musicPath + "songs/Heartbeat-Heartbreak.mp3.m4a",
        cover: musicPath + "covers/Persona4.webp"
    },

    {
        id: "remember-summer-days",
        title: "Remember Summer Days",
        artist: "Anri",
        file: musicPath + "songs/Remember-Summer-Days.mp3.m4a",
        cover: musicPath + "covers/Anri.webp"
    },

    {
        id: "simple-and-clean",
        title: "Simple and Clean",
        artist: "Hikaru Utada",
        file: musicPath + "songs/Simple-and-Clean.mp3.m4a",
        cover: musicPath + "covers/Utada.webp"
    }

];

const fallbackCover =
    "../../assets/icons/media-player.webp";

// ========================================
// HTML ELEMENTS
// ========================================

const audio = document.getElementById("audio-player");

const songList = document.getElementById("song-list");
const albumCover = document.getElementById("album-cover");
const songTitle = document.getElementById("song-title");
const songArtist = document.getElementById("song-artist");

const playButton = document.getElementById("play-button");
const previousButton = document.getElementById("previous-button");
const nextButton = document.getElementById("next-button");

const shuffleButton = document.getElementById("shuffle-button");
const repeatButton = document.getElementById("repeat-button");

const progressBar = document.getElementById("progress-bar");
const volumeSlider = document.getElementById("volume-slider");

const currentTimeLabel = document.getElementById("current-time");
const durationLabel = document.getElementById("duration");

const playbackStatus = document.getElementById("playback-status");

const favouriteButton = document.getElementById("favourite-button");
const playlistButton = document.getElementById("add-playlist-button");

const searchInput = document.getElementById("search-input");

const libraryView = document.getElementById("library-view");
const visualiserView = document.getElementById("visualiser-view");

// ========================================
// LOCAL STORAGE
// ========================================

function readStorage(key, fallback) {

    try {

        const value = localStorage.getItem(key);

        return value === null
            ? fallback
            : JSON.parse(value);

    } catch {

        return fallback;

    }

}

function writeStorage(key, value) {

    try {

        localStorage.setItem(
            key,
            JSON.stringify(value)
        );

    } catch (error) {

        console.error("Storage error:", error);

    }

}

let favourites = readStorage(
    "aeroMediaFavourites",
    []
);

let playlist = readStorage(
    "aeroMediaPlaylist",
    []
);

let shuffle = readStorage(
    "aeroMediaShuffle",
    false
);

let repeat = readStorage(
    "aeroMediaRepeat",
    false
);

let savedVolume = readStorage(
    "aeroMediaVolume",
    0.7
);

if (!Number.isFinite(savedVolume)) {

    savedVolume = 0.7;

}

audio.volume = Math.max(
    0,
    Math.min(1, savedVolume)
);

volumeSlider.value = audio.volume;

// ========================================
// PLAYER STATE
// ========================================

let currentSong = null;

let currentView = "all";

let playbackQueue = [];

let audioContext = null;

let analyser = null;

let frequencyData = null;

let audioSource = null;

shuffleButton.classList.toggle("active", shuffle);

repeatButton.classList.toggle("active", repeat);

// ========================================
// LIBRARY
// ========================================

function getVisibleSongs() {

    let result = [...songs];

    if (currentView === "favourites") {

        result = result.filter(
            song => favourites.includes(song.id)
        );

    }

    if (currentView === "playlist") {

        result = playlist
            .map(id => songs.find(song => song.id === id))
            .filter(Boolean);

    }

    const query = searchInput.value
        .trim()
        .toLowerCase();

    return result.filter(song =>

        song.title.toLowerCase().includes(query) ||

        song.artist.toLowerCase().includes(query)

    );

}

function renderLibrary() {

    songList.replaceChildren();

    const visibleSongs = getVisibleSongs();

    document.getElementById("library-count")
        .textContent = `${songs.length} songs`;

    if (!visibleSongs.length) {

        const message = document.createElement("p");

        message.className = "empty-message";

        message.textContent = "No songs to display.";

        songList.appendChild(message);

        return;

    }

    visibleSongs.forEach(song => {

        const item = document.createElement("div");

        item.className = "song-item";

        if (currentSong && currentSong.id === song.id) {

            item.classList.add("active");

        }

        const cover = document.createElement("img");

        cover.className = "song-cover";
        cover.src = song.cover;
        cover.alt = "";

        cover.onerror = () => {

            cover.onerror = null;
            cover.src = fallbackCover;

        };

        const information = document.createElement("div");

        information.className = "song-information";

        const title = document.createElement("h3");

        title.textContent = song.title;

        const artist = document.createElement("p");

        artist.textContent = song.artist;

        information.append(title, artist);

        const action = document.createElement("button");

        action.className = "song-action";

        action.textContent = currentView === "playlist"
            ? "×"
            : "▶";

        action.title = currentView === "playlist"
            ? "Remove from playlist"
            : "Play song";

        action.addEventListener("click", event => {

            event.stopPropagation();

            if (currentView === "playlist") {

                playlist = playlist.filter(
                    id => id !== song.id
                );

                writeStorage(
                    "aeroMediaPlaylist",
                    playlist
                );

                renderLibrary();

            } else {

                selectSong(song);

            }

        });

        item.addEventListener("click", () => {

            selectSong(song);

        });

        item.append(
            cover,
            information,
            action
        );

        songList.appendChild(item);

    });

}

// ========================================
// LOAD SONG
// ========================================

function selectSong(song) {

    playbackQueue = getVisibleSongs()
        .map(item => item.id);

    loadSong(song);

    playSong();

}

function loadSong(song) {

    if (!song) return;

    currentSong = song;

    audio.src = song.file;

    albumCover.src = song.cover;

    songTitle.textContent = song.title;

    songArtist.textContent = song.artist;

    document.getElementById("visualiser-cover")
        .src = song.cover;

    document.getElementById("visualiser-title")
        .textContent = song.title;

    document.getElementById("visualiser-artist")
        .textContent = song.artist;

    progressBar.value = 0;

    currentTimeLabel.textContent = "0:00";

    durationLabel.textContent = "0:00";

    playbackStatus.textContent = "Ready to play";

    updateFavouriteButton();

    updatePlaylistButton();

    renderLibrary();

}

// ========================================
// AUDIO VISUALISER SETUP
// ========================================

async function initialiseAudioContext() {

    if (!audioContext) {

        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) return;

        audioContext = new AudioContextClass();

        analyser = audioContext.createAnalyser();

        analyser.fftSize = 256;

        audioSource =
            audioContext.createMediaElementSource(audio);

        audioSource.connect(analyser);

        analyser.connect(audioContext.destination);

        frequencyData = new Uint8Array(
            analyser.frequencyBinCount
        );

    }

    if (audioContext.state === "suspended") {

        await audioContext.resume();

    }

}

// ========================================
// PLAY AND PAUSE
// ========================================

async function playSong() {

    if (!currentSong) {

        playbackQueue = songs.map(song => song.id);

        loadSong(songs[0]);

    }

    try {

        await initialiseAudioContext();

        await audio.play();

    } catch (error) {

        playbackStatus.textContent =
            "Unable to play this audio file.";

        console.error(error);

    }

}

function pauseSong() {

    audio.pause();

}

playButton.addEventListener("click", () => {

    if (audio.paused) {

        playSong();

    } else {

        pauseSong();

    }

});

audio.addEventListener("play", () => {

    playButton.textContent = "❚❚";

    playbackStatus.textContent = "Playing";

});

audio.addEventListener("pause", () => {

    playButton.textContent = "▶";

    playbackStatus.textContent = "Paused";

});

// ========================================
// NEXT AND PREVIOUS
// ========================================

function getQueue() {

    const queue = playbackQueue
        .map(id => songs.find(song => song.id === id))
        .filter(Boolean);

    return queue.length ? queue : songs;

}

function nextSong() {

    const queue = getQueue();

    if (!queue.length) return;

    const currentIndex = queue.findIndex(
        song => currentSong && song.id === currentSong.id
    );

    let nextIndex;

    if (shuffle && queue.length > 1) {

        do {

            nextIndex = Math.floor(
                Math.random() * queue.length
            );

        } while (nextIndex === currentIndex);

    } else {

        nextIndex =
            (currentIndex + 1) % queue.length;

    }

    loadSong(queue[nextIndex]);

    playSong();

}

function previousSong() {

    if (audio.currentTime > 3) {

        audio.currentTime = 0;

        return;

    }

    const queue = getQueue();

    if (!queue.length) return;

    const currentIndex = queue.findIndex(
        song => currentSong && song.id === currentSong.id
    );

    const previousIndex = currentIndex < 0
        ? 0
        : (currentIndex - 1 + queue.length) % queue.length;

    loadSong(queue[previousIndex]);

    playSong();

}

nextButton.addEventListener("click", nextSong);

previousButton.addEventListener("click", previousSong);

audio.addEventListener("ended", () => {

    if (repeat) {

        audio.currentTime = 0;

        playSong();

    } else {

        nextSong();

    }

});

// ========================================
// SHUFFLE AND REPEAT
// ========================================

shuffleButton.addEventListener("click", () => {

    shuffle = !shuffle;

    shuffleButton.classList.toggle(
        "active",
        shuffle
    );

    writeStorage("aeroMediaShuffle", shuffle);

});

repeatButton.addEventListener("click", () => {

    repeat = !repeat;

    repeatButton.classList.toggle(
        "active",
        repeat
    );

    writeStorage("aeroMediaRepeat", repeat);

});

// ========================================
// PLAYBACK PROGRESS
// ========================================

function formatTime(seconds) {

    if (!Number.isFinite(seconds)) {

        return "0:00";

    }

    const minutes = Math.floor(seconds / 60);

    const remaining = Math.floor(seconds % 60)
        .toString()
        .padStart(2, "0");

    return `${minutes}:${remaining}`;

}

audio.addEventListener("loadedmetadata", () => {

    durationLabel.textContent =
        formatTime(audio.duration);

});

audio.addEventListener("timeupdate", () => {

    currentTimeLabel.textContent =
        formatTime(audio.currentTime);

    if (Number.isFinite(audio.duration) && audio.duration > 0) {

        progressBar.value =
            audio.currentTime / audio.duration * 100;

    }

});

progressBar.addEventListener("input", () => {

    if (!Number.isFinite(audio.duration)) return;

    audio.currentTime =
        progressBar.value / 100 * audio.duration;

});

// ========================================
// VOLUME
// ========================================

volumeSlider.addEventListener("input", () => {

    audio.volume = Number(volumeSlider.value);

    audio.muted = false;

    document.getElementById("mute-button")
        .textContent = "🔊";

    writeStorage(
        "aeroMediaVolume",
        audio.volume
    );

});

document.getElementById("mute-button")
    .addEventListener("click", () => {

        audio.muted = !audio.muted;

        document.getElementById("mute-button")
            .textContent = audio.muted ? "🔇" : "🔊";

    });

// ========================================
// FAVOURITES
// ========================================

function updateFavouriteButton() {

    favouriteButton.textContent =
        currentSong && favourites.includes(currentSong.id)

            ? "★ Remove Favourite"

            : "☆ Add to Favourites";

}

favouriteButton.addEventListener("click", () => {

    if (!currentSong) return;

    if (favourites.includes(currentSong.id)) {

        favourites = favourites.filter(
            id => id !== currentSong.id
        );

    } else {

        favourites.push(currentSong.id);

    }

    writeStorage(
        "aeroMediaFavourites",
        favourites
    );

    updateFavouriteButton();

    renderLibrary();

});

// ========================================
// PLAYLIST
// ========================================

function updatePlaylistButton() {

    playlistButton.textContent =
        currentSong && playlist.includes(currentSong.id)

            ? "✓ In Playlist"

            : "+ Add to Playlist";

}

playlistButton.addEventListener("click", () => {

    if (!currentSong) return;

    if (playlist.includes(currentSong.id)) {

        playlist = playlist.filter(
            id => id !== currentSong.id
        );

    } else {

        playlist.push(currentSong.id);

    }

    writeStorage(
        "aeroMediaPlaylist",
        playlist
    );

    updatePlaylistButton();

    renderLibrary();

});

// ========================================
// NAVIGATION
// ========================================

function setNavigation(activeID) {

    document.querySelectorAll(".navigation button")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.id === activeID
            );

        });

}

function showLibrary(view = "all") {

    currentView = view;

    libraryView.hidden = false;

    visualiserView.hidden = true;

    searchInput.value = "";

    const titles = {

        all: "Music Library",

        favourites: "Favourites",

        playlist: "My Playlist"

    };

    document.getElementById("library-title")
        .textContent = titles[view];

    setNavigation(

        view === "playlist"
            ? "playlist-button"
            : "library-button"

    );

    renderLibrary();

}

document.getElementById("library-button")
    .addEventListener("click", () => {

        showLibrary("all");

    });

document.getElementById("all-music")
    .addEventListener("click", () => {

        showLibrary("all");

    });

document.getElementById("favourites-button")
    .addEventListener("click", () => {

        showLibrary("favourites");

    });

document.getElementById("playlist-button")
    .addEventListener("click", () => {

        showLibrary("playlist");

    });

document.getElementById("sidebar-playlist")
    .addEventListener("click", () => {

        showLibrary("playlist");

    });

document.getElementById("now-playing-button")
    .addEventListener("click", () => {

        libraryView.hidden = true;

        visualiserView.hidden = false;

        setNavigation("now-playing-button");

    });

searchInput.addEventListener("input", renderLibrary);

// ========================================
// IMPORT LOCAL MUSIC
// ========================================

const musicImport = document.getElementById("music-import");

document.getElementById("import-button")
    .addEventListener("click", () => {

        musicImport.click();

    });

musicImport.addEventListener("change", () => {

    const importedFiles = Array.from(
        musicImport.files
    );

    importedFiles.forEach(file => {

        songs.push({

            id: "import-" + crypto.randomUUID(),

            title: file.name.replace(/\.[^.]+$/, ""),

            artist: "Imported Music",

            file: URL.createObjectURL(file),

            cover: fallbackCover

        });

    });

    musicImport.value = "";

    showLibrary("all");

    playbackStatus.textContent =
        `${importedFiles.length} songs imported.`;

});

// ========================================
// AUDIO VISUALISER
// ========================================

const canvas = document.getElementById("visualiser");

const context = canvas.getContext("2d");

let vizMode = "bars";

try { vizMode = localStorage.getItem("aeroVizModeV1") || "bars"; } catch { /* storage unavailable */ }

function setVizMode(mode) {

    vizMode = mode;

    try { localStorage.setItem("aeroVizModeV1", mode); } catch { /* storage unavailable */ }

    document.querySelectorAll("[data-viz]").forEach(button => {

        button.classList.toggle("active", button.dataset.viz === mode);

    });

}

document.querySelectorAll("[data-viz]").forEach(button => {

    button.addEventListener("click", () => setVizMode(button.dataset.viz));

});

setVizMode(vizMode);

function drawVisualiser() {

    requestAnimationFrame(drawVisualiser);

    if (visualiserView.hidden) return;

    const width = canvas.clientWidth;

    const height = canvas.clientHeight;

    if (!width || !height) return;

    if (
        canvas.width !== width ||
        canvas.height !== height
    ) {

        canvas.width = width;

        canvas.height = height;

    }

    // Alternative modes paint their own frame

    if (vizMode !== "bars" && window.aeroViz && window.aeroViz[vizMode]) {

        if (analyser && frequencyData) analyser.getByteFrequencyData(frequencyData);

        const live = frequencyData && !audio.paused;

        let level = 0;

        if (live) {

            for (let i = 0; i < frequencyData.length; i++) level += frequencyData[i];

            level = level / frequencyData.length / 255;

        }

        window.aeroViz[vizMode](context, width, height, live ? frequencyData : null, level, performance.now());

        return;

    }

    const background = context.createRadialGradient(

        width / 2,

        height / 2,

        10,

        width / 2,

        height / 2,

        width * 0.7

    );

    background.addColorStop(0, "#154d79");

    background.addColorStop(0.5, "#08233d");

    background.addColorStop(1, "#020b17");

    context.fillStyle = background;

    context.fillRect(0, 0, width, height);

    if (analyser && frequencyData) {

        analyser.getByteFrequencyData(frequencyData);

    }

    const barCount = 64;

    const barWidth = width / barCount;

    for (let i = 0; i < barCount; i++) {

        const strength =
            frequencyData && !audio.paused

                ? frequencyData[i] / 255

                : 0.025;

        const barHeight =
            strength * height * 0.75;

        const gradient = context.createLinearGradient(

            0,

            height,

            0,

            height - barHeight

        );

        gradient.addColorStop(0, "#1755a4");

        gradient.addColorStop(0.5, "#29c5ed");

        gradient.addColorStop(1, "#b8ff86");

        context.fillStyle = gradient;

        context.shadowColor = "#4cdfff";

        context.shadowBlur = 8;

        context.fillRect(

            i * barWidth,

            height - barHeight,

            Math.max(1, barWidth - 3),

            barHeight

        );

    }

    context.shadowBlur = 0;

    // Circular light waves

    const average = frequencyData && !audio.paused

        ? frequencyData.reduce(
            (total, value) => total + value,
            0
        ) / frequencyData.length

        : 0;

    for (let i = 0; i < 5; i++) {

        const radius =

            55 +

            i * 28 +

            average * 0.35;

        context.beginPath();

        context.arc(

            width / 2,

            height / 2,

            radius,

            0,

            Math.PI * 2

        );

        context.strokeStyle =
            `rgba(93, 218, 255, ${0.35 - i * 0.05})`;

        context.lineWidth = 2;

        context.stroke();

    }

}

// ========================================
// FULL SCREEN
// ========================================

document.getElementById("fullscreen-button")
    .addEventListener("click", async () => {

        const container =
            document.getElementById("visualiser-container");

        try {

            if (document.fullscreenElement) {

                await document.exitFullscreen();

            } else {

                await container.requestFullscreen();

            }

        } catch (error) {

            playbackStatus.textContent =
                "Full screen is unavailable.";

            console.error(error);

        }

    });

// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", event => {

    if (
        event.target.matches(
            "input, textarea, button"
        )
    ) return;

    if (event.code === "Space") {

        event.preventDefault();

        if (audio.paused) {

            playSong();

        } else {

            pauseSong();

        }

    }

    if (event.key === "ArrowRight") {

        nextSong();

    }

    if (event.key === "ArrowLeft") {

        previousSong();

    }

});

// ========================================
// ERROR HANDLING
// ========================================

audio.addEventListener("error", () => {

    playbackStatus.textContent =
        "Audio file not found or unsupported.";

    playButton.textContent = "▶";

});

[
    albumCover,
    document.getElementById("visualiser-cover")
].forEach(cover => {

    cover.addEventListener("error", () => {

        if (!cover.src.endsWith("/media-player.webp")) {

            cover.src = fallbackCover;

        }

    });

});

// ========================================
// INITIALISE
// ========================================

// Voice memos saved by the Sound Recorder appear as extra songs

function syncRecordings() {

    try {

        const files = JSON.parse(localStorage.getItem("aeroFileSystemV1") || "[]");

        for (let i = songs.length - 1; i >= 0; i--) if (songs[i].id.startsWith("rec-")) songs.splice(i, 1);

        files.filter(file => file.type === "audio" && typeof file.content === "string" && file.content.startsWith("data:audio/"))
            .forEach(file => songs.push({ id: "rec-" + file.id, title: file.name.replace(/\.[a-z0-9]+$/i, ""), artist: "Voice Memo", file: file.content, cover: fallbackCover }));

    } catch { /* storage unavailable */ }

}

syncRecordings();

window.addEventListener("message", event => {

    if (event.origin === location.origin && event.data?.aero === "refresh-media") { syncRecordings(); renderLibrary(); }

});

playbackQueue = songs.map(song => song.id);

loadSong(songs[0]);

renderLibrary();

drawVisualiser();

// v2.6: the shell's volume mixer can change the volume from outside
(() => {
    const sync = () => {
        try {
            const v = JSON.parse(localStorage.getItem("aeroMediaVolume"));
            if (Number.isFinite(v) && Math.abs(v - audio.volume) > 0.005) { audio.volume = Math.max(0, Math.min(1, v)); volumeSlider.value = audio.volume; }
        } catch { /* ignore */ }
    };
    addEventListener("storage", e => { if (e.key === "aeroMediaVolume") sync(); });
    addEventListener("message", e => { if (e.origin === location.origin && e.data?.aero === "mixer") sync(); });
})();
