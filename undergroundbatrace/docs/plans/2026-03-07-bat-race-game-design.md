# Underground Bat Race — Game Design

## Overview

A 2D browser arcade game where a bat flaps through a cave, dodging moving pipes while rising water (driven by the player's own progress) threatens from below. One button. Pure skill.

## Core Mechanic Summary

- **One control:** Space / tap — flaps the bat upward
- **Goal:** Clear as many pipes as possible
- **Tension loop:** Every pipe you clear raises the water level, making survival harder the better you do

---

## Architecture

**Stack:** Vanilla JavaScript + HTML5 Canvas. Single `index.html`, one `game.js`, pixel art PNGs in `sprites/`.

**Canvas:** Fixed 480x640px logical resolution, CSS-scaled to fill viewport.

**Game loop:** `requestAnimationFrame` → `update(dt)` + `render()`. Delta time capped to prevent spiral-of-death on tab blur.

**State machine:**

```
MENU → PLAYING → DEAD → GAMEOVER → MENU
```

- Space/tap during `MENU` or `GAMEOVER`: start/restart
- Space/tap during `PLAYING`: flap
- `DEAD`: brief tumble animation, then auto-transition to `GAMEOVER`

---

## Game Objects

### Bat

- Fixed X (~25% from left edge), Y governed by physics
- **Physics:** Each flap sets `vy = -FLAP_STRENGTH`; gravity applied every frame; terminal velocity clamped
- **Sprite:** Pixel art, 2-frame wing animation (up/down), frame timer driven
- **Rotation:** Nose tilts up when rising, down when falling (mapped from `vy`)
- **Death:** Tumbles and falls on collision

### Pipes

- Spawn off-screen right on a timed interval (interval shrinks with difficulty)
- Each pipe has:
  - **Scroll speed:** Random from a range; range increases every 10 pipes cleared
  - **Gap Y:** Oscillates horizontally via sine wave (side-to-side movement)
  - **Gap height:** Random from a range; range shifts narrower every 10 pipes cleared
- Visual: Rock/cave stalactite (top) and stalagmite (bottom) pixel art sprites
- Cleared when bat X passes pipe X + pipe width → score++ + water rise triggered

### Water

- Fills from bottom of canvas upward
- **Rise trigger:** Each pipe cleared raises the target water Y by a fixed pixel amount
- **Rise rate acceleration:** Every 10 pipes cleared, the fixed rise amount increases
- **Surface:** Animated sine-wave ripple (pixel art style)
- **Smooth rise:** Water Y lerps toward target Y each frame for a surge feel
- **Collision:** `bat.y + bat.height >= waterSurface.y` → death

### Scoring & Difficulty

| Milestone (pipes cleared) | Effect |
|---|---|
| Every pipe | Score +1, water rises |
| Every 10 pipes | Pipe speed range up, gap size range down, spawn interval down, rise amount up |

- HUD: score (top-center), hi-score (top-right)
- Hi-score persisted via `localStorage`

---

## Rendering Order (each frame)

1. Cave background — two-layer parallax (far wall slower, near layer faster)
2. Pipes (rock stalactite/stalagmite sprites, top and bottom)
3. Bat (current animation frame, rotated by velocity)
4. Water fill + animated wave surface
5. HUD overlay (score, hi-score)
6. State overlays (MENU title, GAMEOVER screen)

---

## Data Flow

```
update(dt):
  1. Apply gravity → bat vy, clamp, update bat y
  2. Scroll pipes left, update gap Y via sine
  3. Check pipe cleared → score++, trigger water rise, check difficulty milestone
  4. Collision detection: bat vs pipe rects, bat vs water, bat vs ceiling
  5. Lerp water Y toward target
  6. Advance bat animation frame timer

render():
  1. Background parallax layers
  2. Pipes
  3. Bat (transformed)
  4. Water + wave
  5. HUD
  6. State overlay
```

---

## Input

- `keydown` (Space) + `touchstart` — single unified handler
- Flap only fires in `PLAYING` state
- Any press in `MENU`/`GAMEOVER` starts/restarts

---

## File Structure

```
undergroundbatrace/
  index.html
  game.js
  sprites/
    bat.png          # spritesheet: 2 frames
    pipe-top.png     # stalactite
    pipe-bottom.png  # stalagmite
    bg-far.png       # distant cave wall (tileable)
    bg-near.png      # near stalactites (tileable)
    water.png        # wave animation frames
```
