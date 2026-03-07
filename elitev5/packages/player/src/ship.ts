import { ShipType, ComponentType, UpgradeType } from '@space/core';
import type { IShipStats, IComponentHealth, IPlayerState } from '@space/core';

export const SHIP_STATS: Record<ShipType, IShipStats> = {
  [ShipType.KESTREL]: {
    type: ShipType.KESTREL,
    cargoCapacity: 20,
    fuelCapacity: 100,
    jumpRange: 2,
    speed: 80,
  },
  [ShipType.HAULER_MK1]: {
    type: ShipType.HAULER_MK1,
    cargoCapacity: 60,
    fuelCapacity: 120,
    jumpRange: 2,
    speed: 50,
  },
  [ShipType.DEEP_MINER]: {
    type: ShipType.DEEP_MINER,
    cargoCapacity: 40,
    fuelCapacity: 150,
    jumpRange: 3,
    speed: 60,
  },
  [ShipType.FREIGHTER]: {
    type: ShipType.FREIGHTER,
    cargoCapacity: 120,
    fuelCapacity: 200,
    jumpRange: 1,
    speed: 35,
  },
};

export function makeDefaultComponents(): IComponentHealth[] {
  return [
    { component: ComponentType.HULL, health: 100 },
    { component: ComponentType.ENGINE, health: 100 },
    { component: ComponentType.JUMP_DRIVE, health: 100 },
    { component: ComponentType.MINING_LASER, health: 100 },
    { component: ComponentType.FUEL_SYSTEM, health: 100 },
  ];
}

export function makeInitialPlayerState(startingSystemId: string): IPlayerState {
  const stats = SHIP_STATS[ShipType.KESTREL];
  return {
    shipStats: stats,
    upgrades: [],
    components: makeDefaultComponents(),
    cargo: [],
    credits: 500,
    fuel: stats.fuelCapacity,
    currentSystemId: startingSystemId,
    currentStationId: null,
  };
}

export function cargoTotal(state: IPlayerState): number {
  return state.cargo.reduce((sum, item) => sum + item.quantity, 0);
}

export function getEffectiveSpeed(state: IPlayerState): number {
  const hasEngTuning = state.upgrades.includes(UpgradeType.ENGINE_TUNING);
  const engineHealth = state.components.find((c) => c.component === ComponentType.ENGINE)?.health ?? 100;
  return state.shipStats.speed * (hasEngTuning ? 1.3 : 1) * (engineHealth / 100);
}
