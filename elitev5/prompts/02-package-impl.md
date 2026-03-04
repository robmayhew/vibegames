# Package Implementation Prompt Template

## Purpose
Use this prompt once per package, in parallel, after `01-superstructure.md` has been
executed and the output written to disk. Each invocation is independent.

---

## PROMPT TEMPLATE

Fill in `{{PACKAGE_NAME}}` and `{{PACKAGE_DESCRIPTION}}` before sending.

```
You are implementing a single package in a pnpm monorepo for a 3D space exploration
game. Your ONLY job is to implement the package described below. Do not modify any
other package.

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
| `world` | Procedurally generates a star field (BufferGeometry points), planet meshes, and asteroid belts from a numeric seed. Exposes IWorld. |
| `player` | Represents the player ship as an IPlayer entity. Handles keyboard/gamepad input, applies thrust forces, tracks health and fuel. |
| `physics` | Runs a simple Euler integration loop over IPhysicsBody objects. Detects sphere-sphere collisions. Exposes ISystem. |
| `ui` | Mounts an HTML overlay with HUD (health, fuel, coordinates), a minimap canvas, and a pause/menu screen. Exposes IUILayer. |
| `audio` | Wraps the Web Audio API. Loads and plays positional sound effects and looping ambient tracks. Exposes IAudioManager. |
| `app` | Imports and wires @space/renderer, @space/world, @space/player, @space/physics, @space/ui, @space/audio. Owns the game loop and GameState machine. |

---

## Execution order

```
Phase 1 (sequential):   run 01-superstructure.md → write all output files to disk
Phase 2 (parallel):     run 02-package-impl.md for renderer, world, player, physics, ui, audio
Phase 3 (sequential):   run 02-package-impl.md for app (after phase 2 is complete)
```
