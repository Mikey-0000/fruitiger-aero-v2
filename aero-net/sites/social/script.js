
// Aero Social
// Local social networking simulation

const STORAGE_KEY = "aeroSocialV1";

// Default profile

function createDefaultData() {

    return {
        name: "Mikey",
        bio: "Welcome to my little corner of the internet!",
        avatar: "",
        background: "",
        theme: "aero",
        activity: [],
        guestbook: [],
        messages: {}
    };

}

// Simulated friends

const friends = [
    {
        name: "Aqua",
        avatar: "🐠",
        online: true,
        status: "Exploring Aqua World."
    },
    {
        name: "Sky",
        avatar: "☁️",
        online: true,
        status: "Enjoying the sunshine."
    },
    {
        name: "Melody",
        avatar: "🎵",
        online: true,
        status: "Listening to Aero Music."
    },
    {
        name: "Pixel",
        avatar: "🎮",
        online: false,
        status: "Playing retro games."
    },
    {
        name: "Luna",
        avatar: "🌙",
        online: false,
        status: "Away from keyboard."
    },
    {
        name: "Bloom",
        avatar: "🌷",
        online: true,
        status: "Have a beautiful day!"
    }
];

// Load saved data

function loadData() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            return {
                ...createDefaultData(),
                ...JSON.parse(saved)
            };
        }

    } catch (error) {

        console.error("Unable to load profile:", error);

    }

    return createDefaultData();

}

let socialData = loadData();

// HTML elements

const profileName = document.getElementById("profile-name");
const profileBio = document.getElementById("profile-bio");
const profileAvatar = document.getElementById("profile-avatar");
const avatarPlaceholder = document.getElementById("avatar-placeholder");
const welcomeName = document.getElementById("welcome-name");

const displayName = document.getElementById("display-name");
const bioInput = document.getElementById("bio-input");
const avatarUpload = document.getElementById("avatar-upload");
const backgroundUpload = document.getElementById("background-upload");
const backgroundSelect = document.getElementById("background-select");

const statusInput = document.getElementById("status-input");
const activityFeed = document.getElementById("activity-feed");

const guestName = document.getElementById("guest-name");
const guestMessage = document.getElementById("guest-message");
const guestbookEntries = document.getElementById("guestbook-entries");

const friendsList = document.getElementById("friends-list");
const miniFriends = document.getElementById("mini-friends");
const friendSearch = document.getElementById("friend-search");

const messageRecipient = document.getElementById("message-recipient");
const messageHistory = document.getElementById("message-history");
const messageInput = document.getElementById("message-input");

const socialStatus = document.getElementById("social-status");

// Status bar

function updateStatus(message) {

    socialStatus.textContent = message;

}

// Save data permanently in this browser

function saveData() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(socialData)
        );

        return true;

    } catch (error) {

        updateStatus("Storage full. Changes could not be saved.");

        console.error(error);

        return false;

    }

}

// Navigation

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(page => {

        page.hidden = page.id !== pageName;

    });

    document.querySelectorAll("[data-page]").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );

    });

    if (pageName === "messages") {
        renderMessages();
    }

    window.scrollTo(0, 0);

}

document.querySelectorAll("[data-page]").forEach(button => {

    button.addEventListener("click", () => {

        showPage(button.dataset.page);

    });

});

// Edit profile button

document.getElementById("edit-profile-button")
    .addEventListener("click", () => {

        showPage("settings");

    });

// Profile themes

const themes = {

    aero: "linear-gradient(135deg, #dff6ff, #b9e1ef, #e8f8ff)",

    ocean: "linear-gradient(135deg, #b6f1ff, #429ecb, #12618e)",

    nature: "linear-gradient(135deg, #e8ffd1, #a3d875, #d7f4ff)",

    sunset: "linear-gradient(135deg, #ffe6b5, #ffc1a8, #d9c4f6)",

    midnight: "linear-gradient(135deg, #142c50, #315d87, #658eac)"

};

function applyTheme() {

    if (socialData.background) {

        document.body.style.backgroundImage =
            `url("${socialData.background}")`;

    } else {

        document.body.style.backgroundImage =
            themes[socialData.theme] || themes.aero;

    }

}

// Render profile

function renderProfile() {

    profileName.textContent = socialData.name;

    profileBio.textContent = socialData.bio;

    welcomeName.textContent =
        `Welcome, ${socialData.name}!`;

    displayName.value = socialData.name;

    bioInput.value = socialData.bio;

    backgroundSelect.value = socialData.theme;

    if (socialData.avatar) {

        profileAvatar.src = socialData.avatar;

        profileAvatar.hidden = false;

        avatarPlaceholder.hidden = true;

    } else {

        profileAvatar.removeAttribute("src");

        profileAvatar.hidden = true;

        avatarPlaceholder.hidden = false;

    }

    applyTheme();

}

// Convert uploaded images into compressed data URLs

function readImage(file, maxSize) {

    return new Promise((resolve, reject) => {

        if (!file || !file.type.startsWith("image/")) {

            reject(new Error("Please select an image."));

            return;

        }

        const reader = new FileReader();

        reader.onload = () => {

            const image = new Image();

            image.onload = () => {

                const scale = Math.min(
                    maxSize / image.width,
                    maxSize / image.height,
                    1
                );

                const canvas = document.createElement("canvas");

                canvas.width = Math.max(
                    1,
                    Math.round(image.width * scale)
                );

                canvas.height = Math.max(
                    1,
                    Math.round(image.height * scale)
                );

                const context = canvas.getContext("2d");

                context.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", 0.8)
                );

            };

            image.onerror = reject;

            image.src = reader.result;

        };

        reader.onerror = reject;

        reader.readAsDataURL(file);

    });

}

// Save profile

document.getElementById("save-profile")
    .addEventListener("click", async () => {

        const previousData = { ...socialData };

        try {

            socialData.name =
                displayName.value.trim() || "Mikey";

            socialData.bio =
                bioInput.value.trim();

            socialData.theme =
                backgroundSelect.value;

            if (avatarUpload.files[0]) {

                socialData.avatar = await readImage(
                    avatarUpload.files[0],
                    400
                );

            }

            if (backgroundUpload.files[0]) {

                socialData.background = await readImage(
                    backgroundUpload.files[0],
                    1600
                );

            }

            if (!saveData()) {

                socialData = previousData;

                return;

            }

            avatarUpload.value = "";

            backgroundUpload.value = "";

            renderProfile();

            showPage("profile");

            updateStatus("Profile successfully saved.");

        } catch (error) {

            socialData = previousData;

            updateStatus("Unable to load selected image.");

            console.error(error);

        }

    });

// Remove custom background

document.getElementById("remove-background")
    .addEventListener("click", () => {

        const previousBackground = socialData.background;

        socialData.background = "";

        if (!saveData()) {

            socialData.background = previousBackground;

            return;

        }

        backgroundUpload.value = "";

        applyTheme();

        updateStatus("Custom background removed.");

    });

// Date formatting

function formatDate(date) {

    return new Date(date).toLocaleString("en-GB", {

        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"

    });

}

// Create a safe HTML element

function createElement(tag, className, content) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (content !== undefined) {
        element.textContent = content;
    }

    return element;

}

// Activity feed

function renderActivity() {

    activityFeed.replaceChildren();

    if (socialData.activity.length === 0) {

        activityFeed.appendChild(
            createElement(
                "p",
                "muted",
                "No status updates yet."
            )
        );

        return;

    }

    socialData.activity.forEach((entry, index) => {

        const item = createElement(
            "div",
            "activity-item"
        );

        const name = createElement(
            "strong",
            "",
            entry.name
        );

        const text = createElement(
            "p",
            "",
            entry.text
        );

        const date = createElement(
            "span",
            "entry-date",
            formatDate(entry.date)
        );

        const removeButton = createElement(
            "button",
            "entry-delete",
            "Delete"
        );

        removeButton.addEventListener("click", () => {

            socialData.activity.splice(index, 1);

            saveData();

            renderActivity();

        });

        item.append(name, text, date, removeButton);

        activityFeed.appendChild(item);

    });

}

// Post status

function postStatus() {

    const text = statusInput.value.trim();

    if (!text) return;

    socialData.activity.unshift({

        name: socialData.name,
        text: text,
        date: Date.now()

    });

    statusInput.value = "";

    if (saveData()) {
        updateStatus("Status update posted.");
    }

    renderActivity();

}

document.getElementById("post-status")
    .addEventListener("click", postStatus);

// Guestbook

function renderGuestbook() {

    guestbookEntries.replaceChildren();

    if (socialData.guestbook.length === 0) {

        guestbookEntries.appendChild(
            createElement(
                "p",
                "muted",
                "Be the first to sign this guestbook!"
            )
        );

        return;

    }

    socialData.guestbook.forEach((entry, index) => {

        const item = createElement(
            "div",
            "guestbook-item"
        );

        const name = createElement(
            "strong",
            "",
            entry.name
        );

        const message = createElement(
            "p",
            "",
            entry.message
        );

        const date = createElement(
            "span",
            "entry-date",
            formatDate(entry.date)
        );

        const removeButton = createElement(
            "button",
            "entry-delete",
            "Delete"
        );

        removeButton.addEventListener("click", () => {

            socialData.guestbook.splice(index, 1);

            saveData();

            renderGuestbook();

        });

        item.append(
            name,
            message,
            date,
            removeButton
        );

        guestbookEntries.appendChild(item);

    });

}

// Sign guestbook

document.getElementById("post-guestbook")
    .addEventListener("click", () => {

        const name = guestName.value.trim();

        const message = guestMessage.value.trim();

        if (!name || !message) {

            updateStatus("Enter your name and message.");

            return;

        }

        socialData.guestbook.unshift({

            name: name,
            message: message,
            date: Date.now()

        });

        guestName.value = "";

        guestMessage.value = "";

        if (saveData()) {
            updateStatus("Guestbook signed.");
        }

        renderGuestbook();

    });

// Friends sidebar

function renderMiniFriends() {

    miniFriends.replaceChildren();

    friends.forEach(friend => {

        const item = createElement(
            "div",
            "mini-friend"
        );

        const avatar = createElement(
            "span",
            "",
            friend.avatar
        );

        const name = createElement(
            "span",
            "",
            friend.name
        );

        const indicator = createElement(
            "span",
            friend.online
                ? "online-dot"
                : "offline-dot"
        );

        indicator.title =
            friend.online ? "Online" : "Offline";

        item.append(avatar, name, indicator);

        miniFriends.appendChild(item);

    });

}

// Friends directory

function renderFriends(query = "") {

    friendsList.replaceChildren();

    const filtered = friends.filter(friend =>

        friend.name.toLowerCase().includes(
            query.toLowerCase()
        )

    );

    if (filtered.length === 0) {

        friendsList.appendChild(
            createElement("p", "muted", "No friends found.")
        );

    }

    filtered.forEach(friend => {

        const card = createElement(
            "div",
            "friend-card"
        );

        const avatar = createElement(
            "div",
            "friend-avatar",
            friend.avatar
        );

        const info = createElement(
            "div",
            "friend-info"
        );

        const name = createElement(
            "h3",
            "",
            friend.name
        );

        const status = createElement(
            "p",
            "",
            friend.status
        );

        const presence = createElement(
            "p",
            "",
            friend.online ? "Online" : "Offline"
        );

        info.append(name, status, presence);

        const messageButton = createElement(
            "button",
            "",
            "Message"
        );

        messageButton.addEventListener("click", () => {

            messageRecipient.value = friend.name;

            showPage("messages");

        });

        card.append(avatar, info, messageButton);

        friendsList.appendChild(card);

    });

}

// Search friends

friendSearch.addEventListener("input", () => {

    renderFriends(friendSearch.value.trim());

});

// Messenger contacts

function loadRecipients() {

    messageRecipient.replaceChildren();

    friends.forEach(friend => {

        const option = document.createElement("option");

        option.value = friend.name;

        option.textContent =
            `${friend.name} (${friend.online ? "Online" : "Offline"})`;

        messageRecipient.appendChild(option);

    });

}

// Render messages

function renderMessages() {

    messageHistory.replaceChildren();

    const recipient = messageRecipient.value;

    const conversation =
        socialData.messages[recipient] || [];

    if (conversation.length === 0) {

        messageHistory.appendChild(
            createElement(
                "p",
                "muted",
                `Start a conversation with ${recipient}.`
            )
        );

    }

    conversation.forEach(message => {

        const bubble = createElement(
            "div",
            message.sent
                ? "message-bubble sent"
                : "message-bubble"
        );

        const sender = createElement(
            "strong",
            "",
            message.sender
        );

        const text = createElement(
            "div",
            "",
            message.text
        );

        const date = createElement(
            "span",
            "entry-date",
            formatDate(message.date)
        );

        bubble.append(sender, text, date);

        messageHistory.appendChild(bubble);

    });

    messageHistory.scrollTop =
        messageHistory.scrollHeight;

}

// Simulated replies

const replies = [
    "Hey! How are you doing?",
    "Aero Net is looking amazing!",
    "Have you visited Aqua World today?",
    "I'm listening to some music right now.",
    "Hope you're having a great day!",
    "Thanks for messaging me!"
];

// Send message

function sendMessage() {

    const text = messageInput.value.trim();

    const recipient = messageRecipient.value;

    if (!text || !recipient) return;

    if (!socialData.messages[recipient]) {

        socialData.messages[recipient] = [];

    }

    socialData.messages[recipient].push({

        sender: socialData.name,
        text: text,
        sent: true,
        date: Date.now()

    });

    messageInput.value = "";

    if (saveData()) {
        updateStatus("Message sent locally.");
    }

    renderMessages();

    const friend = friends.find(
        person => person.name === recipient
    );

    if (friend && friend.online) {

        const currentData = socialData;

        setTimeout(() => {

            if (socialData !== currentData) return;

            const reply = replies[
                Math.floor(Math.random() * replies.length)
            ];

            socialData.messages[recipient].push({

                sender: recipient,
                text: reply,
                sent: false,
                date: Date.now()

            });

            saveData();

            if (messageRecipient.value === recipient) {

                renderMessages();

            }

        }, 1200 + Math.random() * 1500);

    }

}

document.getElementById("send-message")
    .addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        sendMessage();

    }

});

messageRecipient.addEventListener(
    "change",
    renderMessages
);

// Reset Aero Social

document.getElementById("reset-profile")
    .addEventListener("click", () => {

        const confirmed = confirm(
            "Reset Aero Social? All saved profile information, posts and messages will be deleted."
        );

        if (!confirmed) return;

        try {

            localStorage.removeItem(STORAGE_KEY);

        } catch (error) {

            updateStatus("Unable to reset saved data.");

            return;

        }

        socialData = createDefaultData();

        avatarUpload.value = "";

        backgroundUpload.value = "";

        statusInput.value = "";

        messageInput.value = "";

        guestName.value = "";

        guestMessage.value = "";

        renderProfile();

        renderActivity();

        renderGuestbook();

        renderMessages();

        showPage("profile");

        updateStatus("Aero Social has been reset.");

    });

// Initialise Aero Social

renderProfile();

renderActivity();

renderGuestbook();

renderMiniFriends();

renderFriends();

loadRecipients();

renderMessages();

showPage("profile");
