# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev          # run dev server (packages/app on localhost)
pnpm build        # build app only
pnpm build:all    # build all packages then app

# Target a specific package
pnpm --filter @space/<package> dev
pnpm --filter @space/<package> build
```

No test suite is configured yet.

## Architecture

This is **void-trader**, a 3D space trading/mining game built as a TypeScript monorepo with pnpm workspaces and Vite.

### Package structure

| Package | Role |
|---|---|
| `@space/core` | Shared types and interfaces only — no runtime code |
| `@space/renderer` | Three.js rendering loop (`Renderer`, `loop.ts`) |
| `@space/world` | Procedural world generation (`World`, `generate.ts`, `rng.ts`) |
| `@space/player` | Player state, ship stats, input handling, mining logic |
| `@space/physics` | `PhysicsSystem` with collision detection |
| `@space/economy` | `EconomySystem`, NPC traders, ore pricing |
| `@space/ui` | HUD, galaxy map, docking menu — pure DOM/CSS, no framework |
| `@space/audio` | `AudioManager` — Web Audio API wrapper |
| `@space/app` | Entry point; `App` class wires all systems together |

### Data flow

`App.init()` boots all systems and hands them a shared `GameConfig`. Each frame, `Renderer` drives the game loop via a registered callback (`setUpdateCallback`), which calls `App.tick(dt)`. The tick updates player, physics, world, and economy in order, then syncs the player mesh, camera, audio listener, and UI.

### Core types (`@space/core`)

All cross-package contracts live here: `IEntity`, `ISystem`, `IPlayer`, `IStarSystemDef`, `IGalaxy`, `IPlayerState`, `GameConfig`, `SaveData`, and enums (`GameState`, `OreType`, `ShipType`, `UpgradeType`). Packages depend on `@space/core` for shared types and never import directly from each other except through `@space/app`.

### State management

`StateMachine` (`packages/app/src/StateMachine.ts`) manages `GameState` transitions (LOADING → MENU → PLAYING ↔ PAUSED / DOCKED → GAMEOVER). The tick loop is gated on `GameState.PLAYING`.

### Save system

`saveLoad.ts` persists `SaveData` (player state + galaxy discovery flags + timestamp) to `localStorage`. Auto-save fires every 60 seconds. On init, a saved game is restored before the world is generated so discovered-system state carries over.

### World generation

`World.generate(seed)` uses a seeded RNG (`rng.ts`) to produce an `IGalaxy` with star systems, asteroid belts, and stations. `World.loadSystem()` populates the Three.js scene with the current system's objects.
