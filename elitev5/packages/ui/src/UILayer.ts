import type { IUILayer, IPlayerState, IGalaxy, IStarSystemDef, IStationDef, ICargoItem } from '@space/core';
import { GameState } from '@space/core';
import { HUD } from './hud';
import { GalaxyMap } from './galaxyMap';
import { DockingMenu } from './dockingMenu';
import { MenuScreen } from './menuScreen';
import { ControlsOverlay } from './controlsOverlay';
import { injectStyles } from './styles';

type SellCallback = (items: ICargoItem[]) => void;
type RefuelCallback = (amount: number) => void;
type UndockCallback = () => void;
type JumpCallback = (systemId: string) => void;

export class UILayer implements IUILayer {
  private root?: HTMLElement;
  private hud = new HUD();
  private galaxyMap = new GalaxyMap();
  private dockingMenu = new DockingMenu();
  private menuScreen = new MenuScreen();
  private controlsOverlay = new ControlsOverlay();
  private crosshair!: HTMLElement;
  private miningIndicator!: HTMLElement;
  private galaxy?: IGalaxy;

  mount(root: HTMLElement): void {
    injectStyles();
    this.root = root;
    this.hud.mount(root);
    this.galaxyMap.mount(root);
    this.dockingMenu.mount(root);
    this.menuScreen.mount(root);
    this.controlsOverlay.mount(root);

    this.crosshair = document.createElement('div');
    this.crosshair.className = 'vt-crosshair';
    root.appendChild(this.crosshair);

    this.miningIndicator = document.createElement('div');
    this.miningIndicator.className = 'vt-mining-indicator';
    root.appendChild(this.miningIndicator);
  }

  unmount(): void {
    this.hud.unmount();
    this.galaxyMap.unmount();
    this.dockingMenu.unmount();
    this.menuScreen.unmount();
    this.controlsOverlay.unmount();
    this.crosshair?.remove();
    this.miningIndicator?.remove();
  }

  showMenu(hasSave: boolean, onNewGame: () => void, onContinue: () => void): void {
    this.menuScreen.show(hasSave, onNewGame, onContinue);
  }

  hideMenu(): void {
    this.menuScreen.hide();
  }

  setCallbacks(
    onSell: SellCallback,
    onRefuel: RefuelCallback,
    onUndock: UndockCallback,
    onJump: JumpCallback,
  ): void {
    this.dockingMenu.setCallbacks(onSell, onRefuel, onUndock);
    // Store jump callback for galaxy map confirm
    this._onJump = onJump;
  }

  private _onJump?: JumpCallback;

  setGalaxy(galaxy: IGalaxy): void {
    this.galaxy = galaxy;
    this.galaxyMap.setGalaxy(galaxy);
  }

  update(state: IPlayerState, gameState: GameState, dt: number): void {
    const sys = this.galaxy?.systems.find((s) => s.id === state.currentSystemId);
    this.hud.update(state, dt, sys?.name ?? '—');

    if (this.galaxyMap.visible) {
      this.galaxyMap.setCurrentSystem(state.currentSystemId);
      this.galaxyMap.draw();
    }
  }

  toggleMap(): void {
    this.galaxyMap.toggle();
  }

  showDock(station: IStationDef, state: IPlayerState): void {
    this.dockingMenu.show(station, state);
  }

  hideDock(): void {
    this.dockingMenu.hide();
  }

  showMiningTarget(oreName: string, progress: number): void {
    const pct = Math.round(progress * 100);
    this.miningIndicator.innerHTML = `
      <div class="vt-mining-label">[ MINING: ${oreName} ]</div>
      <div class="vt-mining-bar-track"><div class="vt-mining-bar-fill" style="width:${pct}%"></div></div>
    `;
  }

  hideMiningTarget(): void {
    this.miningIndicator.innerHTML = '';
  }

  showAlert(msg: string): void {
    this.hud.showAlert(msg);
  }

  getSelectedJumpTarget(): string {
    return this.galaxyMap.getSelectedSystem();
  }

  hideMap(): void {
    this.galaxyMap.hide();
  }

  toggleControls(): void {
    this.controlsOverlay.toggle();
  }

  hideControls(): void {
    this.controlsOverlay.hide();
  }
}
