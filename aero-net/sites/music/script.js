// ==========================================
// AERO MUSIC - Permanent Music Library
// ==========================================

const songs = [
    {
        title: "Mayonaka no Door - Stay With Me",
        artist: "Miki Matsubara",
        file: "songs/Mayonaka-no-Door -  Stay-With-Me.mp3.m4a",
        cover: "covers/Miki.webp"
    },
    {
        title: "Heartbeat, Heartbreak",
        artist: "Shihoko Hirata",
        file: "songs/Heartbeat-Heartbreak.mp3.m4a",
        cover: "covers/Persona4.webp"
    },
    {
        title: "Remember Summer Days",
        artist: "Anri",
        file: "songs/Remember-Summer-Days.mp3.m4a",
        cover: "covers/Anri.webp"
    },
    {
        title: "Simple and Clean",
        artist: "Hikaru Utada",
        file: "songs/Simple-and-Clean.mp3.m4a",
        cover: "covers/Utada.webp"
    }
];


// ==========================================
// HTML Elements
// ==========================================

const audio = document.getElementById("audio-player") || new Audio();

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

const currentTime = document.getElementById("current-time");
const durationTime = document.getElementById("duration");

const statusText = document.getElementById("music-status");


// ==========================================
// Player State
// ==========================================

let currentSongIndex = 0;
let isPlaying = false;
let isShuffling = false;
let isRepeating = false;

audio.volume = 0.7;

if (volumeSlider) {
    volumeSlider.value = 70;
}

if (progressBar) {
    progressBar.max = 100;
    progressBar.value = 0;
}


// ==========================================
// Update Status
// ==========================================

function updateStatus(message) {

    if (statusText) {
        statusText.textContent = message;
    }

}


// ==========================================
// Display Music Library
// ==========================================

function displaySongs() {

    if (!songList) return;

    songList.innerHTML = "";

    songs.forEach((song, index) => {

        const songItem = document.createElement("div");

        songItem.className = "song-item";

        if (index === currentSongIndex) {
            songItem.classList.add("active");
        }

        songItem.innerHTML = `
            <img
                src="${song.cover}"
                alt="${song.title}"
                class="song-cover"
            >

            <div class="song-info">

                <h3>${song.title}</h3>

                <p>${song.artist}</p>

            </div>

            <button
                type="button"
                class="song-play-button"
                aria-label="Play ${song.title}"
            >
                ▶
            </button>
        `;

        songItem.addEventListener("click", () => {

            loadSong(index);

            playSong();

        });

        songList.appendChild(songItem);

    });

}


// ==========================================
// Load Selected Song
// ==========================================

function loadSong(index) {

    currentSongIndex = index;

    const song = songs[currentSongIndex];

    audio.src = song.file;

    if (albumCover) {
        albumCover.src = song.cover;
        albumCover.alt = song.title;
    }

    if (songTitle) {
        songTitle.textContent = song.title;
    }

    if (songArtist) {
        songArtist.textContent = song.artist;
    }

    if (progressBar) {
        progressBar.value = 0;
    }

    if (currentTime) {
        currentTime.textContent = "0:00";
    }

    if (durationTime) {
        durationTime.textContent = "0:00";
    }

    displaySongs();

    updateStatus("Ready to play.");

}


// ==========================================
// Play Music
// ==========================================

async function playSong() {

    try {

        await audio.play();

        isPlaying = true;

        if (playButton) {
            playButton.textContent = "❚❚";
        }

        updateStatus(
            "Now playing: " + songs[currentSongIndex].title
        );

    } catch (error) {

        console.error("Playback error:", error);

        updateStatus("Unable to play audio file.");

    }

}


// ==========================================
// Pause Music
// ==========================================

function pauseSong() {

    audio.pause();

    isPlaying = false;

    if (playButton) {
        playButton.textContent = "▶";
    }

    updateStatus("Playback paused.");

}


// ==========================================
// Play / Pause Toggle
// ==========================================

function togglePlayback() {

    if (audio.paused) {

        playSong();

    } else {

        pauseSong();

    }

}


// ==========================================
// Next Song
// ==========================================

function nextSong() {

    if (isShuffling && songs.length > 1) {

        let randomIndex;

        do {

            randomIndex = Math.floor(
                Math.random() * songs.length
            );

        } while (randomIndex === currentSongIndex);

        currentSongIndex = randomIndex;

    } else {

        currentSongIndex++;

        if (currentSongIndex >= songs.length) {
            currentSongIndex = 0;
        }

    }

    loadSong(currentSongIndex);

    playSong();

}


// ==========================================
// Previous Song
// ==========================================

function previousSong() {

    if (audio.currentTime > 3) {

        audio.currentTime = 0;

        return;

    }

    currentSongIndex--;

    if (currentSongIndex < 0) {

        currentSongIndex = songs.length - 1;

    }

    loadSong(currentSongIndex);

    playSong();

}


// ==========================================
// Shuffle
// ==========================================

function toggleShuffle() {

    isShuffling = !isShuffling;

    if (shuffleButton) {

        shuffleButton.classList.toggle(
            "active",
            isShuffling
        );

    }

    updateStatus(
        isShuffling
            ? "Shuffle enabled."
            : "Shuffle disabled."
    );

}


// ==========================================
// Repeat
// ==========================================

function toggleRepeat() {

    isRepeating = !isRepeating;

    audio.loop = isRepeating;

    if (repeatButton) {

        repeatButton.classList.toggle(
            "active",
            isRepeating
        );

    }

    updateStatus(
        isRepeating
            ? "Repeat enabled."
            : "Repeat disabled."
    );

}


// ==========================================
// Format Playback Time
// ==========================================

function formatTime(seconds) {

    if (!Number.isFinite(seconds)) {
        return "0:00";
    }

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = Math.floor(seconds % 60);

    return `${minutes}:${remainingSeconds
        .toString()
        .padStart(2, "0")}`;

}


// ==========================================
// Update Progress Bar
// ==========================================

audio.addEventListener("timeupdate", () => {

    if (Number.isFinite(audio.duration) && audio.duration > 0) {

        const progress =
            (audio.currentTime / audio.duration) * 100;

        if (progressBar) {
            progressBar.value = progress;
        }

    }

    if (currentTime) {

        currentTime.textContent = formatTime(
            audio.currentTime
        );

    }

});


// ==========================================
// Display Song Duration
// ==========================================

audio.addEventListener("loadedmetadata", () => {

    if (durationTime) {

        durationTime.textContent = formatTime(
            audio.duration
        );

    }

});


// ==========================================
// Seek Through Song
// ==========================================

progressBar?.addEventListener("input", () => {

    if (Number.isFinite(audio.duration)) {

        audio.currentTime =
            (progressBar.value / 100) * audio.duration;

    }

});


// ==========================================
// Volume Control
// ==========================================

volumeSlider?.addEventListener("input", () => {

    audio.volume = Math.min(
        1,
        Math.max(0, volumeSlider.value / 100)
    );

    updateStatus(
        "Volume: " + volumeSlider.value + "%"
    );

});


// ==========================================
// Automatically Play Next Song
// ==========================================

audio.addEventListener("ended", () => {

    nextSong();

});


// ==========================================
// Synchronise Playback Controls
// ==========================================

audio.addEventListener("play", () => {

    isPlaying = true;

    if (playButton) {
        playButton.textContent = "❚❚";
    }

});

audio.addEventListener("pause", () => {

    isPlaying = false;

    if (playButton) {
        playButton.textContent = "▶";
    }

});


// ==========================================
// Error Handling
// ==========================================

audio.addEventListener("error", () => {

    isPlaying = false;

    if (playButton) {
        playButton.textContent = "▶";
    }

    updateStatus(
        "Audio unavailable. Check the file path."
    );

    console.error(
        "Could not load:",
        songs[currentSongIndex].file
    );

});


// ==========================================
// Button Event Listeners
// ==========================================

playButton?.addEventListener("click", togglePlayback);

previousButton?.addEventListener("click", previousSong);

nextButton?.addEventListener("click", nextSong);

shuffleButton?.addEventListener("click", toggleShuffle);

repeatButton?.addEventListener("click", toggleRepeat);


// ==========================================
// Keyboard Controls
// ==========================================

document.addEventListener("keydown", (event) => {

    if (
        event.target.closest(
            "input, textarea, button, select, a, [contenteditable]"
        )
    ) {
        return;
    }

    if (event.code === "Space") {

        event.preventDefault();

        togglePlayback();

    }

    if (event.code === "ArrowRight") {

        nextSong();

    }

    if (event.code === "ArrowLeft") {

        previousSong();

    }

});


// ==========================================
// Initialise Aero Music
// ==========================================

loadSong(0);

updateStatus(
    `${songs.length} songs available. Welcome to Aero Music.`
);