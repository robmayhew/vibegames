# Game Design Document — Void Trader

## Concept

A 3D space trading and mining game set in a procedurally generated galaxy.
The player mines asteroid fields and hauls ore to stations for profit, upgrading
their ship and eventually buying larger vessels. The tone is Elite Dangerous:
vast, dark, and isolating. No combat — tension comes from fuel scarcity, route
planning, and volatile commodity markets.

---

## Core Loop

```
Mine asteroids → Fill cargo hold → Plan jump route → Fly to station
→ Navigate docking corridor → Sell cargo → Buy upgrades / refuel
→ Repeat with bigger ship / better margins
```

The loop has two rhythms:
- **Short (5 min):** Mine a belt, fill up, sell at the nearest station
- **Long (session):** Scout high-value systems, find profitable routes, save for next ship

---

## World Structure

### Galaxy
- Procedurally generated from a seed — hundreds of star systems on a 2D galaxy map
- Each system has: 1 star, 2–5 planets, 1–3 asteroid belts, 0–3 stations
- Systems have a **resource profile** (iron-rich, silicate-heavy, rare minerals, etc.)
- Players discover systems by jumping to them — fog of war on the galaxy map

### Asteroid Belts
- Dense fields of moving rocks
- Ore types: Iron, Silicate, Nickel, Gold, Platinum (rarer = farther from core)
- Player mines by flying close to an asteroid and activating the mining laser
- Mining takes time — the hold fills incrementally

### Stations
- 1–3 per system, each with a specialty (trading hub, refueling depot, mining outpost)
- Docking: player flies through a physical 3D orbital ring corridor to dock
- Inside (menu): trade commodities, buy/sell ship upgrades, refuel, check galaxy prices

---

## Starting Conditions

- Player begins in a safe, resource-rich starter system with the Kestrel, a full fuel tank, and enough credits for a few trade runs
- Early upgrades are affordable — the first few cargo/laser upgrades should feel fast and rewarding
- Starter system has calm asteroid density and forgiving station placement to ease new players in

---

## Economy

### Commodity Prices
- Each station has buy/sell prices for each ore type
- Prices fluctuate based on **supply**: selling a lot of iron at one station drives its
  price down temporarily
- Distant/rare systems offer better prices but cost more fuel to reach
- Players can check prices at known stations from the galaxy map (but prices change)

### NPC Traders
- Other ships operate in the galaxy, buying and selling ore at stations
- NPC activity drives organic price changes — a popular route gets crowded and margins shrink
- Players never see NPC ships directly mining (simulated off-screen), but may encounter them in transit near stations

### Profit Mechanics
- Profit = (sell price − mining cost) × cargo volume − fuel spent
- Bigger hold = more profit per run, but slower ship
- Finding a new system with high-price ore before others "over-supply" it is
  the key strategic skill

---

## Hazards

### Fuel
- All flight consumes fuel; jumping between systems costs significantly more
- Running out of fuel in deep space = stranded; a rescue ship can be called for a steep credit cost
- Fuel is purchased at stations or from rare deep-space fuel pods (salvage)
- Players must plan jump routes with fuel stops in mind

### Ship Breakdown
  - Ship components degrade primarily from collisions with asteroids and hyperspace jumps; time causes minor wear
  - Some components can be cannibalized to fix more critical systems
  - There is almost always something that a user can do to fix something. Its just a question of cost.

### Market Volatility
- A profitable route decays as you repeat it — prices drop at the destination
- Forces players to scout new systems and adapt routes
- Price recovery is time-based (real-time or number-of-jumps elapsed)

---

## Ship Progression

### Upgrades (bought at stations)
| Upgrade | Effect |
|---------|--------|
| Cargo Hold Expansion | +50% cargo capacity |
| Mining Laser Tier | Faster extraction, unlocks rare ore types |
| Fuel Tank Upgrade | +50% fuel capacity, longer jump range |
| Jump Drive Upgrade | Increases max jump distance |
| Engine Tuning | Faster in-system flight |
| Hull Plating | More asteroid collision forgiveness |
| Auto repair | Fix systems automatically. Has limited charges for each fix |

### Ships
Players save credits to buy entirely new ships. Bigger ships carry more but jump slower.

| Ship | Cargo | Speed | Jump Range | Notes |
|------|-------|-------|------------|-------|
| Kestrel (starter) | 20 units | Fast | Short | Nimble, cheap to run |
| Hauler Mk I | 80 units | Slow | Medium | Workhorse |
| Deep Miner | 60 units | Medium | Medium | Mining laser bonus |
| Freighter | 200 units | Very slow | Short | High-risk, high-reward |

---

## Controls

| Action | Input |
|--------|-------|
| Pitch / Yaw | Mouse or WASD |
| Thrust forward/back | W / S |
| Strafe | Q / E |
| Mining laser | Left click (hold) |
| Boost | Shift |
| Galaxy map | M |
| Cargo / status | Tab |
| Interact / dock | F (when near station) |
| Also support gamepad |
---

## Game State Machine

```
LOADING → MENU → PLAYING ↔ PAUSED
                   ↓
               DOCKED (at station, sub-menu)
                   ↓
               GAMEOVER (fuel = 0, stranded)
```

---

## Save System

- Auto-save on dock
- Single save slot (persistent world)
- Saved: player credits, current ship + upgrades, current system, cargo contents,
  galaxy discovery state, station price history

---

## Audio Design

- Ambient: low drone hum, deep space silence — minimal music
- Mining laser: grinding oscillating tone while active
- Jump: bass-heavy whoosh + brief hyperspace visual
- Docking: mechanical clunk, pressure seal hiss
- Market alerts: subtle chime when a known route price recovers

---

## Visual Direction

- Dark space with distant stars (starfield point cloud)
- Planets: matte sphere meshes with simple normal-mapped surfaces, no atmosphere glow
- Asteroids: low-poly rocky meshes, tumbling slowly
- Ship: angular industrial design, visible exhaust glow
- Stations: brutalist orbital rings, blinking nav lights, slow rotation
- UI: Immersive 2D cockpit. Player can walk around the ship to perform tasks (post-v1).

---

## Minimum Playable Scope (v1)

For the first buildable version, reduce to:

- [ ] 1 starting system (hand-seeded), ~3 asteroid belts, 2 stations
- [ ] 3 ore types: Iron, Nickel, Gold
- [ ] 1 starter ship (Kestrel) with 3 upgradeable slots
- [ ] Basic galaxy map with 10 discoverable systems
- [ ] Fuel management + game over on empty
- [ ] Market price fluctuation (simplified: each sell reduces price by fixed %)
- [ ] Docking corridor (fly-through trigger, no physics)
- [ ] Save/load (localStorage)

Advanced features (post-v1):
- Full procedural galaxy (100+ systems)
- Multiple ships
- Price recovery over time
- Salvage / fuel pods
- Rare ore types requiring upgraded laser
