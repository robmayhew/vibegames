import type { IStationDef, IPlayerState, ICargoItem } from '@space/core';
import { OreType } from '@space/core';
import { cargoTotal } from './util';

type TradeCallback = (items: ICargoItem[]) => void;
type RefuelCallback = (amount: number) => void;
type UndockCallback = () => void;

export class DockingMenu {
  private el!: HTMLElement;
  private station?: IStationDef;
  private player?: IPlayerState;
  private onSell?: TradeCallback;
  private onRefuel?: RefuelCallback;
  private onUndock?: UndockCallback;
  visible = false;

  mount(root: HTMLElement): void {
    this.el = document.createElement('div');
    this.el.className = 'vt-dock-menu';
    root.appendChild(this.el);
    this.el.style.display = 'none';
  }

  unmount(): void {
    this.el?.remove();
  }

  setCallbacks(sell: TradeCallback, refuel: RefuelCallback, undock: UndockCallback): void {
    this.onSell = sell;
    this.onRefuel = refuel;
    this.onUndock = undock;
  }

  show(station: IStationDef, player: IPlayerState): void {
    this.station = station;
    this.player = player;
    this.visible = true;
    this.el.style.display = 'flex';
    this.render();
  }

  hide(): void {
    this.visible = false;
    this.el.style.display = 'none';
  }

  private render(): void {
    if (!this.station || !this.player) return;
    const market = this.station.market;
    const cargo = this.player.cargo;
    const cargoValue = cargo.reduce((sum, item) => {
      const price = market.prices.find((p) => p.ore === item.ore);
      return sum + (price?.sellPrice ?? 0) * Math.floor(item.quantity);
    }, 0);

    this.el.innerHTML = `
      <div class="vt-dock-inner">
        <h2>${this.station.name}</h2>
        <div class="vt-dock-section">
          <h3>Market Prices</h3>
          <table class="vt-market">
            <tr><th>Ore</th><th>Buy</th><th>Sell</th></tr>
            ${market.prices.map((p) => `
              <tr><td>${p.ore}</td><td>${p.buyPrice} cr</td><td>${p.sellPrice} cr</td></tr>
            `).join('')}
          </table>
        </div>
        <div class="vt-dock-section">
          <h3>Your Cargo (${Math.floor(cargoTotal(this.player))} / ${this.player.shipStats.cargoCapacity})</h3>
          ${cargo.length === 0
            ? '<p>Empty</p>'
            : cargo.map((c) => `<div>${c.ore}: ${Math.floor(c.quantity)} units</div>`).join('')}
          ${cargo.length > 0
            ? `<button id="btn-sell-all">Sell All (${cargoValue} cr)</button>`
            : ''}
        </div>
        <div class="vt-dock-section">
          <h3>Fuel (${Math.floor(this.player.fuel)} / ${this.player.shipStats.fuelCapacity})</h3>
          <button id="btn-refuel">Refuel (5 cr/unit)</button>
        </div>
        <button id="btn-undock" class="vt-btn-primary">Undock</button>
      </div>
    `;

    this.el.querySelector('#btn-sell-all')?.addEventListener('click', () => {
      this.onSell?.(this.player!.cargo.slice());
    });
    this.el.querySelector('#btn-refuel')?.addEventListener('click', () => {
      const need = this.player!.shipStats.fuelCapacity - this.player!.fuel;
      this.onRefuel?.(need);
    });
    this.el.querySelector('#btn-undock')?.addEventListener('click', () => {
      this.onUndock?.();
    });
  }
}
