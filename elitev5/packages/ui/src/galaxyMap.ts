import type { IGalaxy, IStarSystemDef } from '@space/core';

const HIT_RADIUS = 14;

export class GalaxyMap {
  private el!: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private nameEl!: HTMLElement;
  private galaxy?: IGalaxy;
  private currentSystemId = '';
  private selectedSystemId = '';
  private hoveredSystemId = '';
  visible = false;

  mount(root: HTMLElement): void {
    this.el = document.createElement('div');
    this.el.className = 'vt-galaxy-map';
    this.el.innerHTML = `
      <canvas id="galaxy-canvas" width="560" height="500"></canvas>
      <div id="vt-map-name" class="vt-map-name">&nbsp;</div>
      <div class="vt-map-hint">Click system to select · J to jump · M to close</div>
    `;
    root.appendChild(this.el);
    this.canvas = this.el.querySelector('#galaxy-canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.nameEl = this.el.querySelector('#vt-map-name')!;
    this.canvas.addEventListener('click', this.onClick);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
    this.el.style.display = 'none';
  }

  unmount(): void {
    this.canvas?.removeEventListener('click', this.onClick);
    this.canvas?.removeEventListener('mousemove', this.onMouseMove);
    this.canvas?.removeEventListener('mouseleave', this.onMouseLeave);
    this.el?.remove();
  }

  setGalaxy(galaxy: IGalaxy): void {
    this.galaxy = galaxy;
  }

  setCurrentSystem(systemId: string): void {
    this.currentSystemId = systemId;
  }

  getSelectedSystem(): string {
    return this.selectedSystemId;
  }

  toggle(): void {
    this.visible = !this.visible;
    this.el.style.display = this.visible ? 'flex' : 'none';
    if (this.visible) this.draw();
  }

  hide(): void {
    this.visible = false;
    this.el.style.display = 'none';
  }

  private canvasCoords(e: MouseEvent): { mx: number; my: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      mx: (e.clientX - rect.left) * scaleX,
      my: (e.clientY - rect.top) * scaleY,
    };
  }

  private onClick = (e: MouseEvent): void => {
    if (!this.galaxy) return;
    const { mx, my } = this.canvasCoords(e);
    const sys = this.hitTest(mx, my);
    if (sys) {
      this.selectedSystemId = sys.id === this.selectedSystemId ? '' : sys.id;
      this.draw();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.galaxy) return;
    const { mx, my } = this.canvasCoords(e);
    const sys = this.hitTest(mx, my);
    const hovered = sys?.id ?? '';
    if (hovered !== this.hoveredSystemId) {
      this.hoveredSystemId = hovered;
      this.canvas.style.cursor = hovered ? 'pointer' : 'crosshair';
      if (hovered) {
        const name = this.galaxy.systems.find((s) => s.id === hovered)?.name ?? '';
        this.nameEl.textContent = name;
      } else {
        this.nameEl.textContent = '\u00a0';
      }
      this.draw();
    }
  };

  private onMouseLeave = (): void => {
    this.hoveredSystemId = '';
    this.canvas.style.cursor = 'crosshair';
    this.nameEl.textContent = '\u00a0';
    this.draw();
  };

  private hitTest(mx: number, my: number): IStarSystemDef | null {
    if (!this.galaxy) return null;
    const { cx, cy, scale } = this.getMapParams();
    let best: IStarSystemDef | null = null;
    let bestDist = HIT_RADIUS * HIT_RADIUS;
    for (const sys of this.galaxy.systems) {
      const sx = cx + sys.position.x * scale;
      const sy = cy + sys.position.z * scale;
      const d2 = (mx - sx) ** 2 + (my - sy) ** 2;
      if (d2 < bestDist) {
        bestDist = d2;
        best = sys;
      }
    }
    return best;
  }

  private getMapParams() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    return { cx: w / 2, cy: h / 2, scale: w / 8000 };
  }

  draw(): void {
    if (!this.galaxy) return;
    const { cx, cy, scale } = this.getMapParams();
    const c = this.ctx;
    c.fillStyle = '#050510';
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw jump line from current → selected
    const current = this.galaxy.systems.find((s) => s.id === this.currentSystemId);
    const selected = this.galaxy.systems.find((s) => s.id === this.selectedSystemId);
    if (current && selected && current.id !== selected.id) {
      const ax = cx + current.position.x * scale;
      const ay = cy + current.position.z * scale;
      const bx = cx + selected.position.x * scale;
      const by = cy + selected.position.z * scale;
      c.beginPath();
      c.setLineDash([6, 4]);
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.strokeStyle = '#44aaff88';
      c.lineWidth = 1.5;
      c.stroke();
      c.setLineDash([]);
    }

    for (const sys of this.galaxy.systems) {
      const sx = cx + sys.position.x * scale;
      const sy = cy + sys.position.z * scale;
      const isCurrent = sys.id === this.currentSystemId;
      const isSelected = sys.id === this.selectedSystemId;
      const isHovered = sys.id === this.hoveredSystemId;

      if (!sys.discovered) {
        // Undiscovered — dim dot, still hoverable/selectable
        const r = isHovered ? 5 : 3;
        c.beginPath();
        c.arc(sx, sy, r, 0, Math.PI * 2);
        c.fillStyle = isHovered ? '#445566' : '#222233';
        c.fill();
        if (isSelected) {
          c.beginPath();
          c.arc(sx, sy, 11, 0, Math.PI * 2);
          c.strokeStyle = '#44aaff66';
          c.lineWidth = 1;
          c.stroke();
        }
        continue;
      }

      // Discovered system
      const r = isCurrent ? 7 : isHovered ? 7 : 5;
      c.beginPath();
      c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fillStyle = isCurrent ? '#ffdd88' : isSelected ? '#44aaff' : isHovered ? '#ccd8ff' : '#aaaacc';
      c.fill();

      // Selection / current ring
      if (isSelected || isCurrent || isHovered) {
        c.beginPath();
        c.arc(sx, sy, 13, 0, Math.PI * 2);
        c.strokeStyle = isSelected ? '#44aaff' : isCurrent ? '#ffdd88' : '#6688aa';
        c.lineWidth = isSelected ? 2 : 1;
        c.stroke();
      }

      c.fillStyle = isSelected ? '#88ccff' : isCurrent ? '#ffdd88' : '#aaaacc';
      c.font = `${isSelected || isCurrent ? 'bold ' : ''}11px monospace`;
      c.fillText(sys.name, sx + 10, sy + 4);
    }
  }
}
