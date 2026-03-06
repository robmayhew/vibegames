# Superstructure Prompt — Void Trader

## Purpose
This prompt generates the monorepo superstructure. Its output is a set of TypeScript files
that define the project skeleton and all shared contracts. Once this runs, each package
can be implemented **independently and in parallel**.

---

## PROMPT (send this to the model)

```
You are a TypeScript architect. Generate the complete monorepo superstructure for
Void Trader — a 3D space trading and mining game that runs in the browser.

The player mines asteroid fields, hauls ore to stations, manages fuel, and grows
their fleet. No combat. Tension comes from fuel scarcity, route planning, and
volatile commodity markets driven by NPC traders.

TECH STACK:
- Renderer:   Three.js
- Language:   TypeScript (strict mode)
- Build tool: Vite (one config per package)
- Workspace:  pnpm workspaces
- Package scope: @space/*

PACKAGES:
1. @space/core      — shared types, interfaces, enums, constants. NO runtime deps.
2. @space/renderer  — Three.js scene, camera, lights, render loop
3. @space/world     — procedural galaxy generation (systems, asteroid belts, stations)
4. @space/player    — player ship entity, input handling, mining, cargo, fuel
5. @space/physics   — velocity, movement integration, collision detection
6. @space/economy   — market prices, NPC trader simulation, price fluctuation
7. @space/ui        — HUD, galaxy map, docking menus, market screen (HTML/CSS over canvas)
8. @space/audio     — spatial sound effects, ambient music
9. @space/app       — root entry point, wires all packages together

OUTPUT RULES:
- Output each file preceded by a header: // FILE: <relative-path-from-repo-root>
- Separate files with a blank line
- For @space/core: output the COMPLETE src/index.ts with all interfaces, types, and enums
- For all other packages: output only package.json, tsconfig.json, vite.config.ts, and
  a stub src/index.ts (exported class/function signatures only — no method bodies)
- Also output: pnpm-workspace.yaml, root package.json, root tsconfig.json

CORE INTERFACES TO DEFINE (in @space/core):

// Primitives
- Vector3Like { x, y, z }
- Transform { position: Vector3Like, rotation: Vector3Like, scale: Vector3Like }
- BoundingBox { min: Vector3Like, max: Vector3Like }

// Base contracts
- IEntity { id: string, transform: Transform, update(dt: number): void }
- ISystem { name: string, init(): void, update(dt: number): void, dispose(): void }
- IRenderer { init(canvas: HTMLCanvasElement): void, render(): void, dispose(): void }
- IPhysicsBody { mass: number, velocity: Vector3Like, applyForce(v: Vector3Like): void }
- IUILayer { mount(root: HTMLElement): void, unmount(): void }
- IAudioManager { play(id: string, position?: Vector3Like): void, setListener(t: Transform): void }

// Enums
- GameState: LOADING | MENU | PLAYING | PAUSED | DOCKED | GAMEOVER
- OreType: IRON | NICKEL | GOLD | PLATINUM | SILICATE
- ShipType: KESTREL | HAULER_MK1 | DEEP_MINER | FREIGHTER
- UpgradeType: CARGO_HOLD | MINING_LASER | FUEL_TANK | JUMP_DRIVE | ENGINE_TUNING | HULL_PLATING | AUTO_REPAIR
- ComponentType: JUMP_DRIVE | MINING_LASER | ENGINE | HULL | FUEL_SYSTEM (breakable ship components)

// Economy
- ICargoItem { ore: OreType, quantity: number }
- ICommodityPrice { ore: OreType, buyPrice: number, sellPrice: number }
- IMarket { stationId: string, prices: ICommodityPrice[], lastUpdated: number }

// World
- IAsteroid extends IEntity { oreType: OreType, mass: number, depleted: boolean }
- IAsteroidBelt { id: string, systemId: string, asteroids: IAsteroid[] }
- IStationDef { id: string, systemId: string, name: string, position: Vector3Like, market: IMarket }
- IStarSystemDef { id: string, name: string, position: Vector3Like, stations: IStationDef[], belts: IAsteroidBelt[], discovered: boolean }
- IGalaxy { systems: IStarSystemDef[], seed: number }
- IWorld { generate(seed: number): IGalaxy, getEntities(): IEntity[] }

// Player / Ship
- IShipStats { type: ShipType, cargoCapacity: number, fuelCapacity: number, jumpRange: number, speed: number }
- IComponentHealth { component: ComponentType, health: number } // 0–100; degrades from collisions and jumps
- IPlayerState { shipStats: IShipStats, upgrades: UpgradeType[], components: IComponentHealth[], cargo: ICargoItem[], credits: number, fuel: number, currentSystemId: string, currentStationId: string | null }
- IPlayer extends IEntity { state: IPlayerState, mine(asteroid: IAsteroid, dt: number): void, jump(targetSystemId: string): void }

// Config / Save
- GameConfig { seed: number, playerStartPosition: Vector3Like, renderDistance: number, audioEnabled: boolean, startingSystemId: string }
- SaveData { playerState: IPlayerState, galaxy: IGalaxy, timestamp: number }

Keep all stubs minimal. Do not implement logic — only define exported shapes.
```

---

## What this prompt produces

| File | Description |
|------|-------------|
| `pnpm-workspace.yaml` | Declares all `packages/*` |
| `package.json` (root) | Scripts: `dev`, `build`, `build:all` |
| `tsconfig.json` (root) | Base TS config, path aliases for `@space/*` |
| `packages/core/src/index.ts` | **Complete** — all interfaces and types |
| `packages/*/package.json` | Per-package deps, scripts, name |
| `packages/*/tsconfig.json` | Extends root, includes `@space/core` |
| `packages/*/vite.config.ts` | Library mode for packages, app mode for `@space/app` |
| `packages/*/src/index.ts` | Stub — exported class/function signatures only |

---

## Phase 2: Parallel implementation prompts

Once the superstructure output is written to disk, each package below can be implemented
**independently in parallel**. See `prompts/02-package-impl.md` for the per-package prompt template.

Parallelizable packages (all depend only on @space/core):
- [ ] @space/renderer
- [ ] @space/world
- [ ] @space/player
- [ ] @space/physics
- [ ] @space/economy
- [ ] @space/ui
- [ ] @space/audio

Sequential (must run last — depends on all packages above):
- [ ] @space/app
