import type { IAsteroid, IPlayerState, ICargoItem } from '@space/core';
import { OreType, ComponentType, UpgradeType } from '@space/core';
import { cargoTotal } from './ship';

const MINING_RANGE = 60;
const BASE_MINE_RATE = 2; // units per second

function dist2(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
): number {
  return (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
}

export function findMinableAsteroid(
  playerPos: { x: number; y: number; z: number },
  asteroids: IAsteroid[],
): IAsteroid | null {
  let nearest: IAsteroid | null = null;
  let nearestDist = MINING_RANGE * MINING_RANGE;
  for (const ast of asteroids) {
    if (ast.depleted) continue;
    const d = dist2(
      playerPos.x, playerPos.y, playerPos.z,
      ast.transform.position.x, ast.transform.position.y, ast.transform.position.z,
    );
    if (d < nearestDist) {
      nearestDist = d;
      nearest = ast;
    }
  }
  return nearest;
}

export function mineAsteroid(state: IPlayerState, asteroid: IAsteroid, dt: number): boolean {
  const capacity = state.shipStats.cargoCapacity;
  if (cargoTotal(state) >= capacity) return false;
  if (asteroid.depleted) return false;

  const laserHealth = state.components.find((c) => c.component === ComponentType.MINING_LASER)?.health ?? 100;
  const hasUpgrade = state.upgrades.includes(UpgradeType.MINING_LASER);
  const rate = BASE_MINE_RATE * (laserHealth / 100) * (hasUpgrade ? 1.5 : 1);
  const mined = rate * dt;

  asteroid.mass -= mined;
  if (asteroid.mass <= 0) {
    asteroid.mass = 0;
    asteroid.depleted = true;
  }

  const existing = state.cargo.find((c) => c.ore === asteroid.oreType);
  const space = capacity - cargoTotal(state);
  const add = Math.min(mined, space);
  if (existing) {
    existing.quantity += add;
  } else {
    state.cargo.push({ ore: asteroid.oreType, quantity: add });
  }
  return true;
}
