import type { IMarket, ICommodityPrice, ICargoItem } from '@space/core';
import { OreType } from '@space/core';

export const BASE_PRICES: Record<OreType, number> = {
  [OreType.IRON]: 10,
  [OreType.NICKEL]: 25,
  [OreType.SILICATE]: 15,
  [OreType.GOLD]: 120,
  [OreType.PLATINUM]: 300,
};

export function applySellPressure(market: IMarket, items: ICargoItem[]): number {
  let total = 0;
  for (const item of items) {
    const price = market.prices.find((p) => p.ore === item.ore);
    if (!price || item.quantity <= 0) continue;
    total += price.sellPrice * item.quantity;
    // Selling drives price down (more supply)
    const drop = Math.max(1, Math.floor(price.sellPrice * 0.05 * item.quantity));
    price.sellPrice = Math.max(Math.floor(BASE_PRICES[item.ore] * 0.4), price.sellPrice - drop);
    price.buyPrice = Math.max(price.sellPrice + 1, price.buyPrice);
  }
  market.lastUpdated = Date.now();
  return total;
}

export function applyBuyPressure(market: IMarket, items: ICargoItem[]): number {
  let total = 0;
  for (const item of items) {
    const price = market.prices.find((p) => p.ore === item.ore);
    if (!price || item.quantity <= 0) continue;
    total += price.buyPrice * item.quantity;
    // Buying drives price up (less supply)
    const rise = Math.max(1, Math.floor(price.buyPrice * 0.03 * item.quantity));
    price.buyPrice = Math.min(Math.floor(BASE_PRICES[item.ore] * 2.5), price.buyPrice + rise);
    price.sellPrice = Math.min(price.buyPrice - 1, price.sellPrice + rise);
  }
  market.lastUpdated = Date.now();
  return total;
}

export function driftPricesOverTime(market: IMarket, dt: number): void {
  for (const price of market.prices) {
    const base = BASE_PRICES[price.ore];
    const drift = (Math.random() - 0.5) * base * 0.01 * dt;
    price.sellPrice = Math.max(
      Math.floor(base * 0.4),
      Math.min(Math.floor(base * 2.0), price.sellPrice + drift),
    );
    price.buyPrice = Math.max(price.sellPrice + 1, price.buyPrice + drift);
  }
}

export function getPriceEntry(market: IMarket, ore: OreType): ICommodityPrice | undefined {
  return market.prices.find((p) => p.ore === ore);
}
