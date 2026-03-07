import type { IPlayerState } from '@space/core';
import { cargoTotal } from './util';

export class HUD {
  private el!: HTMLElement;
  private fuelBar!: HTMLElement;
  private creditsEl!: HTMLElement;
  private cargoEl!: HTMLElement;
  private systemEl!: HTMLElement;
  private alertEl!: HTMLElement;
  private alertTimer = 0;

  mount(root: HTMLElement): void {
    this.el = document.createElement('div');
    this.el.className = 'vt-hud';
    this.el.innerHTML = `
      <div class="vt-stat"><span>FUEL</span><div class="vt-bar"><div class="vt-bar-fill" id="fuel-fill"></div></div></div>
      <div class="vt-stat"><span>CREDITS</span><span id="credits">0</span></div>
      <div class="vt-stat"><span>CARGO</span><span id="cargo">0%</span></div>
      <div class="vt-stat"><span>SYSTEM</span><span id="system">—</span></div>
      <div id="hud-alert" class="vt-alert"></div>
    `;
    root.appendChild(this.el);
    this.fuelBar = this.el.querySelector('#fuel-fill')!;
    this.creditsEl = this.el.querySelector('#credits')!;
    this.cargoEl = this.el.querySelector('#cargo')!;
    this.systemEl = this.el.querySelector('#system')!;
    this.alertEl = this.el.querySelector('#hud-alert')!;
  }

  unmount(): void {
    this.el?.remove();
  }

  update(state: IPlayerState, dt: number, systemName: string): void {
    const fuelPct = (state.fuel / state.shipStats.fuelCapacity) * 100;
    this.fuelBar.style.width = `${fuelPct.toFixed(1)}%`;
    this.fuelBar.style.background = fuelPct < 20 ? '#ff4444' : '#44aaff';
    this.creditsEl.textContent = `${state.credits.toLocaleString()} cr`;
    const cargoPct = Math.round((cargoTotal(state) / state.shipStats.cargoCapacity) * 100);
    this.cargoEl.textContent = `${cargoPct}%`;
    this.systemEl.textContent = systemName;

    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) this.alertEl.textContent = '';
    }
  }

  showAlert(msg: string): void {
    this.alertEl.textContent = msg;
    this.alertTimer = 3;
  }
}
