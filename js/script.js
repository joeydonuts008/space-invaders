// ==========================
// SIGMA INVADERS: AURA UPDATE
// FULL PATCHED VERSION
// ==========================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const highScoreEl = document.getElementById('highScore');
const playBtn = document.getElementById('playBtn');
const retryBtn = document.getElementById('retryBtn');

const gameOverPanel = document.getElementById('gameOver');
const finalScoreEl = document.getElementById('finalScore');

const homeScreen = document.getElementById('homeScreen');
const leaderboardScreen = document.getElementById('leaderboardScreen');
const settingsScreen = document.getElementById('settingsScreen');
const gameFrame = document.getElementById('gameFrame');
const powerupSelectScreen = document.getElementById('powerupSelectScreen');

const powerupOptionsEl = document.getElementById('powerupOptions');

const leaderboardList = document.getElementById('leaderboardList');

const bossIntroScreen = document.getElementById('bossIntroScreen');
const bossTitle = document.getElementById('bossTitle');
const bossDesc = document.getElementById('bossDesc');
const startBossBtn = document.getElementById('startBossBtn');

const keys = {};

const stars = [];
let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];

let player;
let boss = null;

let score = 0;
let level = 1;

let gameRunning = false;

let animationFrameId = null;

let enemyDirection = 1;

let lastShotTime = 0;

let screenShake = 0;
let rainbowMode = false;
let overdriveMode = false;
let spreadShotActive = false;

let highScore = Number(localStorage.getItem('ohioHighScore')) || 0;

let playerShield = false;
let shieldCharges = 0;

let autoFire = false;

let fireRateMultiplier = 1;

let powerupInventory = [];

let isBossLevel = false;
let bossStarted = false;

const COLORS = {
  player: '#75fff3',
  enemy: '#ff4f76',
  bullet: '#ffeb3b',
  enemyBullet: '#ff006e',
};

const POWERUP_TYPES = {
  rapidFire: {
    color: '#ffeb3b',
    label: 'RAPID',
    desc: '2x fire rate',
  },

  spreadShot: {
    color: '#ff4f76',
    label: 'SPREAD',
    desc: '3-way shots',
  },

  shield: {
    color: '#6afff2',
    label: 'SHIELD',
    desc: 'Block hits',
  },

  bulletStorm: {
    color: '#00ff9b',
    label: 'STORM',
    desc: 'Massive fire boost',
  },

  megaShield: {
    color: '#00b4ff',
    label: 'AURA',
    desc: '+2 shields',
  },

  hyperBeam: {
    color: '#ff6b00',
    label: 'BEAM',
    desc: 'Laser mode',
  },

  overclock: {
    color: '#ffffff',
    label: 'OVERCLOCK',
    desc: 'AUTO FIRE',
  },

  nukeShot: {
    color: '#ff0000',
    label: 'NUKE',
    desc: 'Explosive bullets',
  },

  rainbowMode: {
    color: '#ff00ff',
    label: 'RAINBOW',
    desc: 'REALITY COLLAPSE',
  },

  godMode: {
    color: '#00ffff',
    label: 'SIGMA GOD',
    desc: 'MAXIMUM AURA',
  },
};

const POWERUP_CATALOG = [
  { type: 'rapidFire', weight: 24 },
  { type: 'spreadShot', weight: 20 },
  { type: 'shield', weight: 20 },
  { type: 'bulletStorm', weight: 8 },
  { type: 'megaShield', weight: 5 },
  { type: 'hyperBeam', weight: 4 },
  { type: 'overclock', weight: 4 },
  { type: 'nukeShot', weight: 2 },
  { type: 'rainbowMode', weight: 1 },
  { type: 'godMode', weight: 0.3 },
];

function randomRange(min, max) {
  return Math.random() * (max - min) + min;
}

function createStars() {
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 2,
      speed: randomRange(0.2, 1.5),
    });
  }
}

class Player {
  constructor() {
    this.width = 70;
    this.height = 25;

    this.x = canvas.width / 2 - this.width / 2;
    this.y = canvas.height - 80;

    this.speed = 7;
  }

  move() {
    if ((keys.a || keys.ArrowLeft) && this.x > 0) {
      this.x -= this.speed;
    }

    if ((keys.d || keys.ArrowRight) && this.x < canvas.width - this.width) {
      this.x += this.speed;
    }
  }

  draw() {
    ctx.save();

    ctx.translate(this.x, this.y);

    if (overdriveMode) {
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur = 40;
    }

    ctx.fillStyle = COLORS.player;

    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(35, 0);
    ctx.lineTo(70, 20);
    ctx.lineTo(55, 25);
    ctx.lineTo(15, 25);
    ctx.closePath();

    ctx.fill();

    ctx.restore();
  }
}

class Bullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 5;
    this.speed = 10;
  }

  update() {
    this.y -= this.speed;
  }

  draw() {
    ctx.save();

    ctx.fillStyle = COLORS.bullet;
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 20;

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();
  }
}

class EnemyBullet {
  constructor(x, y) {
    this.x = x;
    this.y = y;

    this.radius = 5;

    this.velocity = {
      x: 0,
      y: 0,
    };
  }

  update() {
    this.x += this.velocity.x;
    this.y += this.velocity.y;
  }

  draw() {
    ctx.save();

    ctx.fillStyle = '#ff006e';
    ctx.shadowColor = '#ff006e';
    ctx.shadowBlur = 20;

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);

    ctx.fill();

    ctx.restore();
  }
}

class Enemy {
  constructor(x, y) {
    this.width = 60;
    this.height = 35;

    this.x = x;
    this.y = y;

    this.baseY = y;

    this.speed = 1.5;
    this.bob = Math.random() * 10;
  }

  update() {
    this.x += this.speed * enemyDirection;

    this.bob += 0.05;

    this.y = this.baseY + Math.sin(this.bob) * 4;
  }

  draw() {
    ctx.save();

    ctx.fillStyle = COLORS.enemy;

    ctx.fillRect(this.x, this.y, this.width, this.height);

    ctx.restore();
  }
}

class Boss {
  constructor() {
    this.width = 220;
    this.height = 120;

    this.x = canvas.width / 2 - this.width / 2;
    this.y = -200;

    this.targetY = 80;

    this.health = 300;

    this.arrived = false;

    this.rotation = 0;
  }

  update() {
    if (!this.arrived) {
      this.y += 2.5;

      if (this.y >= this.targetY) {
        this.arrived = true;
      }

      screenShake = 20;
    }

    this.rotation += 0.03;

    if (Math.random() < 0.08) {
      this.fireBullets();
    }
  }

  fireBullets() {
    for (let ring = 0; ring < 3; ring++) {
      for (let i = 0; i < 18; i++) {
        const angle =
          (i / 18) * Math.PI * 2 +
          performance.now() / 700;

        const bullet = new EnemyBullet(
          this.x + this.width / 2,
          this.y + this.height / 2
        );

        bullet.velocity.x = Math.cos(angle) * (2 + ring);
        bullet.velocity.y = Math.sin(angle) * (2 + ring);

        enemyBullets.push(bullet);
      }
    }
  }

  draw() {
    ctx.save();

    ctx.translate(
      this.x + this.width / 2,
      this.y + this.height / 2
    );

    ctx.rotate(this.rotation);

    ctx.shadowColor = '#ff006e';
    ctx.shadowBlur = 80;

    const gradient = ctx.createRadialGradient(
      0,
      0,
      20,
      0,
      0,
      120
    );

    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, '#ff006e');
    gradient.addColorStop(1, '#3a001f');

    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);

    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;

    ctx.stroke();

    ctx.fillStyle = '#ffffff';

    ctx.font = 'bold 26px Orbitron';
    ctx.textAlign = 'center';

    ctx.fillText('RIZZ OVERLORD', 0, 10);

    ctx.restore();

    ctx.fillStyle = '#ffffff';

    ctx.fillRect(180, 30, 440, 18);

    ctx.fillStyle = '#ff006e';

    ctx.fillRect(
      180,
      30,
      (this.health / 300) * 440,
      18
    );
  }
}

function createExplosion(x, y) {
  screenShake = 18;

  for (let i = 0; i < 25; i++) {
    particles.push({
      x,
      y,

      vx: randomRange(-5, 5),
      vy: randomRange(-5, 5),

      life: 40,
    });
  }
}

function drawParticles() {
  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;

    p.life--;

    ctx.fillStyle = `rgba(255,255,255,${p.life / 40})`;

    ctx.fillRect(p.x, p.y, 4, 4);
  });

  particles = particles.filter((p) => p.life > 0);
}

function shoot() {
  const now = Date.now();

  const fireRate = 160 / fireRateMultiplier;

  if (now - lastShotTime < fireRate) return;

  lastShotTime = now;

  if (spreadShotActive) {
    bullets.push(new Bullet(player.x + 35, player.y));
    bullets.push(new Bullet(player.x + 10, player.y));
    bullets.push(new Bullet(player.x + 60, player.y));
  } else {
    bullets.push(new Bullet(player.x + 35, player.y));
  }
}

function activatePowerup(type) {
  powerupInventory.push(type);

  applyPowerupEffects();
}

function applyPowerupEffects() {
  const counts = {};

  powerupInventory.forEach((p) => {
    counts[p] = (counts[p] || 0) + 1;
  });

  spreadShotActive = counts.spreadShot > 0;

  shieldCharges =
    (counts.shield || 0) +
    (counts.megaShield || 0) * 2;

  playerShield = shieldCharges > 0;

  fireRateMultiplier =
    1 + (counts.rapidFire || 0) * 0.5;

  if (counts.overclock) {
    autoFire = true;
    fireRateMultiplier += counts.overclock;
  }

  if (counts.bulletStorm) {
    fireRateMultiplier +=
      counts.bulletStorm * 0.8;
  }

  if (counts.godMode) {
    overdriveMode = true;

    fireRateMultiplier += 10;

    shieldCharges += 999;

    spreadShotActive = true;
  }

  if (counts.rainbowMode) {
    rainbowMode = true;
  }
}

function pickWeightedPowerup() {
  const totalWeight = POWERUP_CATALOG.reduce(
    (sum, p) => sum + p.weight,
    0
  );

  let roll = Math.random() * totalWeight;

  for (const item of POWERUP_CATALOG) {
    roll -= item.weight;

    if (roll <= 0) {
      return item.type;
    }
  }

  return 'rapidFire';
}

function spawnEnemies() {
  enemies = [];

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      enemies.push(
        new Enemy(
          80 + col * 80,
          100 + row * 60
        )
      );
    }
  }
}

function collide(a, b) {
  return (
    a.x > b.x &&
    a.x < b.x + b.width &&
    a.y > b.y &&
    a.y < b.y + b.height
  );
}

function updateStars() {
  stars.forEach((star) => {
    star.y += star.speed;

    if (star.y > canvas.height) {
      star.y = 0;
    }

    ctx.fillStyle = '#ffffff';

    ctx.beginPath();
    ctx.arc(
      star.x,
      star.y,
      star.radius,
      0,
      Math.PI * 2
    );

    ctx.fill();
  });
}

function update() {
  if (!gameRunning) return;

  ctx.save();

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (rainbowMode) {
    ctx.fillStyle = `hsl(${
      performance.now() / 10 % 360
    },100%,15%)`;

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );
  }

  if (screenShake > 0) {
    ctx.translate(
      randomRange(-screenShake, screenShake),
      randomRange(-screenShake, screenShake)
    );

    screenShake *= 0.9;
  }

  updateStars();

  player.move();

  player.draw();

  if (autoFire || overdriveMode) {
    shoot();
  }

  bullets.forEach((bullet, bulletIndex) => {
    bullet.update();

    bullet.draw();

    enemies.forEach((enemy, enemyIndex) => {
      if (collide(bullet, enemy)) {
        createExplosion(enemy.x, enemy.y);

        enemies.splice(enemyIndex, 1);

        bullets.splice(bulletIndex, 1);

        score += 100;

        scoreEl.textContent = score;

        if (
          powerupInventory.includes('nukeShot')
        ) {
          enemies.forEach((nearEnemy, idx) => {
            const dx = nearEnemy.x - enemy.x;
            const dy = nearEnemy.y - enemy.y;

            const dist = Math.sqrt(
              dx * dx + dy * dy
            );

            if (dist < 120) {
              createExplosion(
                nearEnemy.x,
                nearEnemy.y
              );

              enemies.splice(idx, 1);

              score += 50;
            }
          });
        }
      }
    });

    if (
      isBossLevel &&
      boss &&
      collide(bullet, boss)
    ) {
      boss.health--;

      bullets.splice(bulletIndex, 1);

      createExplosion(
        bullet.x,
        bullet.y
      );

      if (boss.health <= 0) {
        gameWon();
      }
    }
  });

  bullets = bullets.filter((b) => b.y > -20);

  enemies.forEach((enemy) => {
    enemy.update();

    enemy.draw();
  });

  enemyBullets.forEach((bullet, i) => {
    bullet.update();

    bullet.draw();

    if (
      bullet.x > player.x &&
      bullet.x < player.x + player.width &&
      bullet.y > player.y &&
      bullet.y < player.y + player.height
    ) {
      if (playerShield) {
        shieldCharges--;

        if (shieldCharges <= 0) {
          playerShield = false;
        }

        enemyBullets.splice(i, 1);

        createExplosion(
          bullet.x,
          bullet.y
        );
      } else {
        gameOver();
      }
    }
  });

  enemyBullets = enemyBullets.filter(
    (b) =>
      b.y < canvas.height + 100 &&
      b.x > -100 &&
      b.x < canvas.width + 100
  );

  drawParticles();

  if (isBossLevel && boss) {
    boss.update();

    boss.draw();
  }

  if (
    enemies.length === 0 &&
    !isBossLevel
  ) {
    level++;

    levelEl.textContent = level;

    if (level >= 5) {
      isBossLevel = true;

      showBossIntro();

      return;
    }

    spawnEnemies();

    const newPower =
      pickWeightedPowerup();

    activatePowerup(newPower);
  }

  ctx.restore();

  animationFrameId =
    requestAnimationFrame(update);
}

function showBossIntro() {
  gameRunning = false;

  showScreen('bossIntroScreen');

  bossTitle.innerHTML =
    '⚠ THE RIZZ OVERLORD HAS AWAKENED ⚠';

  bossDesc.innerHTML =
    'THE AURA LEVELS ARE UNMEASURABLE';

  document.body.style.animation =
    'shake 0.08s infinite';

  let flashes = 0;

  const flashInterval = setInterval(() => {
    document.body.style.background =
      flashes % 2 === 0
        ? '#ff006e'
        : '#000000';

    flashes++;

    if (flashes > 18) {
      clearInterval(flashInterval);

      document.body.style.background =
        '#000000';

      document.body.style.animation = '';
    }
  }, 100);
}

function startBossFight() {
  bossStarted = true;

  boss = new Boss();

  showScreen('gameFrame');

  gameRunning = true;

  update();
}

function gameWon() {
  gameRunning = false;

  finalScoreEl.innerHTML =
    'YOU DEFEATED THE RIZZ OVERLORD';

  gameOverPanel.classList.remove('hidden');
}

function gameOver() {
  gameRunning = false;

  finalScoreEl.innerHTML =
    'YOUR AURA WAS NOT ENOUGH';

  gameOverPanel.classList.remove('hidden');
}

function showScreen(id) {
  [
    homeScreen,
    leaderboardScreen,
    settingsScreen,
    gameFrame,
    powerupSelectScreen,
    bossIntroScreen,
  ].forEach((screen) => {
    screen.classList.add('hidden');
  });

  document
    .getElementById(id)
    .classList.remove('hidden');
}

function startGame() {
  score = 0;

  level = 1;

  bullets = [];
  enemyBullets = [];
  enemies = [];

  powerupInventory = [];

  rainbowMode = false;
  overdriveMode = false;

  fireRateMultiplier = 1;

  player = new Player();

  isBossLevel = false;

  boss = null;

  spawnEnemies();

  activatePowerup(
    pickWeightedPowerup()
  );

  showScreen('gameFrame');

  gameRunning = true;

  update();
}

document.addEventListener(
  'keydown',
  (event) => {
    keys[event.key] = true;

    if (event.code === 'Space') {
      event.preventDefault();

      shoot();
    }
  }
);

document.addEventListener(
  'keyup',
  (event) => {
    keys[event.key] = false;
  }
);

playBtn.addEventListener(
  'click',
  startGame
);

retryBtn.addEventListener(
  'click',
  startGame
);

startBossBtn.addEventListener(
  'click',
  startBossFight
);

window.addEventListener(
  'load',
  createStars
);