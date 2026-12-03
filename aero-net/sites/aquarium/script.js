// Aquarium elements

const aquarium = document.getElementById("aquarium");

const addFishButton = document.getElementById("add-fish-button");
const removeFishButton = document.getElementById("remove-fish-button");
const feedButton = document.getElementById("feed-button");
const resetButton = document.getElementById("reset-button");

const backgroundSelect = document.getElementById("background-select");

const fishCount = document.getElementById("fish-count");
const statusMessage = document.getElementById("status-message");


// Aquarium settings

const MAX_FISH = 30;

const species = ["🐠", "🐟", "🐡"];

const backgrounds = ["ocean", "tropical", "deep"];


// Update status

function updateStatus(message) {

    statusMessage.textContent = message;

}


// Count fish

function getFishCount() {

    return aquarium.querySelectorAll(".fish").length;

}


// Update fish counter

function updateFishCount() {

    const count = getFishCount();

    fishCount.textContent = `Fish: ${count}`;

    addFishButton.disabled = count >= MAX_FISH;

    removeFishButton.disabled = count === 0;

}


// Save aquarium

function saveAquarium() {

    const data = {

        fish: getFishCount(),

        background: backgroundSelect.value

    };

    try {

        localStorage.setItem(
            "aero-aquarium",
            JSON.stringify(data)
        );

    } catch (error) {

        console.warn("Aquarium could not be saved.", error);

    }

}


// Load saved aquarium

function loadAquarium() {

    try {

        const savedData = localStorage.getItem("aero-aquarium");

        if (savedData) {

            const data = JSON.parse(savedData);

            const count = Number.isInteger(data.fish)
                ? Math.max(0, Math.min(MAX_FISH, data.fish))
                : 5;

            const background = backgrounds.includes(data.background)
                ? data.background
                : "ocean";

            return {
                fish: count,
                background: background
            };

        }

    } catch (error) {

        console.warn("Aquarium save could not be loaded.", error);

    }

    return {

        fish: 5,

        background: "ocean"

    };

}


// Create fish

function createFish() {

    if (getFishCount() >= MAX_FISH) {

        updateStatus("Aquarium is full!");

        return;

    }

    const fish = document.createElement("div");

    fish.className = "fish";

    fish.textContent = species[
        Math.floor(Math.random() * species.length)
    ];

    fish.style.top = `${Math.random() * 60}%`;

    const duration = 5 + Math.random() * 10;

    fish.style.animationDuration = `${duration}s`;

    fish.style.animationDelay =
        `${-Math.random() * duration}s`;

    fish.style.fontSize =
        `${25 + Math.random() * 25}px`;

    aquarium.appendChild(fish);

    updateFishCount();

}


// Remove fish

function removeFish() {

    const fish = aquarium.querySelector(".fish");

    if (fish) {

        fish.remove();

        updateFishCount();

        updateStatus("Fish removed.");

        saveAquarium();

    }

}


// Create bubbles

function createBubble() {

    const bubble = document.createElement("div");

    bubble.className = "bubble";

    bubble.style.left = `${Math.random() * 95}%`;

    const size = 5 + Math.random() * 20;

    bubble.style.width = `${size}px`;

    bubble.style.height = `${size}px`;

    const duration = 3 + Math.random() * 7;

    bubble.style.animationDuration = `${duration}s`;

    bubble.style.animationDelay =
        `${-Math.random() * duration}s`;

    aquarium.appendChild(bubble);

}


// Feed fish

function feedFish() {

    if (getFishCount() === 0) {

        updateStatus("Add some fish first.");

        return;

    }

    feedButton.disabled = true;

    updateStatus("Feeding fish...");

    for (let i = 0; i < 10; i++) {

        const food = document.createElement("div");

        food.className = "food";

        food.style.left =
            `${Math.random() * 95}%`;

        aquarium.appendChild(food);

        setTimeout(() => {

            food.remove();

        }, 5000);

    }

    setTimeout(() => {

        feedButton.disabled = false;

        updateStatus("Feeding complete.");

    }, 5000);

}


// Change aquarium background

function changeBackground(background) {

    aquarium.classList.remove(
        "ocean",
        "tropical",
        "deep"
    );

    aquarium.classList.add(background);

    backgroundSelect.value = background;

}


// Reset aquarium

function resetAquarium() {

    aquarium.querySelectorAll(".fish, .food").forEach(element => {

        element.remove();

    });

    for (let i = 0; i < 5; i++) {

        createFish();

    }

    changeBackground("ocean");

    updateFishCount();

    updateStatus("Aquarium reset.");

    saveAquarium();

}


// Add Fish button

addFishButton.addEventListener("click", () => {

    createFish();

    updateStatus("New fish added.");

    saveAquarium();

});


// Remove Fish button

removeFishButton.addEventListener("click", removeFish);


// Feed Fish button

feedButton.addEventListener("click", feedFish);


// Reset button

resetButton.addEventListener("click", resetAquarium);


// Background selector

backgroundSelect.addEventListener("change", () => {

    changeBackground(backgroundSelect.value);

    updateStatus("Background changed.");

    saveAquarium();

});


// Initialise aquarium

const savedAquarium = loadAquarium();

changeBackground(savedAquarium.background);


// Generate saved fish population

for (let i = 0; i < savedAquarium.fish; i++) {

    createFish();

}


// Generate bubbles

for (let i = 0; i < 15; i++) {

    createBubble();

}


// Final initialisation

updateFishCount();

updateStatus("Aquarium ready.");