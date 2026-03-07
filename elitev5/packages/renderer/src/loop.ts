export class FixedTimestepLoop {
  private readonly fixedDt = 1 / 60;
  private accumulator = 0;
  private lastTime = 0;
  private rafId = 0;
  private running = false;

  constructor(
    private readonly onFixed: (dt: number) => void,
    private readonly onRender: () => void,
  ) {}

  start(): void {
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (timestamp: number): void => {
    if (!this.running) return;
    const elapsed = Math.min((timestamp - this.lastTime) / 1000, 0.1);
    this.lastTime = timestamp;
    this.accumulator += elapsed;
    while (this.accumulator >= this.fixedDt) {
      this.onFixed(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }
    this.onRender();
    this.rafId = requestAnimationFrame(this.tick);
  };
}
