import type {
  IGalaxy, IStarSystemDef, IAsteroidBelt, IStationDef,
  IAsteroid, IMarket, ICommodityPrice, Vector3Like, Transform,
} from '@space/core';
import { OreType } from '@space/core';
import { SeededRNG } from './rng';
import { makeSystemName, makeStationName } from './names';

const ORE_TYPES = Object.values(OreType) as OreType[];

const BASE_PRICES: Record<OreType, number> = {
  [OreType.IRON]: 10, [OreType.NICKEL]: 25, [OreType.SILICATE]: 15,
  [OreType.GOLD]: 120, [OreType.PLATINUM]: 300,
};

function vec(x: number, y: number, z: number): Vector3Like { return { x, y, z }; }

function makeTransform(pos: Vector3Like): Transform {
  return { position: pos, rotation: vec(0, 0, 0), scale: vec(1, 1, 1) };
}

function makeMarket(stationId: string, rng: SeededRNG): IMarket {
  const prices: ICommodityPrice[] = ORE_TYPES.map((ore) => {
    const base = BASE_PRICES[ore];
    const v = rng.float(0.8, 1.3);
    return { ore, buyPrice: Math.round(base * v * 1.25), sellPrice: Math.round(base * v) };
  });
  return { stationId, prices, lastUpdated: 0 };
}

function makeAsteroid(id: string, beltIdx: number, rng: SeededRNG): IAsteroid {
  const angle = rng.float(0, Math.PI * 2);
  const r = rng.float(200 + beltIdx * 120, 380 + beltIdx * 120);
  const rotVx = rng.float(-0.005, 0.005);
  const rotVy = rng.float(-0.008, 0.008);
  const rotVz = rng.float(-0.003, 0.006);
  const asteroid: IAsteroid = {
    id,
    oreType: rng.pick(ORE_TYPES),
    mass: rng.float(50, 600),
    depleted: false,
    transform: makeTransform(vec(Math.cos(angle) * r, rng.float(-15, 15), Math.sin(angle) * r)),
    update(_dt: number) {
      this.transform.rotation.x += rotVx;
      this.transform.rotation.y += rotVy;
      this.transform.rotation.z += rotVz;
    },
  };
  return asteroid;
}

function makeBelt(id: string, systemId: string, beltIdx: number, rng: SeededRNG): IAsteroidBelt {
  const count = rng.int(18, 40);
  const asteroids: IAsteroid[] = [];
  for (let i = 0; i < count; i++) {
    asteroids.push(makeAsteroid(`${id}-a${i}`, beltIdx, rng));
  }
  return { id, systemId, asteroids };
}

function makeStation(id: string, systemId: string, stIdx: number, rng: SeededRNG): IStationDef {
  const angle = rng.float(0, Math.PI * 2) + stIdx * (Math.PI * 2 / 3);
  const dist = rng.float(600, 1000);
  return {
    id,
    systemId,
    name: makeStationName(rng.pick.bind(rng)),
    position: vec(Math.cos(angle) * dist, 0, Math.sin(angle) * dist),
    market: makeMarket(id, rng),
  };
}

export function generateGalaxy(seed: number): IGalaxy {
  const rng = new SeededRNG(seed);
  const systemCount = 12;
  const systems: IStarSystemDef[] = [];

  for (let i = 0; i < systemCount; i++) {
    const sysId = `sys-${i}`;
    const angle = (i / systemCount) * Math.PI * 2 + rng.float(-0.25, 0.25);
    const radius = rng.float(800 + i * 250, 1400 + i * 250);
    const sysPos = vec(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

    const beltCount = rng.int(1, 3);
    const belts: IAsteroidBelt[] = [];
    for (let b = 0; b < beltCount; b++) {
      belts.push(makeBelt(`${sysId}-belt${b}`, sysId, b, rng));
    }

    const stCount = rng.int(1, 3);
    const stations: IStationDef[] = [];
    for (let s = 0; s < stCount; s++) {
      stations.push(makeStation(`${sysId}-st${s}`, sysId, s, rng));
    }

    systems.push({
      id: sysId,
      name: makeSystemName(i, rng.pick.bind(rng)),
      position: sysPos,
      stations,
      belts,
      discovered: i === 0,
    });
  }

  return { systems, seed };
}
