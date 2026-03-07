type NewGameCallback = () => void;
type ContinueCallback = () => void;

export class MenuScreen {
  private el!: HTMLElement;
  visible = false;

  mount(root: HTMLElement): void {
    this.el = document.createElement('div');
    this.el.className = 'vt-menu-screen';
    root.appendChild(this.el);
    this.el.style.display = 'none';
  }

  unmount(): void {
    this.el?.remove();
  }

  show(hasSave: boolean, onNewGame: NewGameCallback, onContinue: ContinueCallback): void {
    this.visible = true;
    this.el.style.display = 'flex';
    this.el.innerHTML = `
      <div class="vt-menu-inner">
        <div class="vt-menu-title">VOID TRADER</div>
        <div class="vt-menu-subtitle">A space mining &amp; trading adventure</div>
        ${hasSave ? '<button id="vt-btn-continue" class="vt-menu-btn vt-menu-btn-primary">Continue</button>' : ''}
        <button id="vt-btn-new-game" class="vt-menu-btn">New Game</button>
      </div>
    `;

    this.el.querySelector('#vt-btn-new-game')?.addEventListener('click', () => {
      onNewGame();
    });
    if (hasSave) {
      this.el.querySelector('#vt-btn-continue')?.addEventListener('click', () => {
        onContinue();
      });
    }
  }

  hide(): void {
    this.visible = false;
    this.el.style.display = 'none';
  }
}
