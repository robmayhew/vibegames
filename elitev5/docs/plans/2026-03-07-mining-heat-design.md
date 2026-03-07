# Mining Heat & Sweet Spot System — Design Doc

**Date:** 2026-03-07
**Scope:** Mining feedback loop — heat gauge with extraction rate curve
**Status:** Approved

---

## Problem

Mining currently has no engagement: the player holds the mouse button and waits. There is no skill expression, no decision point, and no risk.

---

## Solution

Add a heat gauge to the mining laser with a three-zone extraction rate curve. The sweet spot (60–80% heat) gives 2× extraction speed, rewarding players who manage heat deliberately rather than holding to cutout.

---

## Heat Mechanics

### Accumulation & Cooling
- Heat fills at **5%/sec** while laser fires (0 → 100% in 20s)
- Heat cools at **10%/sec** when laser is not firing (twice as fast as heating)
- At 100%: **auto-cutout** — laser locks for **5 seconds**, then resets to 0%

### Extraction Rate Curve

| Heat zone | Range   | Color | Rate multiplier |
|-----------|---------|-------|----------------|
| Normal    | 0–60%   | Blue  | 1×             |
| Hot zone  | 60–80%  | Amber | 2×             |
| Overstress| 80–100% | Red   | 0.5×           |
| Cutout    | locked  | —     | 0× (5s lockout)|

### Skilled vs. Casual Play
- **Casual:** Hold until cutout, wait 5s, repeat. Gets 1× average with periodic dead time.
- **Skilled:** Fire into the amber zone, release, let it cool briefly, re-fire. Sustains near-2× average with no lockouts.

---

## State

A new `LaserState` object (per player, not per asteroid) tracks:

```ts
interface LaserState {
  heat: number;        // 0–100
  cooldownTimer: number; // seconds remaining in lockout (0 = ready)
}
```

`LaserState` lives on the player (in `@space/player`) alongside `IPlayerState`. It is **not persisted** in save data (resets on load — laser cools between sessions).

---

## Code Changes

### `packages/player/src/mining.ts`
- Export `LaserState` interface and `updateLaserHeat(state, firing, dt)` function
- Modify `mineAsteroid` to accept `LaserState`, apply rate multiplier, return `{ mined, heat, inCutout }`

### `packages/player/src/Player.ts`
- Add `laserState: LaserState` field
- Call `updateLaserHeat` in `mine()` before delegating to `mineAsteroid`

### `packages/app/src/App.ts`
- Pass `laserState` to UI via `showMiningTarget`

### `packages/ui/src/hud.ts`
- Replace current mining progress ring with a heat bar
- Three color zones on the bar (blue/amber/red)
- Show "LASER COOLING" label during 5s cutout
- Brief screen flash + audio `laser_cutout` cue on cutout trigger

### `packages/audio/src/sounds.ts`
- Add `laser_cutout` sound (short click/clunk)

---

## Non-Goals (out of scope)

- Laser tiers (Tier 1/2/3 extraction rates) — separate feature
- Asteroid depletion visuals / respawn — separate feature
- Belt ore profiles — separate feature
