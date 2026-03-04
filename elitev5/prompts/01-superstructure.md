# Superstructure Prompt — 3D Space Exploration Game

## Purpose
This prompt generates the monorepo superstructure. Its output is a set of TypeScript files
that define the project skeleton and all shared contracts. Once this runs, each package
can be implemented **independently and in parallel**.

---

## PROMPT (send this to the model)

```
You are a TypeScript architect. Generate the complete monorepo superstructure for a
3D space exploration game that runs in the browser.

TECH STACK:
- Renderer:   Three.js
- Language:   TypeScript (strict mode)
- Build tool: Vite (one config per package)
- Workspace:  pnpm workspaces
- Package scope: @space/*

PACKAGES:
1. @space/core      — shared types, interfaces, enums, constants. NO runtime deps.
2. @space/renderer  — Three.js scene, camera, lights, render loop
3. @space/world     — procedural generation (star fields, planets, asteroids)
4. @space/player    — player ship entity, input handling
5. @space/physics   — velocity, movement integration, collision detection
6. @space/ui        — HUD overlay, minimap, menus (HTML/CSS over canvas)
7. @space/audio     — spatial sound effects, ambient music
8. @space/app       — root entry point, wires all packages together

OUTPUT RULES:
- Output each file preceded by a header: // FILE: <relative-path-from-repo-root>
- Separate files with a blank line
- For @space/core: output the COMPLETE src/index.ts with all interfaces, types, and enums
- For all other packages: output only package.json, tsconfig.json, vite.config.ts, and
  a stub src/index.ts (exported class/function signatures only — no method bodies)
- Also output: pnpm-workspace.yaml, root package.json, root tsconfig.json

CORE INTERFACES TO DEFINE (in @space/core):
- Vector3Like, Transform, BoundingBox
- IEntity (id, transform, update(dt: number): void)
- ISystem (name, init(): void, update(dt: number): void, dispose(): void)
- IRenderer (init(canvas: HTMLCanvasElement): void, render(): void, dispose(): void)
- IWorld (generate(seed: number): void, getEntities(): IEntity[])
- IPlayer extends IEntity (health, fuel, velocity)
- IPhysicsBody (mass, velocity, applyForce(v: Vector3Like): void)
- IUILayer (mount(root: HTMLElement): void, unmount(): void)
- IAudioManager (play(id: string, position?: Vector3Like): void, setListener(t: Transform): void)
- GameConfig (seed, playerStartPosition, renderDistance, audioEnabled)
- GameState (enum: LOADING, MENU, PLAYING, PAUSED, GAMEOVER)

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
- [ ] @space/ui
- [ ] @space/audio

Sequential (must run last — depends on all packages above):
- [ ] @space/app
