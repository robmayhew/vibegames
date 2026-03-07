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
  if (state !== STATE.PLAYING && state !== STATE.DEAD) return;

  // Bat physics (scale by dt/16 to normalize to ~60fps feel)
  const scale = dt / 16;
  bat.vy += GRAVITY * scale;
  if (bat.vy > TERMINAL_VEL) bat.vy = TERMINAL_VEL;
  bat.y += bat.vy * scale;
}
function render() {
  ctx.fillStyle = '#1a0a2e';
  ctx.fillRect(0, 0, W, H);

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
