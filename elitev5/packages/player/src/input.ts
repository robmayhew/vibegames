export interface InputState {
  pitchUp: boolean;
  pitchDown: boolean;
  yawLeft: boolean;
  yawRight: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  thrust: boolean;
  boost: boolean;
  mine: boolean;
  dock: boolean;
  map: boolean;
  jump: boolean;
}

export class InputHandler {
  private keys = new Set<string>();
  private _justPressed = new Set<string>();

  readonly state: InputState = {
    pitchUp: false, pitchDown: false,
    yawLeft: false, yawRight: false,
    rollLeft: false, rollRight: false,
    thrust: false, boost: false,
    mine: false, dock: false,
    map: false, jump: false,
  };

  init(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  update(): void {
    this.state.pitchUp = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    this.state.pitchDown = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    this.state.yawLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    this.state.yawRight = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    this.state.rollLeft = this.keys.has('KeyQ');
    this.state.rollRight = this.keys.has('KeyE');
    this.state.thrust = this.keys.has('Space');
    this.state.boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.state.mine = this.keys.has('KeyF');
    this.state.dock = this.keys.has('KeyR') && this._justPressed.has('KeyR');
    this.state.map = this.keys.has('KeyM') && this._justPressed.has('KeyM');
    this.state.jump = this.keys.has('KeyJ') && this._justPressed.has('KeyJ');
    this._justPressed.clear();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.keys.has(e.code)) this._justPressed.add(e.code);
    this.keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };
}
