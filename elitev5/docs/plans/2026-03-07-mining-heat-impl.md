# Mining Heat & Sweet Spot System — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a mining heat gauge with a three-zone extraction rate curve (1×/2×/0.5×) and a 5-second auto-cutout lockout when heat reaches 100%.

**Architecture:** `LaserState` (heat + cooldownTimer) lives on `Player` as a public field. `updateLaserHeat` runs each frame in `App.handleMining` to advance heat. `mineAsteroid` reads `laserState.heat` to apply the rate multiplier. The UI replaces the current progress ring with a colored heat bar.

**Tech Stack:** TypeScript, Three.js, Web Audio API, pnpm workspaces, Vite.

---

### Task 1: Add `LaserState` to `mining.ts`

**Files:**
- Modify: `packages/player/src/mining.ts`

**Context:** `mining.ts` currently exports `findMinableAsteroid` and `mineAsteroid`. We add `LaserState`, `makeLaserState`, `updateLaserHeat`, and a helper `getHeatMultiplier`. We also update `mineAsteroid` to accept `laserState` and apply the multiplier.

**No test suite exists** — verify by running `pnpm build` and checking no type errors. Manual gameplay test at the end.

**Step 1: Replace `packages/player/src/mining.ts` with this content**

```ts
import type { IAsteroid, IPlayerState, ICargoItem } from '@space/core';
import { OreType, ComponentType, UpgradeType } from '@space/core';
import { cargoTotal } from './ship';

const MINING_RANGE = 60;
const BASE_MINE_RATE = 2; // units per second

// Heat constants
const HEAT_RATE = 5;        // %/sec while firing
const COOL_RATE = 10;       // %/sec while not firing
const CUTOUT_COOLDOWN = 5;  // seconds locked after reaching 100%

export interface LaserState {
  heat: number;         // 0–100
  cooldownTimer: number; // seconds remaining in lockout (0 = ready)
}

export function makeLaserState(): LaserState {
  return { heat: 0, cooldownTimer: 0 };
}

/**
 * Call once per frame. Returns true if this call triggered a new cutout.
 */
export function updateLaserHeat(laser: LaserState, firing: boolean, dt: number): boolean {
  if (laser.cooldownTimer > 0) {
    laser.cooldownTimer = Math.max(0, laser.cooldownTimer - dt);
    return false;
  }
  if (firing) {
    laser.heat = Math.min(100, laser.heat + HEAT_RATE * dt);
    if (laser.heat >= 100) {
      laser.heat = 100;
      laser.cooldownTimer = CUTOUT_COOLDOWN;
      return true; // just triggered cutout
    }
  } else {
    laser.heat = Math.max(0, laser.heat - COOL_RATE * dt);
  }
  return false;
}

function getHeatMultiplier(heat: number): number {
  if (heat < 60) return 1;
  if (heat < 80) return 2;
  return 0.5;
}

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

export function mineAsteroid(
  state: IPlayerState,
  asteroid: IAsteroid,
  laser: LaserState,
  dt: number,
): boolean {
  if (laser.cooldownTimer > 0) return false;
  const capacity = state.shipStats.cargoCapacity;
  if (cargoTotal(state) >= capacity) return false;
  if (asteroid.depleted) return false;

  const laserHealth = state.components.find((c) => c.component === ComponentType.MINING_LASER)?.health ?? 100;
  const hasUpgrade = state.upgrades.includes(UpgradeType.MINING_LASER);
  const heatMult = getHeatMultiplier(laser.heat);
  const rate = BASE_MINE_RATE * (laserHealth / 100) * (hasUpgrade ? 1.5 : 1) * heatMult;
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
```

**Step 2: Verify build**

```bash
cd /Users/rob/src2/vibe/elitev5
pnpm --filter @space/player build
```

Expected: no TypeScript errors.

**Step 3: Commit**

```bash
git add packages/player/src/mining.ts
git commit -m "feat(mining): add LaserState with heat gauge and rate multiplier"
```

---

### Task 2: Add `laserState` to `Player` and update `mine()`

**Files:**
- Modify: `packages/player/src/Player.ts`
- Modify: `packages/player/src/index.ts`

**Context:** `Player` needs a public `laserState` field so `App.ts` can read it for UI. `mine()` now passes `laserState` to `mineAsteroid`. We also re-export `LaserState`, `makeLaserState`, and `updateLaserHeat` from the package index.

**Step 1: Update `Player.ts`**

Replace the import line and add the `laserState` field. Diff of changes:

```ts
// Add to imports at top:
import { findMinableAsteroid, mineAsteroid, makeLaserState, type LaserState } from './mining';

// Add field after `private pitch = 0;`:
laserState: LaserState = makeLaserState();

// Replace mine() method:
mine(asteroid: IAsteroid, dt: number): void {
  mineAsteroid(this.state, asteroid, this.laserState, dt);
}
```

Full updated `Player.ts`:

```ts
import type { IPlayer, IPlayerState, IAsteroid, Transform, Vector3Like } from '@space/core';
import { ComponentType } from '@space/core';
import { InputHandler } from './input';
import { findMinableAsteroid, mineAsteroid, makeLaserState, type LaserState } from './mining';
import { makeInitialPlayerState, getEffectiveSpeed } from './ship';

const PITCH_SPEED = 1.2;
const YAW_SPEED = 1.0;
const ROLL_SPEED = 0.8;
const BOOST_MULT = 2.2;
const FUEL_BURN = 2;
const JUMP_FUEL_COST = 20;

export class Player implements IPlayer {
  readonly id = 'player';
  transform: Transform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
  state: IPlayerState;
  readonly input = new InputHandler();
  laserState: LaserState = makeLaserState();

  // Euler angles for ship orientation
  private yaw = 0;
  private pitch = 0;

  constructor(startingSystemId: string) {
    this.state = makeInitialPlayerState(startingSystemId);
  }

  init(startPos: Vector3Like): void {
    this.transform.position = { ...startPos };
    this.input.init();
  }

  dispose(): void {
    this.input.dispose();
  }

  update(dt: number): void {
    this.input.update();
    this.applyRotation(dt);
    this.applyThrust(dt);
  }

  mine(asteroid: IAsteroid, dt: number): void {
    mineAsteroid(this.state, asteroid, this.laserState, dt);
  }

  jump(targetSystemId: string): void {
    const jumpHealth = this.state.components.find((c) => c.component === ComponentType.JUMP_DRIVE)?.health ?? 0;
    if (jumpHealth < 20) return;
    if (this.state.fuel < JUMP_FUEL_COST) return;

    this.state.fuel -= JUMP_FUEL_COST;
    this.state.currentSystemId = targetSystemId;
    this.state.currentStationId = null;

    // Jump damages components slightly
    const hull = this.state.components.find((c) => c.component === ComponentType.HULL);
    if (hull) hull.health = Math.max(0, hull.health - 2);
    const drive = this.state.components.find((c) => c.component === ComponentType.JUMP_DRIVE);
    if (drive) drive.health = Math.max(0, drive.health - 1);

    // Reset position after jump
    this.transform.position = { x: 0, y: 0, z: 0 };
  }

  getNearbyAsteroid(asteroids: IAsteroid[]): IAsteroid | null {
    return findMinableAsteroid(this.transform.position, asteroids);
  }

  private applyRotation(dt: number): void {
    const { pitchUp, pitchDown, yawLeft, yawRight } = this.input.state;
    if (pitchUp) this.pitch -= PITCH_SPEED * dt;
    if (pitchDown) this.pitch += PITCH_SPEED * dt;
    if (yawLeft) this.yaw += YAW_SPEED * dt;
    if (yawRight) this.yaw -= YAW_SPEED * dt;
    this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
    this.transform.rotation.x = this.pitch;
    this.transform.rotation.y = this.yaw;
  }

  private applyThrust(dt: number): void {
    const { thrust, boost } = this.input.state;
    if (!thrust || this.state.fuel <= 0) return;

    const speed = getEffectiveSpeed(this.state) * (boost ? BOOST_MULT : 1);
    const fuelCost = FUEL_BURN * (boost ? BOOST_MULT : 1) * dt;
    this.state.fuel = Math.max(0, this.state.fuel - fuelCost);

    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const fwd = { x: -sy * cp, y: sp, z: -cy * cp };

    this.transform.position.x -= fwd.x * speed * dt;
    this.transform.position.y -= fwd.y * speed * dt;
    this.transform.position.z -= fwd.z * speed * dt;
  }
}
```

**Step 2: Re-export from `packages/player/src/index.ts`**

Add these exports so `App.ts` can import them:

```ts
export type { LaserState } from './mining';
export { updateLaserHeat } from './mining';
```

Check the current index.ts first — add these lines alongside existing exports.

**Step 3: Verify build**

```bash
pnpm --filter @space/player build
```

Expected: no errors.

**Step 4: Commit**

```bash
git add packages/player/src/Player.ts packages/player/src/index.ts
git commit -m "feat(player): expose laserState and re-export heat utilities"
```

---

### Task 3: Add `laser_cutout` sound

**Files:**
- Modify: `packages/audio/src/sounds.ts`

**Context:** `SoundId` is a union type. `SOUND_DEFS` is the array AudioManager looks up. We add a short, sharp cutout click.

**Step 1: Update `sounds.ts`**

```ts
export type SoundId =
  | 'mining_laser'
  | 'jump_whoosh'
  | 'dock_clunk'
  | 'market_alert'
  | 'ambient_drone'
  | 'engine_hum'
  | 'asteroid_hit'
  | 'laser_cutout';  // NEW

export interface SoundDef {
  id: SoundId;
  loop: boolean;
  baseFreq: number;
  type: OscillatorType;
  duration: number;
}

export const SOUND_DEFS: SoundDef[] = [
  { id: 'mining_laser', loop: true,  baseFreq: 880, type: 'sawtooth', duration: 0 },
  { id: 'jump_whoosh',  loop: false, baseFreq: 220, type: 'sine',     duration: 1.5 },
  { id: 'dock_clunk',   loop: false, baseFreq: 80,  type: 'square',   duration: 0.4 },
  { id: 'market_alert', loop: false, baseFreq: 660, type: 'sine',     duration: 0.3 },
  { id: 'ambient_drone',loop: true,  baseFreq: 55,  type: 'sine',     duration: 0 },
  { id: 'engine_hum',   loop: true,  baseFreq: 140, type: 'sawtooth', duration: 0 },
  { id: 'asteroid_hit', loop: false, baseFreq: 120, type: 'square',   duration: 0.2 },
  { id: 'laser_cutout', loop: false, baseFreq: 200, type: 'square',   duration: 0.15 }, // NEW
];
```

**Step 2: Verify build**

```bash
pnpm --filter @space/audio build
```

**Step 3: Commit**

```bash
git add packages/audio/src/sounds.ts
git commit -m "feat(audio): add laser_cutout sound"
```

---

### Task 4: Wire heat logic in `App.handleMining`

**Files:**
- Modify: `packages/app/src/App.ts`

**Context:** `handleMining` currently calls `player.mine()` whenever a target is in range and the mine button is held. We need to:
1. Import `updateLaserHeat` from `@space/player`
2. Call it each frame (whether or not mining is active) so cooling works
3. Detect cutout transitions to trigger audio
4. Pass `heat` and `inCutout` to `showMiningTarget`

**Step 1: Add import**

At the top of `App.ts`, add to the `@space/player` import:

```ts
import { Player, updateLaserHeat } from '@space/player';
```

**Step 2: Replace `handleMining` method**

```ts
private handleMining(dt: number): void {
  const sys = this.world.getSystem(this.player.state.currentSystemId);
  const allAsteroids = sys?.belts.flatMap((b) => b.asteroids) ?? [];
  const target = this.player.getNearbyAsteroid(allAsteroids);
  const wantsFire = !!(target && this.player.input.state.mine);

  const justCutout = updateLaserHeat(this.player.laserState, wantsFire, dt);
  const { heat, cooldownTimer } = this.player.laserState;
  const inCutout = cooldownTimer > 0;

  if (justCutout) {
    if (this.miningLaserPlaying) {
      this.audio.stop('mining_laser');
      this.miningLaserPlaying = false;
    }
    this.audio.play('laser_cutout');
  }

  if (target && wantsFire && !inCutout) {
    this.player.mine(target, dt);
    this.ui.showMiningTarget(target.oreType, heat, inCutout);
    if (!this.miningLaserPlaying) {
      this.audio.play('mining_laser', target.transform.position);
      this.miningLaserPlaying = true;
    }
  } else if (target && inCutout) {
    // Show cooling state even when not actively firing
    this.ui.showMiningTarget(target.oreType, heat, inCutout);
    if (this.miningLaserPlaying) {
      this.audio.stop('mining_laser');
      this.miningLaserPlaying = false;
    }
  } else {
    this.ui.hideMiningTarget();
    if (this.miningLaserPlaying) {
      this.audio.stop('mining_laser');
      this.miningLaserPlaying = false;
    }
  }
}
```

Note: remove the `miningTimer` and `MINE_CYCLE` fields from the class — they are no longer used. Delete these lines:

```ts
// DELETE these two lines from class body:
private miningTimer = 0;
private readonly MINE_CYCLE = 3;
```

And in the old `handleMining`, the `miningTimer` update lines can go too. The new version above has no `miningTimer`.

**Step 3: Verify build**

```bash
pnpm --filter @space/app build
```

This will fail with a type error on `showMiningTarget` — that's expected. Fix it in Task 5.

**Step 4: Commit after Task 5 (do not commit yet)**

---

### Task 5: Update `UILayer` and `HUD` mining indicator

**Files:**
- Modify: `packages/ui/src/UILayer.ts`
- Modify: `packages/ui/src/hud.ts` (only if mining indicator lives there — it doesn't, it's inline in UILayer)

**Context:** `showMiningTarget(oreName, progress)` currently takes a 0–1 progress float. We change it to `showMiningTarget(oreName, heat, inCutout)` and render a three-zone heat bar.

**Step 1: Update `showMiningTarget` in `UILayer.ts`**

Replace the method:

```ts
showMiningTarget(oreName: string, heat: number, inCutout: boolean): void {
  const pct = heat.toFixed(1);
  let barColor: string;
  let label: string;

  if (inCutout) {
    barColor = '#888888';
    label = `[ MINING: ${oreName} ] — LASER COOLING`;
  } else if (heat >= 80) {
    barColor = '#ff4444';
    label = `[ MINING: ${oreName} ] — OVERSTRESS`;
  } else if (heat >= 60) {
    barColor = '#ffaa00';
    label = `[ MINING: ${oreName} ] — HOT ZONE ×2`;
  } else {
    barColor = '#44aaff';
    label = `[ MINING: ${oreName} ]`;
  }

  this.miningIndicator.innerHTML = `
    <div class="vt-mining-label">${label}</div>
    <div class="vt-mining-bar-track">
      <div class="vt-mining-zone" style="left:0;width:60%;background:#44aaff33"></div>
      <div class="vt-mining-zone" style="left:60%;width:20%;background:#ffaa0033"></div>
      <div class="vt-mining-zone" style="left:80%;width:20%;background:#ff444433"></div>
      <div class="vt-mining-bar-fill" style="width:${pct}%;background:${barColor}"></div>
    </div>
  `;
}
```

**Step 2: Add `.vt-mining-zone` CSS to `styles.ts`**

Open `packages/ui/src/styles.ts` and add inside the CSS string (alongside existing `.vt-mining-bar-fill` styles):

```css
.vt-mining-zone {
  position: absolute;
  top: 0;
  height: 100%;
  pointer-events: none;
}
```

Check the existing styles.ts to find where `.vt-mining-bar-track` is defined and add this adjacent to it.

**Step 3: Verify build**

```bash
pnpm build
```

Expected: full build succeeds with no TypeScript errors.

**Step 4: Commit everything**

```bash
git add packages/app/src/App.ts packages/ui/src/UILayer.ts packages/ui/src/styles.ts
git commit -m "feat(ui): heat bar with three-zone color indicator and cutout state"
```

---

### Task 6: Manual smoke test

**Step 1: Run the dev server**

```bash
pnpm dev
```

Open `http://localhost:5173` (or whatever port Vite reports).

**Step 2: Verify heat accumulation**
1. Fly near an asteroid, hold left-click
2. The heat bar should fill from blue → amber (at 60%) → red (at 80%)
3. At 100%: laser cuts out, bar goes grey, label reads "LASER COOLING"
4. You should hear a brief click sound (`laser_cutout`)
5. After 5 seconds, bar resets to 0%, mining resumes automatically if still holding

**Step 3: Verify sweet spot**
1. Hold laser into amber zone (~65% heat) then release
2. Bar should drop quickly (cooling is 2× faster)
3. Re-fire: extraction should feel faster in amber zone vs. blue zone (hard to see directly, but ore accumulates faster)

**Step 4: Verify no regression**
- Flying, boosting, jumping, docking, selling cargo should all work as before
- Build has no TypeScript errors (`pnpm build` clean)
