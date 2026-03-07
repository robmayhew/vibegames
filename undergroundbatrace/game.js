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
