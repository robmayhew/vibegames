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
function flapBat() {}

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
