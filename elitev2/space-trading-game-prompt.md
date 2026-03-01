# Space Trading Game — Build Prompt

Build a browser-based 3D space trading game using vanilla HTML, CSS, and JavaScript with Three.js loaded via CDN (no build tools or bundlers).

## Game Concept

The player is the captain of a spaceship navigating a galaxy of 6 star systems. The goal is to trade goods between systems, earn credits, and use those credits to fully upgrade their ship — unlocking the best ship in the game wins.

## Camera & View

The game is played from a **first-person cockpit perspective** — no visible ship geometry. The camera is the pilot's eyes. All ship status and navigation information is displayed as a **HUD overlay** rendered in HTML/CSS on top of the Three.js canvas. There is no physical cockpit frame or dashboard geometry.

## Flight Controls

- **Pointer lock:** Clicking the canvas captures the mouse cursor. Mouse movement controls the ship's heading (pitch and yaw). Press `Escape` to release the cursor.
- **WASD:** `W`/`S` control forward/backward thrust. `A`/`D` strafe left/right.
- **Q/E:** Roll left/right (optional, for feel).
- Flight feel should be arcade-style: the ship responds immediately to input with no momentum drift.
- A small **targeting reticle** is fixed at the center of the screen to give a sense of aim direction.

## 3D Visuals (Three.js)

- Render a 3D starfield as the persistent background (particle system of ~2000 stars)
- Each star system contains:
  - A large glowing star sphere visible in the distance (acts as the system's "sun")
  - A **space station** — a visible 3D object (ring, torus, or modular box geometry) floating in space that the player must fly to and dock with
  - A **warp beacon** — a distinct glowing marker (e.g., a pulsing tetrahedron or diamond shape) positioned further out from the station, which the player must reach to initiate a jump
- No planets, moons, or asteroid fields — keep each system clean and readable

## Star Systems (generate 6)

- Each system has a name, a visual style (star color/size), and a list of tradeable goods
- Each system specializes in producing certain goods cheaply and needing others at a premium
- Example goods: Food, Metals, Technology, Medicine, Fuel Cells, Luxury Goods

## Dynamic Economy

- Each good has a base price that fluctuates based on supply and demand
- When the player buys a good from a system, that system's supply drops and price rises slightly
- When the player sells a good to a system, supply increases and price drops slightly
- Prices slowly recover toward their base value over time (or on each new visit)

## Gameplay Loop

1. Player starts docked at a home station with 500 credits
2. Undock (press `F` or click Undock button) — camera enters free flight in the system
3. Trade goods at the station by docking, then undock and fly to the warp beacon
4. At the warp beacon, open the star map and select a destination system
5. Trigger the warp jump — arrive at the destination system near its warp beacon
6. Fly to the destination station and dock to trade
7. Use profits to upgrade the ship at any docked station

## Docking & Undocking

- The station has a visible **docking port** — a lit ring or aperture on its surface
- To dock: fly toward the docking port and get within docking range (a proximity threshold); a **"DOCK" prompt** appears on the HUD — press `F` to confirm
- On docking, play a brief visual effect (screen flash or fade) and transition to the station UI panel
- To undock: press `F` or click an Undock button in the station UI — camera launches back into free flight in the system
- Takeoff plays a matching brief visual effect (flash/fade out, then fade in to open space)

## Warp Jump

- The **warp beacon** is a glowing, pulsing 3D object visible from anywhere in the system
- When the player enters the beacon's proximity, a **"WARP READY"** indicator appears on the HUD
- Player opens the star map (press `M`) and selects a destination system
- Warp sequence:
  1. A bright energy pulse grows from the center of the screen outward over ~1.5 seconds (screen-space effect using a CSS/canvas overlay)
  2. At peak brightness, **cut instantly** to the destination system
  3. On arrival, a shockwave ripple effect radiates outward from center and fades (~0.5 seconds)
  4. Player spawns near the destination system's warp beacon in free flight
- The warp jump costs fuel; the player cannot warp without sufficient fuel

## Ship Upgrades (4 tiers for each, unlocked with credits)

- **Cargo Hold:** Carry more goods per trip (start: 10 units, max: 50 units)
- **Engine Speed:** Increases flight speed and responsiveness in free flight
- **Fuel Efficiency:** Reduce fuel cost per warp jump
- **Hull Durability:** Increases ship lifespan stat (cosmetic for now, sets up future combat readiness)

## Win Condition

When all 4 upgrade categories are at max tier, display a victory screen congratulating the player.

## HUD Elements (HTML/CSS overlay on top of the 3D canvas)

- **Top bar:** Current credits, cargo used/max, fuel remaining
- **Center:** Targeting reticle (small crosshair, always visible in flight)
- **Bottom left:** Current system name and docking/warp proximity prompts (`DOCK [F]`, `WARP READY [M]`)
- **Bottom right:** Speed indicator and heading
- **Modal — Station UI:** Trade screen and upgrade shop (shown while docked; replaces HUD)
- **Modal — Star Map:** Full-screen overlay triggered by `M` key; shows 6 systems as nodes with warp cost; click to select destination and confirm jump

## Code Structure

- Single `index.html` file with embedded CSS and JS, or split into `index.html`, `style.css`, `game.js`
- Use Three.js via CDN: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`
- Organize JS into clear sections: GameState, Economy, Renderer, FlightControls, DockingSystem, WarpSystem, UI, Events
- No external dependencies beyond Three.js
