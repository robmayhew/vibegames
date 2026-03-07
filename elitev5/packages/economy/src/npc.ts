import type { IMarket, ICargoItem } from '@space/core';
import { OreType } from '@space/core';
import { applySellPressure, applyBuyPressure, BASE_PRICES } from './pricing';

const ORE_TYPES = Object.values(OreType) as OreType[];

function randomOre(): OreType {
  return ORE_TYPES[Math.floor(Math.random() * ORE_TYPES.length)];
}

function weightedOre(): OreType {
  // Iron and Nickel trade more frequently than rare ores
  const weights = [0.35, 0.30, 0.20, 0.10, 0.05];
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < ORE_TYPES.length; i++) {
    acc += weights[i];
    if (r < acc) return ORE_TYPES[i];
  }
  return ORE_TYPES[0];
}

export function simulateNpcTrades(market: IMarket, dt: number): void {
  // NPC traders arrive at a Poisson rate. Expected ~0.5 traders/second.
  const rate = 0.5 * dt;
  const traderCount = Math.random() < rate ? 1 : 0;
  if (traderCount === 0) return;

  const ore = weightedOre();
  const qty = Math.floor(Math.random() * 5) + 1;
  const item: ICargoItem = { ore, quantity: qty };

  const price = market.prices.find((p) => p.ore === ore);
  if (!price) return;

  // NPC buys if price below base * 0.9 (good deal to buy), sells if above base * 1.1
  const base = BASE_PRICES[ore];
  if (price.sellPrice < base * 0.9) {
    applyBuyPressure(market, [item]);
  } else if (price.sellPrice > base * 1.1) {
    applySellPressure(market, [item]);
  } else {
    // Random action
    if (Math.random() < 0.5) {
      applyBuyPressure(market, [item]);
    } else {
      applySellPressure(market, [item]);
    }
  }
}
