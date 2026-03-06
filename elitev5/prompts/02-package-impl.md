# Package Implementation Prompt Template

## Purpose
Use this prompt once per package, in parallel, after `01-superstructure.md` has been
executed and the output written to disk. Each invocation is independent.

---

## PROMPT TEMPLATE

Fill in `{{PACKAGE_NAME}}` and `{{PACKAGE_DESCRIPTION}}` before sending.

```
You are implementing a single package in a pnpm monorepo for Void Trader, a 3D
space trading and mining game. Your ONLY job is to implement the package described
below. Do not modify any other package.

PACKAGE: {{PACKAGE_NAME}}
DESCRIPTION: {{PACKAGE_DESCRIPTION}}

TECH STACK:
- Three.js (for @space/renderer and @space/world only)
- TypeScript strict mode
- Vite (library build)
- All shared types come from @space/core

YOU WILL BE GIVEN:
1. The complete contents of packages/core/src/index.ts  ← shared contracts
2. The stub file packages/{{PACKAGE_NAME}}/src/index.ts  ← signatures to implement

YOUR OUTPUT:
- Output ONLY files inside packages/{{PACKAGE_NAME}}/
- Prefix each file with: // FILE: packages/{{PACKAGE_NAME}}/<filename>
- Implement every exported class/function from the stub
- Split large files into logical sub-files under src/ and re-export from src/index.ts
- Do not add deps beyond what is in the package's package.json

CONSTRAINTS:
- No global state
- No direct DOM access outside @space/ui
- All Three.js imports only in @space/renderer and @space/world
- Keep each file under 200 lines — split if needed
```

---

## Per-package descriptions

| Package | `{{PACKAGE_DESCRIPTION}}` |
|---------|--------------------------|
| `renderer` | Manages the Three.js WebGLRenderer, PerspectiveCamera, Scene, and a fixed-timestep render loop. Exposes IRenderer. |
| `world` | Procedurally generates a IGalaxy from a numeric seed: star systems on a 2D galaxy map, asteroid belts with tumbling IAsteroid meshes, and orbital station meshes. Exposes IWorld. |
| `player` | Player ship as IPlayer. Handles keyboard/gamepad input (WASD/mouse pitch-yaw, boost, mining laser hold), applies thrust, manages cargo, fuel, and IComponentHealth degradation from collisions and jumps. |
| `physics` | Euler integration over IPhysicsBody objects. Detects sphere-sphere collisions (asteroid hits). Exposes ISystem. |
| `economy` | Manages IMarket price state per station. Simulates NPC traders buying/selling to drive organic price changes. Recalculates prices on each sell transaction and over elapsed time. Exposes ISystem. |
| `ui` | HTML overlay with HUD (fuel, credits, cargo hold %), galaxy map (fog of war, jump route planning), docking menu (trade, upgrade, refuel), and market price screen. Exposes IUILayer. |
| `audio` | Wraps Web Audio API. Positional SFX (mining laser tone, jump whoosh, docking clunk). Looping ambient drone. Market alert chime. Exposes IAudioManager. |
| `app` | Imports and wires all packages. Owns the GameState machine (LOADING → MENU → PLAYING ↔ PAUSED, PLAYING → DOCKED, PLAYING → GAMEOVER). Handles save/load via localStorage (SaveData). |

---

## Execution order

```
Phase 1 (sequential):   run 01-superstructure.md → write all output files to disk
Phase 2 (parallel):     run 02-package-impl.md for renderer, world, player, physics, economy, ui, audio
Phase 3 (sequential):   run 02-package-impl.md for app (after phase 2 is complete)
```
