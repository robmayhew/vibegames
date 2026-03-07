import type { ISystem, IMarket, ICargoItem, IGalaxy } from '@space/core';
import { applySellPressure, applyBuyPressure, driftPricesOverTime } from './pricing';
import { simulateNpcTrades } from './npc';

export class EconomySystem implements ISystem {
  readonly name = 'economy';
  private markets = new Map<string, IMarket>();

  init(): void {}

  loadGalaxy(galaxy: IGalaxy): void {
    this.markets.clear();
    for (const system of galaxy.systems) {
      for (const station of system.stations) {
        this.markets.set(station.id, station.market);
      }
    }
  }

  getMarket(stationId: string): IMarket | undefined {
    return this.markets.get(stationId);
  }

  /** Player sells cargo to a station. Returns credits earned. */
  sell(stationId: string, items: ICargoItem[]): number {
    const market = this.markets.get(stationId);
    if (!market) return 0;
    return applySellPressure(market, items);
  }

  /** Player buys cargo from a station. Returns credits spent. */
  buy(stationId: string, items: ICargoItem[]): number {
    const market = this.markets.get(stationId);
    if (!market) return 0;
    return applyBuyPressure(market, items);
  }

  update(dt: number): void {
    for (const market of this.markets.values()) {
      driftPricesOverTime(market, dt);
      simulateNpcTrades(market, dt);
    }
  }

  dispose(): void {
    this.markets.clear();
  }
}
