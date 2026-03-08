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
  bat = { x: BAT_X, y: H / 2, vy: 0, dead: false, deadTimer: 0,
          wingFrame: 0, wingTimer: 0 };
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

let hiScore = parseInt(localStorage.getItem('batrace_hiscore') || '0', 10);
let difficulty = 0; // increments every 10 pipes

let bgFarX = 0;
let bgNearX = 0;
let deathFlash = 0; // 0..1 alpha of red flash

function resetBackground() { bgFarX = 0; bgNearX = 0; }

function resetDifficulty() { difficulty = 0; }

function resetPipes() {
  pipes = [];
  pipeTimer = 0;
  score = 0;
}

function spawnPipe() {
  const gapHMax = Math.max(GAP_HEIGHT_MIN + 20, GAP_HEIGHT_MAX - difficulty * 8);
  const gapH = GAP_HEIGHT_MIN + Math.random() * (gapHMax - GAP_HEIGHT_MIN);
  const gapY = gapH / 2 + 40 + Math.random() * (H - gapH - 80 - 80);
  const speedMin = PIPE_SPEED_MIN + difficulty * 0.3;
  const speedMax = Math.min(7, PIPE_SPEED_MAX + difficulty * 0.3);
  const speed = speedMin + Math.random() * (speedMax - speedMin);
  pipes.push({
    x: W + PIPE_W,
    gapY,
    gapH,
    speed,
    sineOffset: Math.random() * Math.PI * 2,
    cleared: false,
  });
}

function getDifficultySpawnInterval() {
  return Math.max(800, PIPE_SPAWN_INTERVAL_MS - difficulty * 150);
}

function checkDifficultyMilestone() {
  const newDifficulty = Math.floor(score / 10);
  if (newDifficulty > difficulty) {
    difficulty = newDifficulty;
    // Water rises more per pipe
    water.riseAmount = WATER_RISE_PER_PIPE + difficulty * 5;
  }
}

const WATER_RISE_PER_PIPE = 15;      // px per pipe cleared
const WATER_LERP_SPEED = 0.04;       // how fast water lerps to target
const WATER_WAVE_AMP = 4;            // wave height in px
const WATER_WAVE_FREQ = 0.04;        // wave frequency (radians per px)

let water = {};

function saveHiScore() {
  if (score > hiScore) {
    hiScore = score;
    localStorage.setItem('batrace_hiscore', hiScore);
  }
}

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
  deathFlash = 1.0;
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
  if (deathFlash > 0) deathFlash -= dt * 0.003;

  // Dead tumble
  if (state === STATE.DEAD) {
    bat.deadTimer -= dt;
    bat.vy += GRAVITY * (dt / 16);
    bat.y += bat.vy * (dt / 16);
    if (bat.deadTimer <= 0) {
      saveHiScore();
      setState(STATE.GAMEOVER);
    }
    return;
  }

  if (state !== STATE.PLAYING && state !== STATE.DEAD) return;

  // Bat physics (scale by dt/16 to normalize to ~60fps feel)
  const scale = dt / 16;

  // Background parallax
  bgFarX -= 0.5 * scale;
  bgNearX -= 1.5 * scale;

  bat.vy += GRAVITY * scale;
  if (bat.vy > TERMINAL_VEL) bat.vy = TERMINAL_VEL;
  bat.y += bat.vy * scale;

  // Wing animation — flip frames every 80ms, speed up when flapping hard
  bat.wingTimer += dt;
  const flapMs = bat.vy < 0 ? 60 : 120;
  if (bat.wingTimer >= flapMs) {
    bat.wingTimer = 0;
    bat.wingFrame = 1 - bat.wingFrame; // toggle 0/1
  }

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
  // Far background — dark cave wall with a repeating stripe pattern
  ctx.fillStyle = '#0d0820';
  ctx.fillRect(0, 0, W, H);

  // Far layer — subtle repeating vertical dark bands
  ctx.fillStyle = '#120d28';
  const stripeW = 80;
  const farOff = ((bgFarX % stripeW) + stripeW) % stripeW;
  for (let x = -stripeW + farOff; x < W + stripeW; x += stripeW) {
    ctx.fillRect(x, 0, stripeW * 0.4, H);
  }

  // Near layer — dark green rock overhangs along top and bottom
  ctx.fillStyle = '#1a2e10';
  const nearOff = ((bgNearX % 120) + 120) % 120;
  for (let x = -120 + nearOff; x < W + 120; x += 120) {
    // Top overhang
    ctx.fillRect(x, 0, 50, 20 + Math.sin(x * 0.05) * 8);
    // Bottom overhang
    ctx.fillRect(x + 60, H - 20 - Math.sin(x * 0.05 + 1) * 8, 50, 20 + Math.sin(x * 0.05) * 8);
  }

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

  // Danger pulse when water is within 100px of bat
  if (state === STATE.PLAYING && (bat.y + BAT_H) - water.surfaceY > -100) {
    const pulse = 0.3 + 0.2 * Math.sin(performance.now() * 0.008);
    ctx.fillStyle = `rgba(59,130,246,${pulse})`;
    ctx.fillRect(0, H - 8, W, 8); // blue pulsing bar at bottom
  }

  // HUD
  if (state === STATE.PLAYING || state === STATE.DEAD) {
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(score, W / 2, 40);
    ctx.font = '14px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#aaa';
    ctx.fillText(`BEST: ${hiScore}`, W - 12, 24);
  }

  // Bat
  if (state === STATE.PLAYING || state === STATE.DEAD) {
    ctx.save();
    ctx.translate(bat.x + BAT_W / 2, bat.y + BAT_H / 2);
    const angle = Math.max(-0.5, Math.min(Math.PI / 2, (bat.vy / TERMINAL_VEL) * (Math.PI / 2)));
    ctx.rotate(angle);

    // Wings (frame 0 = up, frame 1 = down)
    ctx.fillStyle = '#6d28d9';
    if (bat.wingFrame === 0) {
      // Wings up
      ctx.fillRect(-BAT_W / 2, -BAT_H / 2 - 10, BAT_W * 0.45, 10);  // left wing
      ctx.fillRect(BAT_W * 0.05, -BAT_H / 2 - 10, BAT_W * 0.45, 10); // right wing
    } else {
      // Wings down
      ctx.fillRect(-BAT_W / 2, BAT_H / 2, BAT_W * 0.45, 10);   // left wing
      ctx.fillRect(BAT_W * 0.05, BAT_H / 2, BAT_W * 0.45, 10);  // right wing
    }

    // Body
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(-BAT_W / 2, -BAT_H / 2, BAT_W, BAT_H);

    // Eyes
    ctx.fillStyle = '#f87171';
    ctx.fillRect(BAT_W / 2 - 10, -BAT_H / 2 + 4, 6, 6);

    ctx.restore();
  }

  // Death flash
  if (deathFlash > 0) {
    ctx.fillStyle = `rgba(220,38,38,${Math.min(deathFlash, 0.4)})`;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';

  if (state === STATE.MENU) {
    // Semi-transparent overlay
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('UNDERGROUND', W / 2, H / 2 - 60);
    ctx.fillText('BAT RACE', W / 2, H / 2 - 28);

    ctx.fillStyle = '#fff';
    ctx.font = '16px monospace';
    ctx.fillText('Flap to dodge pipes', W / 2, H / 2 + 20);
    ctx.fillText('Each pipe raises the water!', W / 2, H / 2 + 44);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('PRESS SPACE / TAP TO START', W / 2, H / 2 + 90);
  } else if (state === STATE.GAMEOVER) {
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('GAME OVER', W / 2, H / 2 - 50);
    ctx.font = '20px monospace';
    ctx.fillText(`Score: ${score}`, W / 2, H / 2);
    ctx.fillText(`Best: ${hiScore}`, W / 2, H / 2 + 30);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#aaa';
    ctx.fillText('Press SPACE or tap to restart', W / 2, H / 2 + 70);
  }
}

function startGame() {
  resetBat();
  resetPipes();
  resetWater();
  resetDifficulty();
  resetBackground();
  setState(STATE.PLAYING);
}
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
