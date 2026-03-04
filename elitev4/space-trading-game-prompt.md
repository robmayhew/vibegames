# Space Trading Game — Build Prompt

Build a browser-based 3D space trading game using TypeScript compiled to a single JS file, with HTML, CSS, and Three.js loaded via CDN.

## Game Concept

The player is the captain of a spaceship navigating a galaxy of 6 star systems. The goal is to trade goods between systems, earn credits, and use those credits to fully upgrade their ship — unlocking the best ship in the game wins.

## Camera & View

The game is played from a **first-person cockpit perspective**. The camera is the pilot's eyes. All ship status and navigation information is displayed as a **HUD overlay** rendered in HTML/CSS on top of the Three.js canvas.

## Cockpit Frame (3D Geometry)

Render a physical cockpit in the foreground using Three.js geometry that always stays fixed relative to the camera (parented to the camera or rendered in a separate fixed scene):
- Dashboard struts or console edges visible at the bottom of the viewport — thick, weathered metal bars framing the lower screen
- Side panel geometry on the left and right edges — angular instrument housings built from box primitives
- A center console protrusion visible at the bottom-center of the view (a low raised block)
- All cockpit geometry uses dark, desaturated materials with subtle emissive highlights on panel edges (dim amber or green) to match the *Alien* aesthetic
- The cockpit geometry must never clip into the world — it is always rendered on top, either via a second scene rendered last with `autoClear: false` or by setting a high `renderOrder` with depth test disabled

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
  - A ***planet*** - a visible 3D object (sphere) that the **space station** orbits slowly
  - A **space station** — a visible 3D object built from placeholder geometry (box/rectangle and triangle/cone primitives). The station should feel industrial and asymmetric — use at least 10 shapes to give it a modular, utilitarian silhouette.
  - A **warp beacon** — a distinct glowing marker (e.g., a pulsing tetrahedron or diamond shape) positioned further out from the station, which the player must reach to initiate a jump

- There should be dense traffic between the **space station** and the **warp beacon**. Traffic is made up of NPC ships built entirely from placeholder geometry — each ship must use at least 10 box/rectangle and triangle/cone primitives arranged to suggest a distinct silhouette (freighter, shuttle, patrol craft, etc.). Each system should have 6–10 NPC ships active at a time.
- NPC ship behavior:
  - Some ships fly a back-and-forth patrol route between the station and the warp beacon
  - Some ships slowly orbit the station
  - All ships perform basic collision avoidance — they steer away when the player gets within a close proximity radius

## NPC Ship Lighting

Every NPC ship must be properly lit:
- Each ship has a **point light** attached to it (parented to the ship's group) that casts a small pool of colored light onto its own geometry — use a dim cool-white or slightly blue-tinted color
- Ships also carry **running lights**: small emissive spheres (red port, green starboard, white aft) placed on the hull geometry
- The scene's main directional light (the system's "sun") should cast shadows and illuminate ship hulls with harsh directional falloff consistent with the *Alien* aesthetic — no soft ambient fill; MeshStandardMaterial or MeshPhongMaterial required on all ship geometry

## Engine Thrust Effects

Every NPC ship and the player's implied ship display visible engine thrust at their exhaust nozzle(s):
- **Emissive glow sphere:** A small sphere mesh placed at each nozzle position, using an emissive material (sickly yellow-green or blue-white). Pulses in scale and intensity using a sine wave each frame — scale oscillates between 0.8× and 1.2× at ~3 Hz
- **Point light at nozzle:** A `THREE.PointLight` attached at the nozzle, color matching the glow sphere, intensity ~1.5, distance ~20 units. Intensity also pulses in sync with the glow sphere
- Thrust intensity scales with the ship's current speed — at rest or docking the glow dims to ~20% intensity; at full thrust it blooms to 100%
- Player ship thrust (even though the cockpit is first-person) is implied by the nozzle light washing back across the cockpit geometry when accelerating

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
- Fuel is purchased at any docked station and is displayed on the HUD as a numeric value or bar

## Ship Upgrades (4 tiers for each, unlocked with credits)

- **Cargo Hold:** Carry more goods per trip (start: 10 units, max: 50 units)
- **Engine Speed:** Increases flight speed and responsiveness in free flight
- **Fuel Efficiency:** Reduce fuel cost per warp jump
- **Hull Durability:** Increases ship lifespan stat (cosmetic for now, sets up future combat readiness)

## Win Condition

When all 4 upgrade categories are at max tier, display a victory screen congratulating the player. The game ends there — no reset or loop.

## HUD Elements (HTML/CSS overlay on top of the 3D canvas)

- **Top bar:** Current credits, cargo used/max, fuel remaining
- **Center:** Targeting reticle (small crosshair, always visible in flight)
- **Bottom left:** Current system name and docking/warp proximity prompts (`DOCK [F]`, `WARP READY [M]`)
- **Bottom right:** Speed indicator and heading
- **Modal — Station UI:** Trade screen and upgrade shop (shown while docked; replaces HUD)
- **Modal — Star Map:** Full-screen overlay triggered by `M` key; shows 6 systems as nodes with warp cost; click to select destination and confirm jump

## Radar & Contact System

A radar panel is permanently displayed in the **bottom-right corner of the HUD** during free flight. It has two parts rendered side by side:

**Mini-map (2D top-down circle):**
- A circular disc showing a top-down view of contacts within a configurable radius (~500 units)
- Player is always at the center
- Contacts appear as colored blips:
  - **NPC ships** — dim white dots
  - **Space station** — amber square marker
  - **Warp beacon** — pulsing green diamond
  - **Selected/locked target** — bright highlighted blip with a ring around it
- The disc has a subtle sweep line rotating at ~1 RPM for atmosphere (purely cosmetic)
- Styled in the CRT green monochrome aesthetic with a faint grid overlay

**Contact list (text panel beside the mini-map):**
- Lists up to 9 nearest contacts sorted by distance, one per line
- Format: `[N] TYPE  NAME  dist: XXXu` where N is the key number (1–9)
- Contact types: `SHIP`, `STATION`, `BEACON`
- The currently locked target's row is highlighted (bright green text, amber background strip)
- If a contact is out of mini-map range it still appears in the list but is dimmed

## Target Selection (Keyboard)

- Press **keys `1` through `9`** to lock onto the corresponding contact in the contact list
- Locking a target:
  - Highlights the contact's blip on the radar with a ring
  - Displays a **target bracket** (corner-bracket overlay) around the contact's position projected onto the screen if it is in the player's forward view
  - Shows a **target info strip** on the HUD near the reticle: contact name, type, and distance in units
  - If the target is a station, the dock prompt updates to reference it by name
  - If the target is a warp beacon, the warp-ready prompt activates when close enough
- Press the same key again or press **`0`** to deselect/clear the lock
- Target lock persists across frames — distance and screen projection update every frame

## Visual Style

The game should have a moody, industrial, unsettling aesthetic inspired by the *Alien* franchise:
- Dark color palette — deep blacks, cold greys, sickly greens and yellows for warning indicators
- Stars are sparse and dim; space feels empty and threatening
- Lighting is harsh and directional — single-source shadows, no warm ambient fills
- HUD elements use a green or amber phosphor monochrome look (retro CRT terminal feel)
- Station geometry should look weathered and functional, not sleek or futuristic
- Warp effects and energy pulses lean toward sickly yellow-green rather than clean white or blue

## Code Structure

- Typescript compiled into a single file. Code should be modular.
- Use Three.js via CDN: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`
- Organize JS into clear sections: GameState, Economy, Renderer, FlightControls, DockingSystem, WarpSystem, CockpitGeometry, RadarSystem, TargetingSystem, ThrustFX, UI, Events
- No external dependencies beyond Three.js
