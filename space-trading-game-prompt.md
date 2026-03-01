# Space Trading Game — Build Prompt

Build a browser-based 3D space trading game using vanilla HTML, CSS, and JavaScript with Three.js loaded via CDN (no build tools or bundlers).

## Game Concept

The player is the captain of a spaceship navigating a galaxy of 6 star systems. The goal is to trade goods between systems, earn credits, and use those credits to fully upgrade their ship — unlocking the best ship in the game wins.

## 3D Visuals (Three.js)

- Render a 3D starfield galaxy map as the main view
- Star systems are glowing spheres positioned in 3D space, each with a unique color and name
- The player's ship is a visible 3D model (simple geometry is fine) that animates traveling between systems
- Add ambient particle effects (stars, nebula dust) for atmosphere

## Star Systems (generate 6)

- Each system has a name, a visual style (color/size), and a list of tradeable goods
- Each system specializes in producing certain goods cheaply and needing others at a premium
- Example goods: Food, Metals, Technology, Medicine, Fuel Cells, Luxury Goods

## Dynamic Economy

- Each good has a base price that fluctuates based on supply and demand
- When the player buys a good from a system, that system's supply drops and price rises slightly
- When the player sells a good to a system, supply increases and price drops slightly
- Prices slowly recover toward their base value over time (or on each new visit)

## Gameplay Loop

1. Player starts at a home system with a small ship and 500 credits
2. View the star map — click a system to see its current prices and travel cost (in fuel)
3. Buy goods at low prices, travel to another system, sell at higher prices
4. Use profits to upgrade the ship at any station's upgrade shop

## Ship Upgrades (4 tiers for each, unlocked with credits)

- **Cargo Hold:** Carry more goods per trip (start: 10 units, max: 50 units)
- **Engine Speed:** Reduce travel time between systems (visual animation speed)
- **Fuel Efficiency:** Reduce fuel cost per jump
- **Hull Durability:** Increases ship lifespan stat (cosmetic for now, sets up future combat readiness)

## Win Condition

When all 4 upgrade categories are at max tier, display a victory screen congratulating the player.

## UI Panels (HTML/CSS overlay on top of the 3D canvas)

- **Top bar:** Current credits, cargo used/max, fuel remaining
- **Left panel:** Current system info — name, available goods with buy prices
- **Right panel:** Star map legend and travel options
- **Bottom panel:** Ship status — current upgrade levels for all 4 systems
- **Modal:** Upgrade shop, trade screen, and travel confirmation dialogs

## Code Structure

- Single `index.html` file with embedded CSS and JS, or split into `index.html`, `style.css`, `game.js`
- Use Three.js via CDN: `https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`
- Organize JS into clear sections: GameState, Economy, Renderer, UI, Events
- No external dependencies beyond Three.js
