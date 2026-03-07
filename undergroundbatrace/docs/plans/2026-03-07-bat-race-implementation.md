# Underground Bat Race — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a one-button 2D browser arcade game where a bat flaps through moving pipes while rising water (triggered by cleared pipes) threatens from below.

**Architecture:** Single `index.html` + `game.js` using Vanilla JS + HTML5 Canvas at 480x640px. A `requestAnimationFrame` game loop drives `update(dt)` + `render()`. A 4-state machine (MENU/PLAYING/DEAD/GAMEOVER) controls flow. Sprites start as colored rectangles and are swapped for pixel art PNGs at the end.

**Tech Stack:** HTML5, Vanilla JavaScript, HTML Canvas 2D API, localStorage (hi-score)

---

## Strategy Note on Testing

This is a browser canvas game — no test framework. Instead each task includes:
- **Logic verification:** small inline `console.assert` checks you can run in DevTools
- **Visual verification:** specific things to look for in the running game
- Open `index.html` directly in a browser (no server needed)

---

### Task 1: Project scaffold — HTML + canvas + blank game loop

**Files:**
- Create: `index.html`
- Create: `game.js`

**Step 1: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Underground Bat Race</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #000; display: flex; justify-content: center; align-items: center; height: 100vh; overflow: hidden; }
    canvas { display: block; image-rendering: pixelated; }
  </style>
</head>
<body>
  <canvas id="gameCanvas"></canvas>
  <script src="game.js"></script>
</body>
</html>
```

**Step 2: Create `game.js` with canvas setup and blank loop**

```javascript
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

let lastTime = 0;
const MAX_DT = 50; // cap delta to 50ms to prevent spiral-of-death

function loop(ts) {
  const dt = Math.min(ts - lastTime, MAX_DT);
  lastTime = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function update(dt) {}
function render() {
  ctx.fillStyle = '#1a0a2e';
  ctx.fillRect(0, 0, W, H);
}

requestAnimationFrame((ts) => { lastTime = ts; requestAnimationFrame(loop); });
```

**Step 3: Visual verification**
Open `index.html` in a browser. You should see a dark purple rectangle filling the viewport, centered, with black bars if the window is wider than tall.

**Step 4: Commit**
```bash
git add index.html game.js
git commit -m "feat: scaffold canvas game with responsive scaling"
```

---

### Task 2: State machine + input handler

**Files:**
- Modify: `game.js`

**Step 1: Add state machine constants and state variable**

Add after the `resize()` call block:

```javascript
const STATE = { MENU: 'MENU', PLAYING: 'PLAYING', DEAD: 'DEAD', GAMEOVER: 'GAMEOVER' };
let state = STATE.MENU;

function setState(s) { state = s; }
```

**Step 2: Add input handler**

```javascript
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
```

**Step 3: Add stub functions and state-aware render**

```javascript
function startGame() { setState(STATE.PLAYING); }
function flapBat() {}

function render() {
  ctx.fillStyle = '#1a0a2e';
  ctx.fillRect(0, 0, W, H);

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
```

**Step 4: Console verification**
Open DevTools console. Run:
```javascript
console.assert(state === 'MENU', 'initial state should be MENU');
```
Press Space → game transitions to PLAYING (blank dark screen, no text). Expected: PASS.

**Step 5: Commit**
```bash
git add game.js
git commit -m "feat: add state machine and input handler"
```

---

### Task 3: Bat — physics, flap, rotation

**Files:**
- Modify: `game.js`

**Step 1: Add bat constants and initial state**

```javascript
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
```

**Step 2: Wire `flapBat` and update physics**

Replace stub `flapBat`:
```javascript
function flapBat() {
  bat.vy = -FLAP_STRENGTH;
}
```

Add bat physics to `update(dt)`:
```javascript
function update(dt) {
  if (state !== STATE.PLAYING && state !== STATE.DEAD) return;

  // Bat physics (scale by dt/16 to normalize to ~60fps feel)
  const scale = dt / 16;
  bat.vy += GRAVITY * scale;
  if (bat.vy > TERMINAL_VEL) bat.vy = TERMINAL_VEL;
  bat.y += bat.vy * scale;
}
```

**Step 3: Render bat as colored rectangle with rotation**

Add to `render()` after the background fill, before state overlays:
```javascript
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
```

**Step 4: Visual verification**
Press Space to start. You should see a purple rectangle at mid-height. It falls under gravity. Press Space/tap — it jumps up. It rotates nose-up when rising, nose-down when falling.

**Step 5: Commit**
```bash
git add game.js
git commit -m "feat: bat physics — gravity, flap, rotation"
```

---

### Task 4: Pipe system — spawn, scroll, sine gap, speed/size variation

**Files:**
- Modify: `game.js`

**Step 1: Add pipe constants and state**

```javascript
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
```

**Step 2: Pipe spawn function**

```javascript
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
```

**Step 3: Update pipes in `update(dt)`**

Add inside `update()` after bat physics:
```javascript
// Spawn pipes
pipeTimer += dt;
const spawnInterval = getDifficultySpawnInterval();
if (pipeTimer >= spawnInterval) {
  pipeTimer -= spawnInterval;
  spawnPipe();
}

// Scroll pipes + sine oscillation of gap Y
const scale = dt / 16;
const time = performance.now() / 1000;
for (const p of pipes) {
  p.x -= p.speed * scale;
  // Sine oscillation: gap center moves ±60px around a stable band
  p.gapY = p.gapY + Math.sin(time * 1.2 + p.sineOffset) * 0.4 * scale;
  p.gapY = Math.max(p.gapH / 2 + 20, Math.min(H - p.gapH / 2 - 100, p.gapY));
}

// Remove off-screen pipes
pipes = pipes.filter(p => p.x + PIPE_W > 0);
```

**Step 4: Add difficulty helper stubs (fill in Task 7)**

```javascript
function getDifficultySpawnInterval() { return PIPE_SPAWN_INTERVAL_MS; }
```

**Step 5: Render pipes**

Add to `render()` before the bat:
```javascript
// Pipes
ctx.fillStyle = '#2d4a1e';
for (const p of pipes) {
  const topH = p.gapY - p.gapH / 2;
  const botY = p.gapY + p.gapH / 2;
  const botH = H - botY;
  ctx.fillRect(p.x, 0, PIPE_W, topH);           // top pipe
  ctx.fillRect(p.x, botY, PIPE_W, botH);         // bottom pipe
}
```

**Step 6: Visual verification**
Start game. You should see dark green rectangular pipes scrolling left at varying speeds. Their gaps move up and down. They are different heights. New pipes appear every ~2 seconds.

**Step 7: Commit**
```bash
git add game.js
git commit -m "feat: pipe system with sine oscillation and speed variation"
```

---

### Task 5: Collision detection + death transition

**Files:**
- Modify: `game.js`

**Step 1: Pipe collision check function**

```javascript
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
```

**Step 2: Add `killBat` and dead tumble timer**

```javascript
const DEAD_ANIM_MS = 800;

function killBat() {
  if (state !== STATE.PLAYING) return;
  setState(STATE.DEAD);
  bat.dead = true;
  bat.deadTimer = DEAD_ANIM_MS;
}
```

**Step 3: Update DEAD state in `update()`**

Add at start of `update()`, before existing bat physics block:
```javascript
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
```

**Step 4: Call `checkCollisions` in `update()`**

Add at end of the `update()` function:
```javascript
checkCollisions();
```

**Step 5: Inline logic test in DevTools**

```javascript
// Paste in DevTools console to test rectsOverlap:
function rectsOverlap(ax,ay,aw,ah,bx,by,bw,bh){return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;}
console.assert(rectsOverlap(0,0,10,10,5,5,10,10) === true, 'overlapping rects');
console.assert(rectsOverlap(0,0,10,10,20,20,10,10) === false, 'non-overlapping rects');
console.assert(rectsOverlap(0,0,10,10,10,0,10,10) === false, 'edge-touching not overlap');
```
Expected: all PASS (no assertion errors).

**Step 6: Visual verification**
Fly bat into a pipe — bat should tumble and fall, then GAME OVER screen appears. Fly into ceiling — same. Fly above a pipe gap → also dies.

**Step 7: Commit**
```bash
git add game.js
git commit -m "feat: collision detection, death tumble, game over transition"
```

---

### Task 6: Water — rise per pipe, lerp, wave surface render

**Files:**
- Modify: `game.js`

**Step 1: Add water constants and state**

```javascript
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
```

**Step 2: Trigger water rise when a pipe is cleared**

In `update()`, after scrolling pipes, add pipe-cleared check:
```javascript
// Check pipe cleared
for (const p of pipes) {
  if (!p.cleared && p.x + PIPE_W < bat.x) {
    p.cleared = true;
    score++;
    water.targetY -= water.riseAmount;
    checkDifficultyMilestone();
  }
}
```

**Step 3: Add water update in `update()`**

```javascript
// Water rise (lerp toward target)
water.surfaceY += (water.targetY - water.surfaceY) * WATER_LERP_SPEED;
water.waveTime += dt * 0.003;
```

**Step 4: Render water**

Add to `render()` after pipes, before bat:
```javascript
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
```

**Step 5: Stub `checkDifficultyMilestone`**

```javascript
function checkDifficultyMilestone() {}
```

**Step 6: Visual verification**
Start game and clear a pipe (fly through the gap). Water should visibly lurch upward from the bottom with a subtle wave. Clear more pipes — water rises faster the more you score.

**Step 7: Commit**
```bash
git add game.js
git commit -m "feat: water rise system with lerp and wave surface"
```

---

### Task 7: Scoring, hi-score, and difficulty milestones

**Files:**
- Modify: `game.js`

**Step 1: Add difficulty state and hi-score**

```javascript
let hiScore = parseInt(localStorage.getItem('batrace_hiscore') || '0', 10);
let difficulty = 0; // increments every 10 pipes

function resetDifficulty() { difficulty = 0; }
```

**Step 2: Implement `checkDifficultyMilestone`**

Replace the stub:
```javascript
function checkDifficultyMilestone() {
  const newDifficulty = Math.floor(score / 10);
  if (newDifficulty > difficulty) {
    difficulty = newDifficulty;
    // Water rises more per pipe
    water.riseAmount = WATER_RISE_PER_PIPE + difficulty * 5;
  }
}
```

**Step 3: Implement `getDifficultySpawnInterval`**

Replace the stub:
```javascript
function getDifficultySpawnInterval() {
  return Math.max(800, PIPE_SPAWN_INTERVAL_MS - difficulty * 150);
}
```

**Step 4: Make spawned pipes use difficulty-scaled ranges**

Update `spawnPipe()` to factor in difficulty:
```javascript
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
```

**Step 5: Save hi-score on game over**

Add a `saveHiScore()` call — wire it into the `STATE.GAMEOVER` transition in the dead tumble block:
```javascript
function saveHiScore() {
  if (score > hiScore) {
    hiScore = score;
    localStorage.setItem('batrace_hiscore', hiScore);
  }
}
```

In `update()`, where `setState(STATE.GAMEOVER)` is called:
```javascript
saveHiScore();
setState(STATE.GAMEOVER);
```

**Step 6: Render HUD**

Add to `render()`, after water:
```javascript
// HUD
ctx.font = 'bold 24px monospace';
ctx.textAlign = 'center';
ctx.fillStyle = '#fff';
ctx.fillText(score, W / 2, 40);
ctx.font = '14px monospace';
ctx.textAlign = 'right';
ctx.fillStyle = '#aaa';
ctx.fillText(`BEST: ${hiScore}`, W - 12, 24);
```

**Step 7: Update GAMEOVER overlay to show score**

In `render()`, update the GAMEOVER block:
```javascript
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
```

**Step 8: Wire `startGame` to reset everything**

Update `startGame()`:
```javascript
function startGame() {
  resetBat();
  resetPipes();
  resetWater();
  resetDifficulty();
  setState(STATE.PLAYING);
}
```

**Step 9: Console verification**
In DevTools:
```javascript
// Simulate difficulty milestone
score = 10; checkDifficultyMilestone();
console.assert(difficulty === 1, 'difficulty should be 1 at score 10');
console.assert(getDifficultySpawnInterval() === 1850, 'spawn interval at diff 1 = 2000-150');
```
Expected: no assertion errors.

**Step 10: Commit**
```bash
git add game.js
git commit -m "feat: scoring, hi-score persistence, and difficulty scaling"
```

---

### Task 8: Two-layer parallax cave background

**Files:**
- Modify: `game.js`

**Step 1: Add background scroll state**

```javascript
let bgFarX = 0;
let bgNearX = 0;

function resetBackground() { bgFarX = 0; bgNearX = 0; }
```

**Step 2: Scroll background in `update()`**

Add inside update when `state === STATE.PLAYING`:
```javascript
// Background parallax
const scale = dt / 16;
bgFarX -= 0.5 * scale;
bgNearX -= 1.5 * scale;
```

**Step 3: Render background as tileable color blocks with detail**

Replace the plain `fillRect` background in `render()`:
```javascript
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
```

**Step 4: Visual verification**
Start game — background should have subtle depth: the dark bands scroll slowly, the near rock overhangs scroll faster, creating a parallax cave feel.

**Step 5: Commit**
```bash
git add game.js
git commit -m "feat: two-layer parallax cave background"
```

---

### Task 9: Bat wing animation

**Files:**
- Modify: `game.js`

**Step 1: Add animation state to bat**

In `resetBat()`, add animation fields:
```javascript
bat = { x: BAT_X, y: H / 2, vy: 0, dead: false, deadTimer: 0,
        wingFrame: 0, wingTimer: 0 };
```

**Step 2: Advance wing animation in `update()`**

Add inside update when PLAYING:
```javascript
// Wing animation — flip frames every 80ms, speed up when flapping hard
bat.wingTimer += dt;
const flapMs = bat.vy < 0 ? 60 : 120;
if (bat.wingTimer >= flapMs) {
  bat.wingTimer = 0;
  bat.wingFrame = 1 - bat.wingFrame; // toggle 0/1
}
```

**Step 3: Draw bat body + wings based on frame**

Replace the existing bat render block:
```javascript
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
```

**Step 4: Visual verification**
Wings should flap up and down as the bat flies. Wings move faster when the bat is flapping upward.

**Step 5: Commit**
```bash
git add game.js
git commit -m "feat: bat wing animation with variable flap speed"
```

---

### Task 10: Pixel art sprites (PNG swap-in)

> **Note:** This task assumes pixel art PNGs exist in `sprites/`. If you don't have a pixel artist tool available, skip this task — the game is fully playable with the colored rectangle placeholders.

**Files:**
- Create: `sprites/` directory (manually add PNG files)
- Modify: `game.js`

**Step 1: Add sprite loading**

Add after canvas setup, before game loop:
```javascript
const sprites = {};
const SPRITE_FILES = ['bat', 'pipe-top', 'pipe-bottom', 'bg-far', 'bg-near', 'water'];
let spritesLoaded = 0;

SPRITE_FILES.forEach(name => {
  const img = new Image();
  img.onload = () => { spritesLoaded++; };
  img.src = `sprites/${name}.png`;
  sprites[name] = img;
});

function allSpritesLoaded() { return spritesLoaded === SPRITE_FILES.length; }
```

**Step 2: Conditional sprite rendering**

For each colored-rect render block, wrap with:
```javascript
if (sprites['bat'].complete && sprites['bat'].naturalWidth > 0) {
  // draw sprite
  ctx.drawImage(sprites['bat'], bat.x, bat.y, BAT_W, BAT_H);
} else {
  // existing colored rect fallback
}
```
Apply this pattern to: bat, pipe-top, pipe-bottom, bg-far, bg-near, water surface.

**Sprite specs for pixel artist:**
- `bat.png`: 80×48px spritesheet, 2 frames side-by-side (frame 0: wings up, frame 1: wings down). Purple/dark violet bat, red eyes, facing right.
- `pipe-top.png`: 60×320px stalactite, dark green/grey rock, hangs from top.
- `pipe-bottom.png`: 60×320px stalagmite, same palette, points up.
- `bg-far.png`: 480×640px tileable cave wall, dark purple/blue, subtle rock texture.
- `bg-near.png`: 480×640px near cave details, dark green rock, faster scroll layer.
- `water.png`: 480×32px wave strip, dark blue, animated white foam edge.

**Step 3: Commit when sprites are added**
```bash
git add sprites/ game.js
git commit -m "feat: swap in pixel art sprites with colored-rect fallback"
```

---

### Task 11: Final polish — menu screen, game feel, mobile tap area

**Files:**
- Modify: `game.js`
- Modify: `index.html`

**Step 1: Improve MENU screen**

Update the MENU render block:
```javascript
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
}
```

**Step 2: Add screen flash on death**

Add flash state:
```javascript
let deathFlash = 0; // 0..1 alpha of red flash

function killBat() {
  if (state !== STATE.PLAYING) return;
  setState(STATE.DEAD);
  bat.dead = true;
  bat.deadTimer = DEAD_ANIM_MS;
  deathFlash = 1.0;
}
```

In `update()`:
```javascript
if (deathFlash > 0) deathFlash -= dt * 0.003;
```

In `render()`, after all game objects:
```javascript
if (deathFlash > 0) {
  ctx.fillStyle = `rgba(220,38,38,${Math.min(deathFlash, 0.4)})`;
  ctx.fillRect(0, 0, W, H);
}
```

**Step 3: Add danger indicator when water is close**

In `render()`, after water:
```javascript
// Danger pulse when water is within 100px of bat
const waterDist = (bat.y + BAT_H) - water.surfaceY;
if (waterDist > -100 && (state === STATE.PLAYING)) {
  const pulse = 0.3 + 0.2 * Math.sin(performance.now() * 0.008);
  ctx.fillStyle = `rgba(59,130,246,${pulse})`;
  ctx.fillRect(0, H - 8, W, 8); // blue pulsing bar at bottom
}
```

**Step 4: Touch — expand the full canvas as tap target**

Already handled by `touchstart` on `document`. Verify on mobile that tapping anywhere triggers flap.

**Step 5: Visual verification checklist**
- [ ] Menu shows title, instructions, prompt
- [ ] Death causes red flash
- [ ] Blue pulsing bar appears when water is close
- [ ] Game over shows score + best score
- [ ] Restarting works cleanly (water resets below screen, no leftover pipes)

**Step 6: Commit**
```bash
git add index.html game.js
git commit -m "feat: menu screen, death flash, water danger indicator"
```

---

## Summary

| Task | What it builds |
|------|---------------|
| 1 | Canvas scaffold, game loop |
| 2 | State machine, input |
| 3 | Bat physics + rotation |
| 4 | Pipe spawn, scroll, sine, variation |
| 5 | Collision detection, death |
| 6 | Water rise, wave |
| 7 | Scoring, hi-score, difficulty |
| 8 | Parallax background |
| 9 | Bat wing animation |
| 10 | Sprite swap-in (optional) |
| 11 | Polish — menu, death flash, danger bar |

After Task 7 the game is fully playable end-to-end. Tasks 8–11 layer on visual polish.
