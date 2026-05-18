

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
const stageBanner = document.getElementById('stageBanner');
const stageNameEl = document.getElementById('stageName');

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
let lastEnemyShotTime = 0;
let enemyShotInterval = 1100;
let currentDifficulty = 'normal';
let audioContext = null;
let musicGain = null;
let musicInterval = null;
let musicStep = 0;

let screenShake = 0;
let rainbowMode = false;
let overdriveMode = false;
let spreadShotActive = false;

const STAGE_NAMES = [
  'NEON START',
  'RIZZ RISE',
  'FIREWALL',
  'AURA CHARGE',
  'OVERLORD WAR',
];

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

  moveDown() {
    this.baseY += 40;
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
    this.phase = 1;
    this.hitFlash = 0;
    this.orbAngle = 0;
  }

  update() {
    if (!this.arrived) {
      this.y += 2.5;

      if (this.y >= this.targetY) {
        this.arrived = true;
      }

      screenShake = 20;
    } else {
      screenShake = 8 + this.phase * 3;

      if (this.health <= 200 && this.phase === 1) {
        this.phase = 2;
        this.hitFlash = 1;
        screenShake = 18;
      }

      if (this.health <= 100 && this.phase === 2) {
        this.phase = 3;
        this.hitFlash = 1;
        screenShake = 26;
      }
    }

    this.rotation += 0.03 + this.phase * 0.01;
    this.orbAngle += 0.04 + this.phase * 0.008;
    this.hitFlash = Math.max(0, this.hitFlash - 0.1);

    if (Math.random() < 0.08 + this.phase * 0.05) {
      this.fireBullets();
    }
  }

  fireBullets() {
    const rings = 3 + this.phase;
    const count = 18 + this.phase * 4;

    for (let ring = 0; ring < rings; ring++) {
      for (let i = 0; i < count; i++) {
        const angle =
          (i / count) * Math.PI * 2 +
          performance.now() / 700 +
          ring * 0.15;

        const bullet = new EnemyBullet(
          this.x + this.width / 2,
          this.y + this.height / 2
        );

        const speed = 2.2 + ring * 0.4 + this.phase * 0.2;

        bullet.velocity.x =
          Math.cos(angle) * speed +
          Math.sin(performance.now() / 600) *
            0.2 *
            this.phase;
        bullet.velocity.y =
          Math.sin(angle) * speed +
          0.2 * this.phase;

        enemyBullets.push(bullet);
      }
    }

    if (this.phase >= 2 && player) {
      const aimAngle = Math.atan2(
        player.y - (this.y + this.height / 2),
        player.x - (this.x + this.width / 2)
      );

      for (let i = -1; i <= 1; i++) {
        const bullet = new EnemyBullet(
          this.x + this.width / 2,
          this.y + this.height / 2
        );

        const spread =
          i * 0.12 +
          Math.sin(performance.now() / 200) * 0.04;

        bullet.velocity.x =
          Math.cos(aimAngle + spread) * 5;
        bullet.velocity.y =
          Math.sin(aimAngle + spread) * 5;

        enemyBullets.push(bullet);
      }
    }

    if (this.phase === 3) {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + this.orbAngle;
        const bullet = new EnemyBullet(
          this.x + this.width / 2 + Math.cos(angle) * 70,
          this.y + this.height / 2 + Math.sin(angle) * 70
        );

        bullet.velocity.x = Math.cos(angle) * 3;
        bullet.velocity.y = Math.sin(angle) * 3;
        enemyBullets.push(bullet);
      }
    }
  }

  getHit() {
    this.hitFlash = 1;
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: this.x + this.width / 2,
        y: this.y + this.height / 2,
        vx: randomRange(-8, 8),
        vy: randomRange(-8, 8),
        life: 50,
      });
    }
  }

  draw() {
    const hue = (performance.now() / 20) % 360;

    ctx.save();

    if (this.hitFlash > 0) {
      ctx.globalAlpha = 0.4 + this.hitFlash * 0.4;
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }

    ctx.translate(
      this.x + this.width / 2,
      this.y + this.height / 2
    );

    ctx.rotate(this.rotation);

    const pulse = Math.sin(performance.now() / 200) * 0.15 + 1;

    ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
    ctx.shadowBlur = 180;

    for (let i = 3; i >= 1; i--) {
      ctx.fillStyle = `rgba(255, 0, 110, ${0.14 / i})`;
      ctx.beginPath();
      ctx.arc(0, 0, 140 * i * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    const gradient = ctx.createRadialGradient(
      0,
      0,
      20,
      0,
      0,
      120
    );

    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, `hsl(${hue}, 100%, 60%)`);
    gradient.addColorStop(1, '#4b0024');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 100 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + performance.now() / 800;
      const x1 = Math.cos(angle) * 110 * pulse;
      const y1 = Math.sin(angle) * 110 * pulse;
      const x2 = Math.cos(angle) * 155 * pulse;
      const y2 = Math.sin(angle) * 155 * pulse;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + this.orbAngle;
      const orbX = Math.cos(angle) * 130 * pulse;
      const orbY = Math.sin(angle) * 130 * pulse;
      ctx.beginPath();
      ctx.fillStyle = `hsl(${(hue + i * 40) % 360}, 100%, 70%)`;
      ctx.arc(orbX, orbY, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Orbitron';
    ctx.textAlign = 'center';
    ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
    ctx.shadowBlur = 30;
    ctx.fillText('⚡ RIZZ OVERLORD ⚡', 0, -10);
    ctx.fillText(`PHASE ${this.phase}`, 0, 40);

    ctx.restore();

    const barX = this.x + 10;
    const barY = this.y - 30;
    const barWidth = this.width - 20;
    const barHeight = 18;

    ctx.fillStyle = '#1a0000';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
    ctx.lineWidth = 3;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
    ctx.shadowBlur = 20;
    ctx.fillRect(barX, barY, (this.health / 300) * barWidth, barHeight);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Orbitron';
    ctx.textAlign = 'center';
    ctx.shadowColor = `hsl(${hue}, 100%, 80%)`;
    ctx.shadowBlur = 12;
    ctx.fillText(
      `HEALTH: ${Math.max(0, this.health)}`,
      this.x + this.width / 2,
      barY - 6
    );
  }
}

function createExplosion(x, y) {
  screenShake = 3;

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
    bullets.push(new Bullet(player.x - 5, player.y));
    bullets.push(new Bullet(player.x + 75, player.y));
  } else {
    bullets.push(new Bullet(player.x + 35, player.y));
  }
}

function activatePowerup(type) {
  powerupInventory.push(type);

  applyPowerupEffects();
}

function showPowerupSelection() {
  gameRunning = false;

  const choices = [];
  for (let i = 0; i < 4; i++) {
    choices.push(pickWeightedPowerup());
  }

  powerupOptionsEl.innerHTML = '';

  choices.forEach((type) => {
    const powerup = POWERUP_TYPES[type];
    const btn = document.createElement('button');
    btn.className = 'powerup-btn';
    btn.style.borderColor = powerup.color;
    btn.style.color = powerup.color;
    btn.innerHTML = `<strong>${powerup.label}</strong><small>${powerup.desc}</small>`;

    btn.addEventListener('click', () => {
      activatePowerup(type);
      gameRunning = true;
      showScreen('gameFrame');
      update();
    });

    powerupOptionsEl.appendChild(btn);
  });

  showScreen('powerupSelectScreen');
}

function applyPowerupEffects() {
  const counts = {};

  powerupInventory.forEach((p) => {
    counts[p] = (counts[p] || 0) + 1;
  });

  spreadShotActive = counts.spreadShot > 0;

  shieldCharges =
    (counts.shield || 0) * 2 +
    (counts.megaShield || 0) * 4;

  playerShield = shieldCharges > 0;

  fireRateMultiplier =
    1 + (counts.rapidFire || 0) * 0.9;

  if (counts.overclock) {
    autoFire = true;
    fireRateMultiplier += counts.overclock * 1.3;
  }

  if (counts.bulletStorm) {
    fireRateMultiplier +=
      counts.bulletStorm * 1.3;
  }

  if (counts.hyperBeam) {
    fireRateMultiplier += 1;
    spreadShotActive = true;
  }

  if (counts.godMode) {
    overdriveMode = true;
    autoFire = true;
    fireRateMultiplier += 4;
    shieldCharges += 8;
    spreadShotActive = true;
  } else {
    overdriveMode = false;
  }

  if (counts.rainbowMode) {
    rainbowMode = true;
  } else if (!counts.godMode) {
    rainbowMode = false;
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

function bulletHitsBullet(bullet, enemyBullet) {
  const dx = bullet.x - enemyBullet.x;
  const dy = bullet.y - enemyBullet.y;
  return (
    Math.sqrt(dx * dx + dy * dy) <
    bullet.radius + enemyBullet.radius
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

  if (autoFire || overdriveMode || keys[' ']) {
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
      boss.getHit();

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

  const removedBulletIndexes = new Set();

  bullets.forEach((bullet, bulletIndex) => {
    enemyBullets.forEach((enemyBullet, enemyIndex) => {
      if (removedBulletIndexes.has(bulletIndex)) return;

      if (bulletHitsBullet(bullet, enemyBullet)) {
        createExplosion(bullet.x, bullet.y);
        removedBulletIndexes.add(bulletIndex);
        enemyBullets.splice(enemyIndex, 1);
      }
    });
  });

  bullets = bullets.filter(
    (b, index) =>
      !removedBulletIndexes.has(index) && b.y > -20
  );

  enemies.forEach((enemy) => {
    enemy.update();

    enemy.draw();
  });

  if (
    performance.now() - lastEnemyShotTime >
      enemyShotInterval &&
    enemies.length > 0
  ) {
    lastEnemyShotTime = performance.now();

    const shots = Math.min(
      4,
      Math.max(1, Math.floor(enemies.length / 4))
    );

    for (let i = 0; i < shots; i++) {
      const enemy =
        enemies[
          Math.floor(Math.random() * enemies.length)
        ];
      const bullet = new EnemyBullet(
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height
      );
      bullet.velocity.x = randomRange(-1, 1);
      bullet.velocity.y =
        3 +
        level * 0.2 +
        (currentDifficulty === 'hard'
          ? 0.7
          : currentDifficulty === 'easy'
          ? -0.4
          : 0);
      enemyBullets.push(bullet);
    }
  }

  // Check if enemies hit the edges and change direction
  let shouldChangeDirection = false;
  enemies.forEach((enemy) => {
    if (enemy.x + enemy.width > canvas.width) {
      shouldChangeDirection = true;
    }
    if (enemy.x < 0) {
      shouldChangeDirection = true;
    }
  });

  if (shouldChangeDirection) {
    enemyDirection *= -1;
    enemies.forEach((enemy) => {
      enemy.moveDown();
    });
  }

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

    showPowerupSelection();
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

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('ohioHighScore', highScore);
    highScoreEl.textContent = highScore;
  }

  const leaderboard = JSON.parse(localStorage.getItem('ohioLeaderboard')) || [];
  leaderboard.push(score);
  leaderboard.sort((a, b) => b - a);
  leaderboard.splice(10);
  localStorage.setItem('ohioLeaderboard', JSON.stringify(leaderboard));

  gameOverPanel.classList.remove('hidden');
}

function gameOver() {
  gameRunning = false;

  finalScoreEl.innerHTML =
    'YOUR AURA WAS NOT ENOUGH';

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('ohioHighScore', highScore);
    highScoreEl.textContent = highScore;
  }

  const leaderboard = JSON.parse(localStorage.getItem('ohioLeaderboard')) || [];
  leaderboard.push(score);
  leaderboard.sort((a, b) => b - a);
  leaderboard.splice(10);
  localStorage.setItem('ohioLeaderboard', JSON.stringify(leaderboard));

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

  gameOverPanel.classList.add('hidden');
  gameRunning = id === 'gameFrame';

  document
    .getElementById(id)
    .classList.remove('hidden');
}

function showStageBanner() {
  if (!stageBanner) return;

  const stageName =
    STAGE_NAMES[level - 1] || `STAGE ${level}`;
  stageNameEl.textContent = stageName;
  stageBanner.classList.remove('hidden');
  window.clearTimeout(window.stageBannerHideTimeout);
  window.stageBannerHideTimeout = window.setTimeout(() => {
    stageBanner.classList.add('hidden');
  }, 1500);
}

function playBossEntrance() {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const root = 110;
  const overtones = [root, root * 1.5, root * 2.1];

  overtones.forEach((freq, index) => {
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = index === 0 ? 'sawtooth' : 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.15 / (index + 1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(gain).connect(musicGain || audioContext.destination);
    osc.start(now);
    osc.stop(now + 0.7);
  });
}

function startMusic() {
  if (musicInterval) return;

  audioContext =
    audioContext ||
    new (window.AudioContext || window.webkitAudioContext)();

  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }

  musicGain = musicGain || audioContext.createGain();
  musicGain.gain.value = 0.18;
  musicGain.connect(audioContext.destination);

  audioContext.resume().catch(() => {});
  musicStep = 0;
  musicInterval = setInterval(() => {
    const time = audioContext.currentTime;
    const notes = [
      55,
      62,
      65,
      70,
      74,
      78,
      82,
    ];
    const root = notes[musicStep % notes.length];
    const chord = [root, root * 1.26, root * 1.5];

    chord.forEach((freq, index) => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type =
        index === 0
          ? 'sawtooth'
          : index === 1
          ? 'triangle'
          : 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(
        0.02 / (index + 1),
        time
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        time + 0.28
      );
      osc.connect(gain).connect(musicGain);
      osc.start(time);
      osc.stop(time + 0.28);
    });

    musicStep += 1;
  }, 280);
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

  currentDifficulty =
    localStorage.getItem('gameDifficulty') || 'normal';
  enemyShotInterval =
    currentDifficulty === 'hard'
      ? 850
      : currentDifficulty === 'easy'
      ? 1350
      : 1100;

  gameOverPanel.classList.add('hidden');

  spawnEnemies();

  scoreEl.textContent = score;
  levelEl.textContent = level;
  highScoreEl.textContent = highScore;

  startMusic();
  showPowerupSelection();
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

document.getElementById('showLeaderboardBtn').addEventListener('click', () => {
  showScreen('leaderboardScreen');
  const leaderboard = JSON.parse(localStorage.getItem('ohioLeaderboard')) || [];
  leaderboardList.innerHTML = leaderboard.map(score => `<li>${score}</li>`).join('');
  if (leaderboard.length === 0) {
    leaderboardList.innerHTML = '<li>No scores yet. Be the first!</li>';
  }
});

document.getElementById('closeLeaderboardBtn').addEventListener('click', () => {
  showScreen('homeScreen');
});

document.getElementById('showSettingsBtn').addEventListener('click', () => {
  showScreen('settingsScreen');
});

document.getElementById('closeSettingsBtn').addEventListener('click', () => {
  showScreen('homeScreen');
});

document.getElementById('returnHomeBtn').addEventListener('click', () => {
  showScreen('homeScreen');
});

document.getElementById('difficultySelect').addEventListener('change', (event) => {
  const difficulty = event.target.value;
  localStorage.setItem('gameDifficulty', difficulty);
});

document.getElementById('gridToggle').addEventListener('change', (event) => {
  if (event.target.checked) {
    document.body.classList.add('grid-overlay');
  } else {
    document.body.classList.remove('grid-overlay');
  }
  localStorage.setItem('gridOverlay', event.target.checked);
});

window.addEventListener('load', () => {
  createStars();
  const savedGrid = localStorage.getItem('gridOverlay') === 'true';
  if (savedGrid) {
    document.getElementById('gridToggle').checked = true;
    document.body.classList.add('grid-overlay');
  }
  const savedDifficulty = localStorage.getItem('gameDifficulty') || 'normal';
  document.getElementById('difficultySelect').value = savedDifficulty;
});