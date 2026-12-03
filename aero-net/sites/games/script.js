
// ========================================
// AERO GAMES
// ========================================

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const homePage = document.getElementById("arcade-home");
const gamePage = document.getElementById("game-page");
const scoresPage = document.getElementById("scores-page");

const gameTitle = document.getElementById("game-title");
const gameMessage = document.getElementById("game-message");
const gameControls = document.getElementById("game-controls");

const scoreDisplay = document.getElementById("score");
const bestDisplay = document.getElementById("best-score");
const mineBoard = document.getElementById("mine-board");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const STORAGE_KEY = "aeroGamesScores";

const gameNames = {
    snake: "Snake",
    minesweeper: "Minesweeper",
    breakout: "Breakout",
    "space-invaders": "Space Invaders"
};

let currentGame = null;
let gameLoop = null;
let running = false;
let score = 0;
let keys = {};

let highScores = loadScores();

// ========================================
// HIGH SCORES
// ========================================

function loadScores() {

    try {

        return JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        ) || {};

    } catch {

        return {};

    }

}

function updateScore(value) {

    score = value;

    scoreDisplay.textContent = score;

    if (!currentGame) return;

    if (score > (highScores[currentGame] || 0)) {

        highScores[currentGame] = score;

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(highScores)
            );

        } catch {

            console.warn("Unable to save high score.");

        }

    }

    bestDisplay.textContent =
        highScores[currentGame] || 0;

}

// ========================================
// NAVIGATION
// ========================================

function stopGame() {

    clearInterval(gameLoop);

    gameLoop = null;

    running = false;

    keys = {};

}

function showHome() {

    stopGame();

    currentGame = null;

    homePage.hidden = false;
    gamePage.hidden = true;
    scoresPage.hidden = true;

}

function showScores() {

    stopGame();

    currentGame = null;

    homePage.hidden = true;
    gamePage.hidden = true;
    scoresPage.hidden = false;

    const list = document.getElementById("high-score-list");

    list.replaceChildren();

    Object.keys(gameNames).forEach(game => {

        const item = document.createElement("div");

        item.className = "high-score-item";

        const name = document.createElement("strong");

        name.textContent = gameNames[game];

        const value = document.createElement("span");

        value.textContent = highScores[game] || 0;

        item.append(name, value);

        list.appendChild(item);

    });

}

document.getElementById("home-button")
    .addEventListener("click", showHome);

document.getElementById("back-button")
    .addEventListener("click", showHome);

document.getElementById("scores-button")
    .addEventListener("click", showScores);

document.getElementById("clear-scores")
    .addEventListener("click", () => {

        if (!confirm("Reset all high scores?")) return;

        highScores = {};

        try {

            localStorage.removeItem(STORAGE_KEY);

        } catch {

            console.warn("Unable to clear saved scores.");

        }

        showScores();

    });

document.querySelectorAll("[data-game]").forEach(button => {

    button.addEventListener("click", () => {

        startGame(button.dataset.game);

    });

});

document.getElementById("restart-button")
    .addEventListener("click", () => {

        if (currentGame) {

            startGame(currentGame);

        }

    });

// ========================================
// GAME MANAGEMENT
// ========================================

function startGame(game) {

    stopGame();

    currentGame = game;

    homePage.hidden = true;
    scoresPage.hidden = true;
    gamePage.hidden = false;

    canvas.hidden = game === "minesweeper";

    mineBoard.hidden = game !== "minesweeper";

    gameTitle.textContent = gameNames[game];

    gameMessage.textContent = "";

    updateScore(0);

    running = true;

    switch (game) {

        case "snake":
            startSnake();
            break;

        case "minesweeper":
            startMinesweeper();
            break;

        case "breakout":
            startBreakout();
            break;

        case "space-invaders":
            startInvaders();
            break;

    }

    if (!canvas.hidden) {

        canvas.focus();

    }

}

function endGame(message) {

    stopGame();

    gameMessage.textContent = message;

}

function clearCanvas(color = "#101c29") {

    ctx.fillStyle = color;

    ctx.fillRect(0, 0, WIDTH, HEIGHT);

}

// ========================================
// KEYBOARD CONTROLS
// ========================================

window.addEventListener("keydown", event => {

    if (!running || currentGame === "minesweeper") return;

    const key = event.key.toLowerCase();

    keys[key] = true;

    if ([
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        " "
    ].includes(key)) {

        event.preventDefault();

    }

    if (currentGame === "snake") {

        changeSnakeDirection(key);

    }

});

window.addEventListener("keyup", event => {

    keys[event.key.toLowerCase()] = false;

});

window.addEventListener("blur", () => {

    keys = {};

});

// ========================================
// GAME 1: SNAKE
// ========================================

const TILE = 20;

const COLS = WIDTH / TILE;
const ROWS = HEIGHT / TILE;

let snake;
let direction;
let nextDirection;
let food;

function startSnake() {

    snake = [
        { x: 8, y: 8 },
        { x: 7, y: 8 },
        { x: 6, y: 8 }
    ];

    direction = { x: 1, y: 0 };

    nextDirection = { x: 1, y: 0 };

    spawnFood();

    gameControls.textContent =
        "Use the arrow keys or WASD to move.";

    gameMessage.textContent =
        "Collect the red food!";

    drawSnake();

    gameLoop = setInterval(updateSnake, 120);

}

function spawnFood() {

    const emptyTiles = [];

    for (let y = 0; y < ROWS; y++) {

        for (let x = 0; x < COLS; x++) {

            const occupied = snake.some(part =>

                part.x === x && part.y === y

            );

            if (!occupied) {

                emptyTiles.push({ x, y });

            }

        }

    }

    if (!emptyTiles.length) {

        food = null;

        return;

    }

    food = emptyTiles[
        Math.floor(Math.random() * emptyTiles.length)
    ];

}

function changeSnakeDirection(key) {

    if (
        (key === "arrowup" || key === "w") &&
        direction.y === 0
    ) {

        nextDirection = { x: 0, y: -1 };

    }

    if (
        (key === "arrowdown" || key === "s") &&
        direction.y === 0
    ) {

        nextDirection = { x: 0, y: 1 };

    }

    if (
        (key === "arrowleft" || key === "a") &&
        direction.x === 0
    ) {

        nextDirection = { x: -1, y: 0 };

    }

    if (
        (key === "arrowright" || key === "d") &&
        direction.x === 0
    ) {

        nextDirection = { x: 1, y: 0 };

    }

}

function updateSnake() {

    if (!running) return;

    direction = { ...nextDirection };

    const head = {

        x: snake[0].x + direction.x,

        y: snake[0].y + direction.y

    };

    const eating = food &&
        head.x === food.x &&
        head.y === food.y;

    const body = eating
        ? snake
        : snake.slice(0, -1);

    const hitWall =

        head.x < 0 ||
        head.y < 0 ||
        head.x >= COLS ||
        head.y >= ROWS;

    const hitBody = body.some(part =>

        part.x === head.x &&
        part.y === head.y

    );

    if (hitWall || hitBody) {

        endGame("Game Over! Press Restart to try again.");

        return;

    }

    snake.unshift(head);

    if (eating) {

        updateScore(score + 10);

        spawnFood();

        if (!food) {

            drawSnake();

            endGame("You filled the entire board!");

            return;

        }

    } else {

        snake.pop();

    }

    drawSnake();

}

function drawSnake() {

    clearCanvas("#142b22");

    ctx.strokeStyle = "#ffffff08";

    for (let x = 0; x <= WIDTH; x += TILE) {

        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();

    }

    for (let y = 0; y <= HEIGHT; y += TILE) {

        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();

    }

    snake.forEach((part, index) => {

        ctx.fillStyle = index === 0
            ? "#c3ff75"
            : "#75c83d";

        ctx.fillRect(

            part.x * TILE + 1,
            part.y * TILE + 1,
            TILE - 2,
            TILE - 2

        );

    });

    if (food) {

        ctx.fillStyle = "#ff5265";

        ctx.beginPath();

        ctx.arc(

            food.x * TILE + TILE / 2,
            food.y * TILE + TILE / 2,
            8,
            0,
            Math.PI * 2

        );

        ctx.fill();

    }

}

// ========================================
// GAME 2: MINESWEEPER
// ========================================

const MINE_SIZE = 9;
const MINE_COUNT = 10;

let cells;
let minesPlaced;
let revealedCount;

function startMinesweeper() {

    cells = [];

    minesPlaced = false;

    revealedCount = 0;

    mineBoard.replaceChildren();

    gameControls.textContent =
        "Left-click to reveal. Right-click to place a flag.";

    gameMessage.textContent =
        "Find all the safe squares!";

    for (let i = 0; i < MINE_SIZE * MINE_SIZE; i++) {

        const button = document.createElement("button");

        button.className = "mine-cell";

        button.setAttribute(
            "aria-label",
            `Hidden square ${i + 1}`
        );

        const cell = {

            mine: false,
            revealed: false,
            flagged: false,
            nearby: 0,
            button: button

        };

        cells.push(cell);

        button.addEventListener("click", () => {

            revealCell(i);

        });

        button.addEventListener("contextmenu", event => {

            event.preventDefault();

            toggleFlag(i);

        });

        mineBoard.appendChild(button);

    }

}

function getNeighbours(index) {

    const row = Math.floor(index / MINE_SIZE);
    const col = index % MINE_SIZE;

    const neighbours = [];

    for (let y = -1; y <= 1; y++) {

        for (let x = -1; x <= 1; x++) {

            if (x === 0 && y === 0) continue;

            const newRow = row + y;
            const newCol = col + x;

            if (
                newRow >= 0 &&
                newRow < MINE_SIZE &&
                newCol >= 0 &&
                newCol < MINE_SIZE
            ) {

                neighbours.push(
                    newRow * MINE_SIZE + newCol
                );

            }

        }

    }

    return neighbours;

}

function placeMines(firstIndex) {

    const excluded = new Set([

        firstIndex,

        ...getNeighbours(firstIndex)

    ]);

    let placed = 0;

    while (placed < MINE_COUNT) {

        const index = Math.floor(
            Math.random() * cells.length
        );

        if (
            !excluded.has(index) &&
            !cells[index].mine
        ) {

            cells[index].mine = true;

            placed++;

        }

    }

    cells.forEach((cell, index) => {

        cell.nearby = getNeighbours(index)
            .filter(i => cells[i].mine)
            .length;

    });

    minesPlaced = true;

}

function revealCell(index) {

    if (!running) return;

    const cell = cells[index];

    if (cell.revealed || cell.flagged) return;

    if (!minesPlaced) {

        placeMines(index);

    }

    if (cell.mine) {

        cells.forEach(item => {

            if (item.mine) {

                item.button.textContent = "💣";

                item.button.classList.add("mine");

            }

        });

        endGame("You hit a mine! Try again.");

        return;

    }

    cell.revealed = true;

    revealedCount++;

    cell.button.classList.add("revealed");

    cell.button.textContent =
        cell.nearby || "";

    cell.button.setAttribute(

        "aria-label",

        `${cell.nearby} nearby mines`

    );

    const colors = [

        "#214c65",
        "#2167c9",
        "#238529",
        "#d43d3d",
        "#6333a3",
        "#8b2929",
        "#168b8b",
        "#222222",
        "#666666"

    ];

    cell.button.style.color = colors[cell.nearby];

    updateScore(revealedCount * 10);

    if (
        revealedCount ===
        MINE_SIZE * MINE_SIZE - MINE_COUNT
    ) {

        updateScore(score + 500);

        endGame("Congratulations! Minefield cleared.");

        return;

    }

    if (cell.nearby === 0) {

        getNeighbours(index).forEach(neighbour => {

            revealCell(neighbour);

        });

    }

}

function toggleFlag(index) {

    if (!running) return;

    const cell = cells[index];

    if (cell.revealed) return;

    cell.flagged = !cell.flagged;

    cell.button.textContent =
        cell.flagged ? "🚩" : "";

    cell.button.setAttribute(

        "aria-label",

        cell.flagged ? "Flagged square" : "Hidden square"

    );

}

// ========================================
// GAME 3: BREAKOUT
// ========================================

let paddle;
let ball;
let bricks;

function startBreakout() {

    paddle = {

        x: WIDTH / 2 - 45,
        y: HEIGHT - 22,
        width: 90,
        height: 12

    };

    ball = {

        x: WIDTH / 2,
        y: HEIGHT - 45,
        vx: 3,
        vy: -3,
        radius: 6

    };

    bricks = [];

    const colors = [

        "#f16a6a",
        "#ffae52",
        "#ffe16b",
        "#8ed66b",
        "#5bc9f2"

    ];

    for (let row = 0; row < 5; row++) {

        for (let col = 0; col < 8; col++) {

            bricks.push({

                x: 15 + col * 57,
                y: 25 + row * 22,
                width: 52,
                height: 17,
                color: colors[row],
                active: true

            });

        }

    }

    gameControls.textContent =
        "Use Left / Right or A / D to move the paddle.";

    gameMessage.textContent =
        "Destroy all the bricks!";

    drawBreakout();

    gameLoop = setInterval(updateBreakout, 1000 / 60);

}

function updateBreakout() {

    if (!running) return;

    if (keys.arrowleft || keys.a) {

        paddle.x -= 6;

    }

    if (keys.arrowright || keys.d) {

        paddle.x += 6;

    }

    paddle.x = Math.max(

        0,

        Math.min(WIDTH - paddle.width, paddle.x)

    );

    const oldX = ball.x;
    const oldY = ball.y;

    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.x - ball.radius <= 0) {

        ball.x = ball.radius;
        ball.vx = Math.abs(ball.vx);

    }

    if (ball.x + ball.radius >= WIDTH) {

        ball.x = WIDTH - ball.radius;
        ball.vx = -Math.abs(ball.vx);

    }

    if (ball.y - ball.radius <= 0) {

        ball.y = ball.radius;
        ball.vy = Math.abs(ball.vy);

    }

    if (

        ball.vy > 0 &&

        ball.y + ball.radius >= paddle.y &&

        oldY + ball.radius <= paddle.y &&

        ball.x >= paddle.x - ball.radius &&

        ball.x <= paddle.x + paddle.width + ball.radius

    ) {

        const hitPosition =

            (ball.x - paddle.x - paddle.width / 2) /

            (paddle.width / 2);

        ball.vx = hitPosition * 4.5;

        ball.vy = -Math.max(
            2.5,
            Math.abs(ball.vy)
        );

        ball.y = paddle.y - ball.radius;

    }

    for (const brick of bricks) {

        if (!brick.active) continue;

        const collision =

            ball.x + ball.radius > brick.x &&

            ball.x - ball.radius < brick.x + brick.width &&

            ball.y + ball.radius > brick.y &&

            ball.y - ball.radius < brick.y + brick.height;

        if (collision) {

            brick.active = false;

            if (

                oldX + ball.radius <= brick.x ||

                oldX - ball.radius >= brick.x + brick.width

            ) {

                ball.vx *= -1;

            } else {

                ball.vy *= -1;

            }

            updateScore(score + 10);

            break;

        }

    }

    drawBreakout();

    if (ball.y - ball.radius > HEIGHT) {

        endGame("Game Over! You missed the ball.");

        return;

    }

    if (bricks.every(brick => !brick.active)) {

        updateScore(score + 500);

        endGame("You destroyed every brick!");

    }

}

function drawBreakout() {

    clearCanvas("#14213b");

    bricks.forEach(brick => {

        if (!brick.active) return;

        ctx.fillStyle = brick.color;

        ctx.fillRect(

            brick.x,
            brick.y,
            brick.width,
            brick.height

        );

        ctx.fillStyle = "#ffffff55";

        ctx.fillRect(

            brick.x,
            brick.y,
            brick.width,
            3

        );

    });

    ctx.fillStyle = "#9ae9ff";

    ctx.fillRect(

        paddle.x,
        paddle.y,
        paddle.width,
        paddle.height

    );

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.arc(

        ball.x,
        ball.y,
        ball.radius,
        0,
        Math.PI * 2

    );

    ctx.fill();

}

// ========================================
// GAME 4: SPACE INVADERS
// ========================================

let player;
let aliens;
let bullets;
let enemyBullets;

let alienDirection;
let lastShot;
let lastEnemyShot;

function startInvaders() {

    player = {

        x: WIDTH / 2 - 15,
        y: HEIGHT - 35,
        width: 30,
        height: 20

    };

    aliens = [];

    bullets = [];

    enemyBullets = [];

    alienDirection = 1;

    lastShot = 0;

    lastEnemyShot = Date.now();

    for (let row = 0; row < 4; row++) {

        for (let col = 0; col < 8; col++) {

            aliens.push({

                x: 30 + col * 48,
                y: 30 + row * 30,
                width: 26,
                height: 20,
                active: true

            });

        }

    }

    gameControls.textContent =
        "Left / Right or A / D to move. Space to shoot.";

    gameMessage.textContent =
        "Defend Earth from the alien invasion!";

    drawInvaders();

    gameLoop = setInterval(updateInvaders, 1000 / 60);

}

function intersects(a, b) {

    return (

        a.x < b.x + b.width &&

        a.x + a.width > b.x &&

        a.y < b.y + b.height &&

        a.y + a.height > b.y

    );

}

function updateInvaders() {

    if (!running) return;

    if (keys.arrowleft || keys.a) {

        player.x -= 4;

    }

    if (keys.arrowright || keys.d) {

        player.x += 4;

    }

    player.x = Math.max(

        0,

        Math.min(WIDTH - player.width, player.x)

    );

    const now = Date.now();

    if (keys[" "] && now - lastShot > 220) {

        bullets.push({

            x: player.x + player.width / 2 - 2,
            y: player.y,
            width: 4,
            height: 12

        });

        lastShot = now;

    }

    const activeAliens = aliens.filter(alien => alien.active);

    if (!activeAliens.length) {

        updateScore(score + 500);

        endGame("Victory! Earth has been saved.");

        return;

    }

    const speed = 0.65 + (32 - activeAliens.length) * 0.035;

    const hitEdge = activeAliens.some(alien =>

        alien.x + alienDirection * speed < 5 ||

        alien.x + alien.width + alienDirection * speed > WIDTH - 5

    );

    if (hitEdge) {

        alienDirection *= -1;

        activeAliens.forEach(alien => {

            alien.y += 12;

        });

    }

    activeAliens.forEach(alien => {

        alien.x += alienDirection * speed;

    });

    if (now - lastEnemyShot > 850) {

        const shooter = activeAliens[

            Math.floor(Math.random() * activeAliens.length)

        ];

        enemyBullets.push({

            x: shooter.x + shooter.width / 2,
            y: shooter.y + shooter.height,
            width: 4,
            height: 10

        });

        lastEnemyShot = now;

    }

    bullets.forEach(bullet => {

        bullet.y -= 7;

        for (const alien of aliens) {

            if (!alien.active) continue;

            if (intersects(bullet, alien)) {

                alien.active = false;

                bullet.y = -100;

                updateScore(score + 20);

                break;

            }

        }

    });

    bullets = bullets.filter(bullet => bullet.y > -20);

    for (const bullet of enemyBullets) {

        bullet.y += 3;

        if (intersects(bullet, player)) {

            drawInvaders();

            endGame("Your spaceship was destroyed!");

            return;

        }

    }

    enemyBullets = enemyBullets.filter(

        bullet => bullet.y < HEIGHT

    );

    if (activeAliens.some(alien =>

        alien.active &&

        alien.y + alien.height >= player.y

    )) {

        endGame("The aliens reached Earth!");

        return;

    }

    drawInvaders();

}

function drawInvaders() {

    clearCanvas("#080f25");

    // Background stars

    ctx.fillStyle = "#ffffff55";

    for (let i = 0; i < 65; i++) {

        ctx.fillRect(

            (i * 137) % WIDTH,
            (i * 73) % HEIGHT,
            2,
            2

        );

    }

    // Alien sprites

    aliens.forEach(alien => {

        if (!alien.active) return;

        ctx.fillStyle = "#8cf06a";

        ctx.fillRect(

            alien.x + 4,
            alien.y,
            18,
            15

        );

        ctx.fillRect(

            alien.x,
            alien.y + 6,
            26,
            8

        );

        ctx.fillRect(

            alien.x + 4,
            alien.y + 15,
            5,
            5

        );

        ctx.fillRect(

            alien.x + 17,
            alien.y + 15,
            5,
            5

        );

        ctx.fillStyle = "#080f25";

        ctx.fillRect(alien.x + 7, alien.y + 5, 4, 4);

        ctx.fillRect(alien.x + 16, alien.y + 5, 4, 4);

    });

    // Player spaceship

    ctx.fillStyle = "#83e6ff";

    ctx.fillRect(

        player.x,
        player.y + 8,
        player.width,
        12

    );

    ctx.fillRect(

        player.x + 10,
        player.y,
        10,
        12

    );

    // Player bullets

    ctx.fillStyle = "#fff37d";

    bullets.forEach(bullet => {

        ctx.fillRect(

            bullet.x,
            bullet.y,
            bullet.width,
            bullet.height

        );

    });

    // Enemy bullets

    ctx.fillStyle = "#ff6575";

    enemyBullets.forEach(bullet => {

        ctx.fillRect(

            bullet.x,
            bullet.y,
            bullet.width,
            bullet.height

        );

    });

}

// ========================================
// INITIALISE
// ========================================

showHome();
