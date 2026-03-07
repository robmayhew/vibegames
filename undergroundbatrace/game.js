const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const W = 480;
const H = 640;
canvas.width = W;
canvas.height = H;

// Scale canvas to fit viewport while preserving aspect ratio
function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
window.addEventListener('resize', resize);
resize();

const STATE = { MENU: 'MENU', PLAYING: 'PLAYING', DEAD: 'DEAD', GAMEOVER: 'GAMEOVER' };
let state = STATE.MENU;

function setState(s) { state = s; }

const GRAVITY = 0.5;          // px/frame² (at 60fps feel)
const FLAP_STRENGTH = 8;      // upward velocity on flap
const TERMINAL_VEL = 12;      // max downward velocity
const BAT_W = 40;
const BAT_H = 24;
const BAT_X = W * 0.25;

let bat = {};

function resetBat() {
  bat = { x: BAT_X, y: H / 2, vy: 0, dead: false, deadTimer: 0 };
}
resetBat();

const PIPE_W = 60;
const GAP_HEIGHT_MIN = 100;
const GAP_HEIGHT_MAX = 200;
const PIPE_SPEED_MIN = 2;
const PIPE_SPEED_MAX = 3.5;
const PIPE_SPAWN_INTERVAL_MS = 2000; // ms between spawns

let pipes = [];
let pipeTimer = 0; // ms since last spawn
let score = 0;

function resetPipes() {
  pipes = [];
  pipeTimer = 0;
  score = 0;
}

function spawnPipe() {
  const gapH = GAP_HEIGHT_MIN + Math.random() * (GAP_HEIGHT_MAX - GAP_HEIGHT_MIN);
  const gapY = gapH / 2 + 40 + Math.random() * (H - gapH - 80 - 80); // keep gap away from edges
  const speed = PIPE_SPEED_MIN + Math.random() * (PIPE_SPEED_MAX - PIPE_SPEED_MIN);
  pipes.push({
    x: W + PIPE_W,
    gapY,        // center Y of the gap
    gapH,
    speed,
    sineOffset: Math.random() * Math.PI * 2, // phase offset for sine oscillation
    cleared: false,
  });
}

function getDifficultySpawnInterval() { return PIPE_SPAWN_INTERVAL_MS; }

function checkDifficultyMilestone() {}

const WATER_RISE_PER_PIPE = 15;      // px per pipe cleared
const WATER_LERP_SPEED = 0.04;       // how fast water lerps to target
const WATER_WAVE_AMP = 4;            // wave height in px
const WATER_WAVE_FREQ = 0.04;        // wave frequency (radians per px)

let water = {};

function resetWater() {
  water = {
    surfaceY: H + 20,   // starts below screen
    targetY: H + 20,
    riseAmount: WATER_RISE_PER_PIPE,
    waveTime: 0,
  };
}
resetWater();

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function checkCollisions() {
  if (state !== STATE.PLAYING) return;

  // Ceiling
  if (bat.y < 0) { killBat(); return; }

  // Pipes
  for (const p of pipes) {
    const topH = p.gapY - p.gapH / 2;
    const botY = p.gapY + p.gapH / 2;
    if (
      rectsOverlap(bat.x, bat.y, BAT_W, BAT_H, p.x, 0, PIPE_W, topH) ||
      rectsOverlap(bat.x, bat.y, BAT_W, BAT_H, p.x, botY, PIPE_W, H - botY)
    ) {
      killBat(); return;
    }
  }

  // Water (filled in Task 6)
  if (typeof water !== 'undefined' && bat.y + BAT_H >= water.surfaceY) {
    killBat();
  }
}

const DEAD_ANIM_MS = 800;

function killBat() {
  if (state !== STATE.PLAYING) return;
  setState(STATE.DEAD);
  bat.dead = true;
  bat.deadTimer = DEAD_ANIM_MS;
}

let lastTime = 0;
const MAX_DT = 50; // cap delta to 50ms to prevent spiral-of-death

function loop(ts) {
  const dt = Math.min(ts - lastTime, MAX_DT);
  lastTime = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function update(dt) {
  // Dead tumble
  if (state === STATE.DEAD) {
    bat.deadTimer -= dt;
    bat.vy += GRAVITY * (dt / 16);
    bat.y += bat.vy * (dt / 16);
    if (bat.deadTimer <= 0) {
      setState(STATE.GAMEOVER);
    }
    return;
  }

  if (state !== STATE.PLAYING && state !== STATE.DEAD) return;

  // Bat physics (scale by dt/16 to normalize to ~60fps feel)
  const scale = dt / 16;
  bat.vy += GRAVITY * scale;
  if (bat.vy > TERMINAL_VEL) bat.vy = TERMINAL_VEL;
  bat.y += bat.vy * scale;

  // Spawn pipes
  pipeTimer += dt;
  const spawnInterval = getDifficultySpawnInterval();
  if (pipeTimer >= spawnInterval) {
    pipeTimer -= spawnInterval;
    spawnPipe();
  }

  // Scroll pipes + sine oscillation of gap Y
  const time = performance.now() / 1000;
  for (const p of pipes) {
    p.x -= p.speed * scale;
    // Sine oscillation: gap center moves ±60px around a stable band
    p.gapY = p.gapY + Math.sin(time * 1.2 + p.sineOffset) * 0.4 * scale;
    p.gapY = Math.max(p.gapH / 2 + 20, Math.min(H - p.gapH / 2 - 100, p.gapY));
  }

  // Remove off-screen pipes
  pipes = pipes.filter(p => p.x + PIPE_W > 0);

  // Check pipe cleared
  for (const p of pipes) {
    if (!p.cleared && p.x + PIPE_W < bat.x) {
      p.cleared = true;
      score++;
      water.targetY -= water.riseAmount;
      checkDifficultyMilestone();
    }
  }

  // Water rise (lerp toward target)
  water.surfaceY += (water.targetY - water.surfaceY) * WATER_LERP_SPEED;
  water.waveTime += dt * 0.003;

  checkCollisions();
}
function render() {
  ctx.fillStyle = '#1a0a2e';
  ctx.fillRect(0, 0, W, H);

  // Pipes
  ctx.fillStyle = '#2d4a1e';
  for (const p of pipes) {
    const topH = p.gapY - p.gapH / 2;
    const botY = p.gapY + p.gapH / 2;
    const botH = H - botY;
    ctx.fillRect(p.x, 0, PIPE_W, topH);           // top pipe
    ctx.fillRect(p.x, botY, PIPE_W, botH);         // bottom pipe
  }

  // Water body
  ctx.fillStyle = '#0a3d8f';
  ctx.fillRect(0, water.surfaceY + WATER_WAVE_AMP, W, H - water.surfaceY);

  // Wave surface (sine ripple)
  ctx.fillStyle = '#1a6fd4';
  ctx.beginPath();
  ctx.moveTo(0, water.surfaceY);
  for (let x = 0; x <= W; x += 4) {
    const y = water.surfaceY + Math.sin(x * WATER_WAVE_FREQ + water.waveTime) * WATER_WAVE_AMP;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Bat
  if (state === STATE.PLAYING || state === STATE.DEAD) {
    ctx.save();
    ctx.translate(bat.x + BAT_W / 2, bat.y + BAT_H / 2);
    // Rotate: map vy [-FLAP_STRENGTH..TERMINAL_VEL] to [-30..90] degrees
    const angle = (bat.vy / TERMINAL_VEL) * (Math.PI / 2);
    ctx.rotate(angle);
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(-BAT_W / 2, -BAT_H / 2, BAT_W, BAT_H);
    ctx.restore();
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';

  if (state === STATE.MENU) {
    ctx.fillText('UNDERGROUND BAT RACE', W / 2, H / 2 - 20);
    ctx.fillText('Press SPACE or tap to start', W / 2, H / 2 + 20);
  } else if (state === STATE.GAMEOVER) {
    ctx.fillText('GAME OVER', W / 2, H / 2 - 20);
    ctx.fillText('Press SPACE or tap to restart', W / 2, H / 2 + 20);
  }
}

function startGame() { setState(STATE.PLAYING); }
function flapBat() {
  bat.vy = -FLAP_STRENGTH;
}

function handleInput() {
  if (state === STATE.MENU || state === STATE.GAMEOVER) {
    startGame();
  } else if (state === STATE.PLAYING) {
    flapBat();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); handleInput(); }
});
document.addEventListener('touchstart', (e) => {
  e.preventDefault(); handleInput();
}, { passive: false });

requestAnimationFrame((ts) => { lastTime = ts; requestAnimationFrame(loop); });
