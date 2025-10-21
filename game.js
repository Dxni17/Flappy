// === CANVAS SETUP ===
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  canvas.width = Math.min(window.innerWidth * 0.9, 400);
  canvas.height = canvas.width * 1.25;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// === VARIABILI DI GIOCO ===
let state = "menu";
let birdY = 200;
let birdVelocity = 0;
let pipes = [];
let score = 0;
let highScore = localStorage.getItem("flappyHighScore") || 0;
let frames = 0;
let newRecord = false;
let bgX = 0;
let groundX = 0;
let lastTime = performance.now();

// === ELEMENTI DOM ===
const menu = document.getElementById("menu");
const playBtn = document.getElementById("playBtn");
const chooseBirdBtn = document.getElementById("chooseBirdBtn");
const birdSelectScreen = document.getElementById("birdSelectScreen");
const birdOptions = document.querySelectorAll(".bird-option");
const backToMenuBtn = document.getElementById("backToMenuBtn");
const gameOverScreen = document.getElementById("gameOverScreen");
const retryBtn = document.getElementById("retryBtn");
const menuBtn = document.getElementById("menuBtn");
const finalScore = document.getElementById("finalScore");
const finalRecord = document.getElementById("finalRecord");
const muteBtn = document.getElementById("muteBtn");
const muteMusicBtn = document.getElementById("muteMusicBtn");
const difficultyBtn = document.getElementById("difficultyBtn");
const playerDisplay = document.getElementById("playerDisplay");
const changeNameBtn = document.getElementById("changeNameBtn");

// === PLAYER NAME ===
let playerName = localStorage.getItem("playerName") || null;
if (!playerName) {
  playerName = prompt("👤 Inserisci il tuo nome giocatore:");
  if (!playerName || playerName.trim() === "") playerName = "Guest";
  localStorage.setItem("playerName", playerName);
}
playerDisplay.textContent = `👤 ${playerName}`;

changeNameBtn.addEventListener("click", () => {
  const newName = prompt("🔁 Inserisci un nuovo nome:");
  if (newName && newName.trim() !== "") {
    playerName = newName.trim();
    localStorage.setItem("playerName", playerName);
    playerDisplay.textContent = `👤 ${playerName}`;
  }
});

// === SELEZIONE UCCELLO ===
let selectedBird = localStorage.getItem("selectedBird") || "img/bird1.png";
const birdImg = new Image();
birdImg.src = selectedBird;

birdOptions.forEach(opt => {
  if (opt.getAttribute("data-bird") === selectedBird)
    opt.classList.add("selected");
  opt.addEventListener("click", () => {
    birdOptions.forEach(o => o.classList.remove("selected"));
    opt.classList.add("selected");
    selectedBird = opt.getAttribute("data-bird");
    localStorage.setItem("selectedBird", selectedBird);
    birdImg.src = selectedBird;
  });
});

const birdPanel = document.getElementById("birdPanel");
const closeBirdPanel = document.getElementById("closeBirdPanel");
chooseBirdBtn.onclick = () => birdPanel.classList.add("active");
closeBirdPanel.onclick = () => birdPanel.classList.remove("active");

// === IMMAGINI ===
const bgImg = new Image();
bgImg.src = "img/background.png";
const groundImg = new Image();
groundImg.src = "img/ground.png";
const pipeTopImg = new Image();
pipeTopImg.src = "img/pipe_top.png";
const pipeBottomImg = new Image();
pipeBottomImg.src = "img/pipe_bottom.png";

// === SUONI ===
const soundJump = new Audio("sounds/jump.mp3");
const soundPoint = new Audio("sounds/point.mp3");
const soundGameOver = new Audio("sounds/gameover.mp3");
const music = new Audio("sounds/music.mp3");
music.loop = true;
soundJump.volume = 0.6;
soundPoint.volume = 0.45;
soundGameOver.volume = 0.7;
music.volume = 0.25;

document.addEventListener("click", () => {
  [soundJump, soundPoint, soundGameOver, music].forEach(snd => {
    snd.muted = false;
    snd.play().then(() => snd.pause()).catch(() => {});
  });
}, { once: true });

// === MUTE ===
let mutedSfx = false;
muteBtn.addEventListener("click", () => {
  mutedSfx = !mutedSfx;
  muteBtn.textContent = mutedSfx ? "🔇" : "🔊";
});
let mutedMusic = false;
muteMusicBtn.addEventListener("click", () => {
  mutedMusic = !mutedMusic;
  music.muted = mutedMusic;
  muteMusicBtn.textContent = mutedMusic ? "🔕" : "🎵";
});

// === DIFFICOLTÀ ===
const difficultyLevels = ["Facile", "Normale", "Difficile"];
const difficultyColors = ["#44cc44", "#ffd633", "#ff3333"];
const difficultyIcons = ["🟢", "🟡", "🔴"];
let currentDifficulty = 0;
difficultyBtn.textContent = "Difficoltà: " + difficultyLevels[currentDifficulty];

function updateDifficultyIndicator() {
  difficultyIndicator.innerHTML = `
    <div style="background-color:${difficultyColors[currentDifficulty]};color:#fff;font-weight:bold;font-size:18px;padding:6px 12px;border-radius:10px;position:fixed;top:15px;left:15px;box-shadow:0 0 10px ${difficultyColors[currentDifficulty]}88;animation:fadePulse 1.5s infinite alternate;">
      ${difficultyIcons[currentDifficulty]} ${difficultyLevels[currentDifficulty]}
    </div>`;
}
updateDifficultyIndicator();

difficultyBtn.addEventListener("click", () => {
  currentDifficulty = (currentDifficulty + 1) % difficultyLevels.length;
  difficultyBtn.textContent = "Difficoltà: " + difficultyLevels[currentDifficulty];
  updateDifficultyIndicator();
  updateLeaderboard(); // ✅ aggiorna mini classifica
});

// === VALORI DI DIFFICOLTÀ ===
function getDifficultyValues() {
  if (currentDifficulty === 0)
    return { GRAVITY: 1450, JUMP: -360, MAX_VELOCITY: 500, PIPE_SPEED: 180, PIPE_GAP: 140, PIPE_INTERVAL: 1.1 };
  else if (currentDifficulty === 2)
    return { GRAVITY: 1800, JUMP: -390, MAX_VELOCITY: 650, PIPE_SPEED: 220, PIPE_GAP: 110, PIPE_INTERVAL: 0.9 };
  return { GRAVITY: 1600, JUMP: -375, MAX_VELOCITY: 580, PIPE_SPEED: 200, PIPE_GAP: 120, PIPE_INTERVAL: 1.0 };
}

// === INPUT ===
document.addEventListener("keydown", handleInput);
document.addEventListener("mousedown", handleInput);
document.addEventListener("touchstart", handleInput);
function handleInput() {
  if (state !== "playing") return;
  birdVelocity = getDifficultyValues().JUMP;
  if (!mutedSfx) new Audio(soundJump.src).play();
}

// === MENU ===
playBtn.onclick = () => {
  menu.style.display = "none";
  restart();
  startGame();
};
retryBtn.onclick = () => {
  gameOverScreen.style.display = "none";
  restart();
  startGame();
};
menuBtn.onclick = () => {
  gameOverScreen.style.display = "none";
  restart();
  state = "menu";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  menu.style.display = "flex";
};

// === GESTIONE GIOCO ===
function startGame() {
  state = "playing";
  if (!mutedMusic) {
    music.currentTime = 0;
    music.play().catch(() => {});
  }
}
function restart() {
  birdY = 200;
  birdVelocity = 0;
  pipes = [];
  score = 0;
  frames = 0;
  newRecord = false;
}

// === GAME OVER ===
function triggerGameOver() {
  if (state !== "playing") return;
  if (!mutedSfx) new Audio(soundGameOver.src).play();
  state = "gameover";
  music.pause();
  music.currentTime = 0;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  finalScore.textContent = "Punti: " + score;
  finalRecord.textContent = "Record: " + highScore;
  gameOverScreen.style.display = "flex";

  const title = gameOverScreen.querySelector("h2");
  if (title) title.style.display = "none";

  let img = document.getElementById("gameOverImage");
  if (!img) {
    img = document.createElement("img");
    img.id = "gameOverImage";
    img.src = "img/gameover.png";
    img.style.width = "300px";
    img.style.opacity = "0";
    img.style.transform = "scale(0.6)";
    img.style.animation = "fadeZoomIn 1.5s ease forwards, pulseGlow 3s infinite";
    gameOverScreen.prepend(img);
  } else {
    img.style.display = "block";
    img.style.animation = "fadeZoomIn 1.5s ease forwards, pulseGlow 3s infinite";
  }

  // ✅ Salva SEMPRE il punteggio della difficoltà corrente
  saveScore(playerName, score);
  updateLeaderboard();

  if (score >= highScore) {
    newRecord = true;
    localStorage.setItem("flappyHighScore", score);
    finalRecord.innerHTML = `
      <span style="display:inline-block;font-family:'Orbitron',sans-serif;font-size:24px;font-weight:700;letter-spacing:2px;color:#ffcc00;text-transform:uppercase;text-shadow:0 0 4px #ffcc00,0 0 10px #ffaa00,0 0 18px #ff8800;animation: goldShine 1.5s ease-in-out infinite;">
        🏆 NUOVO RECORD 🏆
      </span>`;
  }
}

// === PIPE ===
function generatePipe() {
  const { PIPE_GAP } = getDifficultyValues();
  const topHeight = Math.random() * (canvas.height - PIPE_GAP - 110) + 30;
  pipes.push({
    x: canvas.width,
    top: topHeight,
    bottom: topHeight + PIPE_GAP,
    passed: false
  });
}

// === UPDATE ===
function update(dt) {
  if (state !== "playing") return;
  const { GRAVITY, MAX_VELOCITY, PIPE_SPEED, PIPE_INTERVAL } = getDifficultyValues();

  birdVelocity += GRAVITY * dt;
  if (birdVelocity > MAX_VELOCITY) birdVelocity = MAX_VELOCITY;
  birdY += birdVelocity * dt;

  if (birdY > canvas.height - 60 || birdY < 0) triggerGameOver();

  for (let i = pipes.length - 1; i >= 0; i--) {
    pipes[i].x -= PIPE_SPEED * dt;
    if (
      60 + 40 > pipes[i].x &&
      60 < pipes[i].x + 60 &&
      (birdY < pipes[i].top || birdY + 30 > pipes[i].bottom)
    ) triggerGameOver();

    if (!pipes[i].passed && pipes[i].x + 60 < 60) {
      pipes[i].passed = true;
      score++;
      if (!mutedSfx) new Audio(soundPoint.src).play();
      if (score > highScore) {
        highScore = score;
        localStorage.setItem("flappyHighScore", highScore);
        newRecord = true;
      }
    }
    if (pipes[i].x + 60 < 0) pipes.splice(i, 1);
  }

  frames += dt;
  if (frames >= getDifficultyValues().PIPE_INTERVAL) {
    generatePipe();
    frames = 0;
  }
}

// === DRAW ===
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { PIPE_SPEED } = getDifficultyValues();

  bgX -= PIPE_SPEED * 0.3 * (1 / 60);
  if (bgX <= -canvas.width) bgX = 0;
  ctx.drawImage(bgImg, bgX, 0, canvas.width, canvas.height);
  ctx.drawImage(bgImg, bgX + canvas.width, 0, canvas.width, canvas.height);

  if (state === "menu") {
    const birdFloat = Math.sin(performance.now() / 200) * 10;
    ctx.drawImage(birdImg, canvas.width / 2 - 20, canvas.height / 2 - 60 + birdFloat, 40, 30);
    return;
  }

  for (const p of pipes) {
    ctx.drawImage(pipeTopImg, p.x, p.top - pipeTopImg.height, 60, pipeTopImg.height);
    ctx.drawImage(pipeBottomImg, p.x, p.bottom, 60, pipeBottomImg.height);
  }

  ctx.save();
  ctx.translate(60 + 20, birdY + 15);
  const rot = Math.min(Math.max(birdVelocity / 300, -0.6), 0.6);
  ctx.rotate(rot);
  ctx.drawImage(birdImg, -20, -15, 40, 30);
  ctx.restore();

  groundX -= PIPE_SPEED * 0.5 * (1 / 60);
  if (groundX <= -canvas.width) groundX = 0;
  const gH = 30;
  ctx.drawImage(groundImg, groundX, canvas.height - gH, canvas.width, gH);
  ctx.drawImage(groundImg, groundX + canvas.width, canvas.height - gH, canvas.width, gH);

  if (state === "playing") {
    ctx.font = "bold 36px sans-serif";
    ctx.fillStyle = "white";
    ctx.strokeStyle = "black";
    ctx.lineWidth = 4;
    ctx.textAlign = "center";
    ctx.fillText(score, canvas.width / 2, 80);
    ctx.strokeText(score, canvas.width / 2, 80);
  }
}

// === CLASSIFICHE MULTIPLE ===
function getLeaderboardKey() {
  return "leaderboard_" + difficultyLevels[currentDifficulty];
}
let lastUpdatedPlayer = null;

function saveScore(name, score) {
  const key = getLeaderboardKey();
  let scores = JSON.parse(localStorage.getItem(key) || "[]");
  let updated = false;

  const existingIndex = scores.findIndex(e => e.name.toLowerCase() === name.toLowerCase());
  if (existingIndex >= 0) {
    if (score > scores[existingIndex].score) {
      scores[existingIndex].score = score;
      updated = true;
    }
  } else {
    scores.push({ name, score });
    updated = true;
  }

  scores.sort((a, b) => b.score - a.score);
  scores = scores.slice(0, 100);

  if (updated) lastUpdatedPlayer = name;

  localStorage.setItem(key, JSON.stringify(scores));
  updateLeaderboard();
}

function updateLeaderboard() {
  const key = getLeaderboardKey();
  const scores = JSON.parse(localStorage.getItem(key) || "[]");
  const list = document.getElementById("scoreList");
  list.innerHTML = "";

  document.querySelector("#leaderboard h3").textContent =
    "🏆 " + difficultyLevels[currentDifficulty];

  scores.slice(0, 5).forEach((entry, i) => {
    const li = document.createElement("li");
    if (i === 0)
      li.innerHTML = `<span class="name gold-glow">👑 ${entry.name}</span><span class="score gold-glow">${entry.score}</span>`;
    else
      li.innerHTML = `<span class="name">${i + 1}. ${entry.name}</span><span class="score">${entry.score}</span>`;

    if (entry.name.toLowerCase() === (lastUpdatedPlayer || "").toLowerCase())
      li.classList.add("bounce-new");
    list.appendChild(li);
  });

  if (lastUpdatedPlayer) setTimeout(() => (lastUpdatedPlayer = null), 2000);
}

function updateFullLeaderboard(mode) {
  const key = "leaderboard_" + mode;
  const scores = JSON.parse(localStorage.getItem(key) || "[]");
  const list = document.getElementById("leaderboardList");
  list.innerHTML = "";

  scores.slice(0, 100).forEach((entry, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${i + 1}. ${entry.name}</span><span>${entry.score}</span>`;
    list.appendChild(li);
  });
}

// === FULL LEADERBOARD PANEL ===
const fullLeaderboard = document.getElementById("fullLeaderboard");
const openLeaderboard = document.getElementById("openLeaderboard");
const closeLeaderboard = document.getElementById("closeLeaderboard");
const tabs = document.querySelectorAll(".tab");

openLeaderboard.addEventListener("click", () => {
  fullLeaderboard.classList.add("show");
  const active = document.querySelector(".tab.active").dataset.mode;
  updateFullLeaderboard(active);
});
closeLeaderboard.addEventListener("click", () => {
  fullLeaderboard.classList.remove("show");
});
tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    tabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    updateFullLeaderboard(tab.dataset.mode);
  });
});

// === LOOP ===
function gameLoop() {
  const now = performance.now();
  const dt = (now - lastTime) / 1000;
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

// === START ===
let loaded = 0;
[bgImg, groundImg, pipeTopImg, pipeBottomImg, birdImg].forEach(img => {
  img.onload = () => {
    loaded++;
    if (loaded === 5) {
      restart();
      gameLoop();
    }
  };
});
updateLeaderboard();
