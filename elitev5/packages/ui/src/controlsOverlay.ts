const CONTROLS: [string, string][] = [
  ['W / ↑', 'Pitch up'],
  ['S / ↓', 'Pitch down'],
  ['A / ←', 'Yaw left'],
  ['D / →', 'Yaw right'],
  ['Q / E', 'Roll left / right'],
  ['Space', 'Thrust'],
  ['Shift', 'Boost'],
  ['F', 'Mine (hold, near asteroid)'],
  ['R', 'Dock (near station)'],
  ['M', 'Toggle galaxy map'],
  ['J', 'Jump (select system in map first)'],
  ['Esc', 'Show / hide controls'],
];

export class ControlsOverlay {
  private el?: HTMLElement;

  mount(root: HTMLElement): void {
    this.el = document.createElement('div');
    this.el.className = 'vt-controls-overlay';
    this.el.style.display = 'none';

    const rows = CONTROLS.map(
      ([key, action]) => `<tr><td class="vt-ctrl-key">${key}</td><td>${action}</td></tr>`,
    ).join('');

    this.el.innerHTML = `
      <div class="vt-controls-inner">
        <div class="vt-controls-title">CONTROLS</div>
        <table class="vt-ctrl-table">${rows}</table>
        <div class="vt-controls-hint">Press Esc to close</div>
      </div>`;

    root.appendChild(this.el);
  }

  unmount(): void {
    this.el?.remove();
    this.el = undefined;
  }

  toggle(): void {
    if (!this.el) return;
    this.el.style.display = this.el.style.display === 'none' ? 'flex' : 'none';
  }

  hide(): void {
    if (this.el) this.el.style.display = 'none';
  }
}
