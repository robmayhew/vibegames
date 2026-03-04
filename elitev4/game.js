// ============================================================
//  VOIDRUN — Deep Space Trader
//  Single-file ES6 game.js  (no build step)
//  Three.js r128 loaded via CDN in index.html
// ============================================================

'use strict';

// ============================================================
//  SECTION 1 — GAMESTATE
// ============================================================

const GameState = {
  credits: 500,
  fuel: 100,
  maxFuel: 100,
  cargo: [],            // [{ good, quantity, buyPrice }]
  cargoMax: 10,
  upgrades: { cargoHold: 0, engineSpeed: 0, fuelEfficiency: 0, hullDurability: 0 },
  currentSystemIndex: 0,
  docked: false,
  dockedStation: null,
  speed: 0,
  maxSpeed: 80,
  heading: { x: 0, y: 0 },
  lockedTargetIndex: null,
  warpReady: false,
  inWarp: false,
  won: false,
  dockingAvailable: false,
  totalCreditsEarned: 0,
  jumpsCompleted: 0,
};

// Upgrade tier values
const UPGRADE_TIERS = {
  cargoHold:       [10, 20, 35, 50],
  engineSpeed:     [80, 120, 160, 220],
  fuelEfficiency:  [20, 15, 10, 5],
  hullDurability:  [1, 2, 3, 4],
};
const UPGRADE_COSTS = [2000, 5000, 12000, 25000];
const UPGRADE_LABELS = {
  cargoHold:      'Cargo Hold',
  engineSpeed:    'Engine Speed',
  fuelEfficiency: 'Fuel Efficiency',
  hullDurability: 'Hull Durability',
};

function getCargoCount() {
  return GameState.cargo.reduce((s, c) => s + c.quantity, 0);
}

function addMessage(text) {
  const log = document.getElementById('message-log');
  const div = document.createElement('div');
  div.className = 'msg-line';
  div.textContent = '> ' + text;
  log.appendChild(div);
  // fade out after 3s, remove after 4s
  setTimeout(() => div.classList.add('fade'), 3000);
  setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 4000);
  // keep max 4 lines
  while (log.children.length > 4) log.removeChild(log.firstChild);
}

// ============================================================
//  SECTION 2 — ECONOMY
// ============================================================

const ALL_GOODS = ['Food', 'Metals', 'Technology', 'Medicine', 'Fuel Cells', 'Luxury Goods', 'Machinery'];

// Goods base prices (approximate market value)
const BASE_PRICES = {
  'Food':         20,
  'Metals':       40,
  'Technology':  120,
  'Medicine':     80,
  'Fuel Cells':   60,
  'Luxury Goods': 150,
  'Machinery':    90,
};

function makeGoods(specs) {
  // specs: array of [name, supply, demand]
  const map = {};
  ALL_GOODS.forEach(g => {
    map[g] = { name: g, supply: 50, demand: 50, priceOffset: 0 };
  });
  specs.forEach(([name, supply, demand]) => {
    map[name].supply = supply;
    map[name].demand = demand;
  });
  return ALL_GOODS.map(g => map[g]);
}

const Systems = [
  {
    name: 'Arcturus Prime',
    starColor: 0xff3300,
    starColorHex: '#ff3300',
    starSize: 900,
    position: { x: 100, y: 120 },   // star map coords
    fuelPrice: 8,
    goods: makeGoods([
      ['Metals',     80, 20],  // high supply, low demand → cheap
      ['Fuel Cells', 75, 20],
      ['Technology', 15, 80],  // low supply, high demand → expensive
      ['Medicine',   10, 75],
    ]),
  },
  {
    name: 'Vega Station',
    starColor: 0x88bbff,
    starColorHex: '#88bbff',
    starSize: 700,
    position: { x: 350, y: 60 },
    fuelPrice: 12,
    goods: makeGoods([
      ['Technology', 80, 15],
      ['Food',       15, 80],
      ['Metals',     10, 75],
    ]),
  },
  {
    name: "Kepler's Rest",
    starColor: 0xffdd44,
    starColorHex: '#ffdd44',
    starSize: 750,
    position: { x: 580, y: 130 },
    fuelPrice: 10,
    goods: makeGoods([
      ['Food',         80, 20],
      ['Medicine',     75, 20],
      ['Luxury Goods', 10, 80],
    ]),
  },
  {
    name: 'Ironhold',
    starColor: 0xff6600,
    starColorHex: '#ff6600',
    starSize: 600,
    position: { x: 150, y: 300 },
    fuelPrice: 9,
    goods: makeGoods([
      ['Metals',     85, 15],
      ['Machinery',  78, 20],
      ['Technology', 10, 85],
    ]),
  },
  {
    name: 'The Drift',
    starColor: 0xddeeff,
    starColorHex: '#ddeeff',
    starSize: 550,
    position: { x: 420, y: 320 },
    fuelPrice: 15,
    goods: makeGoods([
      ['Luxury Goods', 85, 15],
      ['Food',         10, 80],
      ['Medicine',     12, 75],
    ]),
  },
  {
    name: 'Nexus Core',
    starColor: 0x00ffee,
    starColorHex: '#00ffee',
    starSize: 800,
    position: { x: 600, y: 310 },
    fuelPrice: 14,
    goods: makeGoods([
      ['Technology', 80, 15],
      ['Medicine',   78, 20],
      ['Metals',     10, 85],
      ['Fuel Cells', 12, 80],
    ]),
  },
];

function getPrice(systemIdx, goodName) {
  const sys = Systems[systemIdx];
  const good = sys.goods.find(g => g.name === goodName);
  const base = BASE_PRICES[goodName];
  // supply/demand offset: high supply → cheap, high demand → expensive
  const supplyFactor  = (50 - good.supply)  / 50; // range -1 to +1
  const demandFactor  = (good.demand - 50)  / 50; // range -1 to +1
  const offset = (supplyFactor + demandFactor) * base * 0.4 + good.priceOffset;
  return Math.max(1, Math.round(base + offset));
}

function buyGood(systemIdx, goodName, qty) {
  const price = getPrice(systemIdx, goodName);
  const total = price * qty;
  if (GameState.credits < total) { addMessage('Insufficient credits.'); return false; }
  const cargoCount = getCargoCount();
  if (cargoCount + qty > GameState.cargoMax) { addMessage('Cargo hold full.'); return false; }

  GameState.credits -= total;
  // adjust supply/demand
  const good = Systems[systemIdx].goods.find(g => g.name === goodName);
  good.supply = Math.max(0, good.supply - qty * 2);
  good.priceOffset += qty * 1.5;

  const existing = GameState.cargo.find(c => c.good === goodName);
  if (existing) {
    // weighted average buy price
    const totalQty = existing.quantity + qty;
    existing.buyPrice = Math.round((existing.buyPrice * existing.quantity + price * qty) / totalQty);
    existing.quantity = totalQty;
  } else {
    GameState.cargo.push({ good: goodName, quantity: qty, buyPrice: price });
  }
  addMessage(`Bought ${qty}x ${goodName} for ${total} CR`);
  return true;
}

function sellGood(systemIdx, goodName, qty) {
  const cargoItem = GameState.cargo.find(c => c.good === goodName);
  if (!cargoItem || cargoItem.quantity < qty) { addMessage('No cargo to sell.'); return false; }

  const price = getPrice(systemIdx, goodName);
  const total = price * qty;
  const profit = total - cargoItem.buyPrice * qty;

  GameState.credits += total;
  GameState.totalCreditsEarned += Math.max(0, profit);

  // check win condition: 50000 credits
  if (GameState.credits >= 50000 && !GameState.won) triggerVictory();

  // adjust supply/demand
  const good = Systems[systemIdx].goods.find(g => g.name === goodName);
  good.supply = Math.min(100, good.supply + qty * 2);
  good.priceOffset -= qty * 1.5;

  cargoItem.quantity -= qty;
  if (cargoItem.quantity <= 0) {
    GameState.cargo = GameState.cargo.filter(c => c.good !== goodName);
  }
  addMessage(`Sold ${qty}x ${goodName} for ${total} CR (${profit >= 0 ? '+' : ''}${profit})`);
  return true;
}

function recoverPrices(systemIdx) {
  Systems[systemIdx].goods.forEach(g => {
    // recover supply/demand toward 50
    if (g.supply < 50) g.supply = Math.min(50, g.supply + 2);
    if (g.supply > 50) g.supply = Math.max(50, g.supply - 2);
    if (g.demand < 50) g.demand = Math.min(50, g.demand + 2);
    if (g.demand > 50) g.demand = Math.max(50, g.demand - 2);
    g.priceOffset *= 0.9;
  });
}

function getFuelCost() {
  const tier = GameState.upgrades.fuelEfficiency;
  return UPGRADE_TIERS.fuelEfficiency[tier];
}

// ============================================================
//  SECTION 3 — RENDERER
// ============================================================

const canvas = document.getElementById('canvas');
let renderer, scene, cockpitScene, camera;
let starField;

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.autoClear = false;

  // World scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.000012);

  // Cockpit scene (rendered on top)
  cockpitScene = new THREE.Scene();

  // Camera
  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 50000);
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 0, 0);
  scene.add(camera);
  cockpitScene.add(camera);

  // Lighting — world scene
  const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
  dirLight.position.set(1, 1, -1).normalize();
  scene.add(dirLight);
  const ambLight = new THREE.AmbientLight(0x050505, 1);
  scene.add(ambLight);

  // Cockpit lighting
  const cockpitAmbient = new THREE.AmbientLight(0x0a150a, 1);
  cockpitScene.add(cockpitAmbient);

  buildStarField();

  window.addEventListener('resize', onResize);
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function buildStarField() {
  const count = 2000;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi   = Math.acos(2 * Math.random() - 1);
    const r     = 15000 + Math.random() * 5000;
    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ size: 1.5, color: 0x334433, sizeAttenuation: true });
  starField = new THREE.Points(geo, mat);
  scene.add(starField);
}

// ============================================================
//  System scene objects — pre-built, visibility toggled
// ============================================================

const systemObjects = [];  // one entry per system index

function buildAllSystems() {
  for (let i = 0; i < Systems.length; i++) {
    systemObjects[i] = buildSystemObjects(i);
  }
  // Show only current system
  setSystemVisible(GameState.currentSystemIndex);
}

function buildSystemObjects(idx) {
  const sys = Systems[idx];
  const group = new THREE.Group();
  group.name = 'system_' + idx;
  scene.add(group);

  // ── Sun ──
  const sunGeo = new THREE.SphereGeometry(sys.starSize, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: sys.starColor });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(0, 0, -10000);
  // glow sprite
  const glowGeo = new THREE.SphereGeometry(sys.starSize * 1.4, 16, 16);
  const glowMat = new THREE.MeshBasicMaterial({ color: sys.starColor, transparent: true, opacity: 0.18, side: THREE.BackSide });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.position.copy(sun.position);
  group.add(sun);
  group.add(glow);
  // Sun light
  const sunLight = new THREE.PointLight(sys.starColor, 1.2, 30000);
  sunLight.position.copy(sun.position);
  group.add(sunLight);

  // ── Planet ──
  const planetRadius = 180 + Math.random() * 60;
  const planetGeo = new THREE.SphereGeometry(planetRadius, 24, 24);
  const hue = (idx * 60) % 360;
  const planetColor = new THREE.Color(`hsl(${hue}, 40%, 25%)`);
  const planetMat = new THREE.MeshStandardMaterial({ color: planetColor, roughness: 0.9, metalness: 0.1 });
  const planet = new THREE.Mesh(planetGeo, planetMat);
  // orbit params stored
  planet.userData.orbitRadius = 3000 + idx * 400;
  planet.userData.orbitAngle = (idx / 6) * Math.PI * 2;
  planet.userData.orbitSpeed = 0.05 + idx * 0.01;
  planet.userData.orbitCenter = sun.position.clone();
  planet.position.set(
    sun.position.x + planet.userData.orbitRadius,
    sun.position.y + 200,
    sun.position.z
  );
  group.add(planet);

  // ── Space Station ──
  const station = buildStation(idx);
  station.position.set(0, 0, -2000);
  group.add(station);

  // ── Warp Beacon ──
  const beacon = buildBeacon();
  beacon.position.set(2000, 300, -3000);
  group.add(beacon);

  // ── NPC ships ──
  const npcShips = [];
  const shipTypes = ['freighter', 'shuttle', 'patrol'];
  for (let j = 0; j < 8; j++) {
    const type = shipTypes[j % 3];
    const ship = buildNPCShip(type);
    const behavior = j < 4 ? 'patrol' : 'orbit';
    const angle = (j / 8) * Math.PI * 2;
    const r = 400 + Math.random() * 300;
    ship.group.position.set(Math.cos(angle) * r, (Math.random() - 0.5) * 200, Math.sin(angle) * r - 2000);
    group.add(ship.group);

    const shipObj = {
      group: ship.group,
      type,
      behavior,
      thrustFX: ship.thrustFX,
      speed: 30 + Math.random() * 20,
      patrolTarget: new THREE.Vector3(0, 0, -2000), // station
      patrolDir: 1,
      orbitAngle: angle,
      orbitRadius: 300 + Math.random() * 200,
      orbitSpeed: 0.3 + Math.random() * 0.3,
      avoidVelocity: new THREE.Vector3(),
    };
    npcShips.push(shipObj);
  }

  return { group, sun, glow, planet, station, beacon, npcShips };
}

function setSystemVisible(idx) {
  for (let i = 0; i < systemObjects.length; i++) {
    if (systemObjects[i]) {
      systemObjects[i].group.visible = (i === idx);
    }
  }
}

// ── Space Station builder ──
function buildStation(idx) {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1e1a, roughness: 0.85, metalness: 0.6 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x0f1f0f, roughness: 0.9, metalness: 0.4 });
  const emGreen = new THREE.MeshBasicMaterial({ color: 0x33ff44 });
  const emAmber = new THREE.MeshBasicMaterial({ color: 0xffaa22 });

  // Main body — asymmetric industrial
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 80), dark.clone());
  group.add(mainBody);

  const wing1 = new THREE.Mesh(new THREE.BoxGeometry(80, 8, 20), dark.clone());
  wing1.position.set(0, 8, 10);
  wing1.rotation.z = 0.15;
  group.add(wing1);

  const wing2 = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 18), panel.clone());
  wing2.position.set(0, -7, -5);
  wing2.rotation.z = -0.1;
  group.add(wing2);

  // Docking ring (torus)
  const ringGeo = new THREE.TorusGeometry(18, 2, 8, 32);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x336633, emissive: 0x114411, roughness: 0.5, metalness: 0.8 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0, 45);
  group.add(ring);

  // Ring glow
  const ringGlowGeo = new THREE.TorusGeometry(18, 3, 8, 32);
  const ringGlowMat = new THREE.MeshBasicMaterial({ color: 0x22ff44, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const ringGlow = new THREE.Mesh(ringGlowGeo, ringGlowMat);
  ringGlow.rotation.x = Math.PI / 2;
  ringGlow.position.copy(ring.position);
  group.add(ringGlow);

  // Antenna array
  const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 6), dark.clone());
  ant1.position.set(0, 22, -10);
  group.add(ant1);
  const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 20, 6), dark.clone());
  ant2.position.set(10, 22, -5);
  ant2.rotation.z = 0.3;
  group.add(ant2);

  // Dish
  const dishGeo = new THREE.SphereGeometry(8, 8, 8, 0, Math.PI);
  const dish = new THREE.Mesh(dishGeo, dark.clone());
  dish.position.set(-15, 18, 0);
  dish.rotation.x = -Math.PI / 4;
  group.add(dish);

  // Cargo pods
  const pod1 = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 35), panel.clone());
  pod1.position.set(38, 0, 0);
  group.add(pod1);
  const pod2 = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 35), panel.clone());
  pod2.position.set(-38, 0, 0);
  group.add(pod2);

  // Engine blocks
  const eng = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 15), dark.clone());
  eng.position.set(0, 0, -47);
  group.add(eng);
  const nozzle1 = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 10, 8), dark.clone());
  nozzle1.rotation.x = Math.PI / 2;
  nozzle1.position.set(10, 0, -55);
  group.add(nozzle1);
  const nozzle2 = nozzle1.clone();
  nozzle2.position.set(-10, 0, -55);
  group.add(nozzle2);

  // Nav lights (indicator dots)
  const lightGeo = new THREE.SphereGeometry(1.5, 6, 6);
  const redLight = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0xff2200 }));
  redLight.position.set(42, 0, 0);
  group.add(redLight);
  const greenLight = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0x22ff44 }));
  greenLight.position.set(-42, 0, 0);
  group.add(greenLight);

  // Station point lights
  const stLight = new THREE.PointLight(0x22ff44, 0.8, 600);
  stLight.position.set(0, 0, 45);
  group.add(stLight);

  // Indicator squares on hull
  for (let k = 0; k < 6; k++) {
    const indGeo = new THREE.BoxGeometry(2, 2, 0.5);
    const indMat = k % 2 === 0 ? emGreen.clone() : emAmber.clone();
    const ind = new THREE.Mesh(indGeo, indMat);
    ind.position.set(-25 + k * 10, 15.5, 20 - k * 5);
    group.add(ind);
  }

  // Store reference to ring glow for animation
  group.userData.ringGlow = ringGlow;
  group.userData.ringGlowMat = ringGlowMat;

  return group;
}

// ── Warp beacon builder ──
function buildBeacon() {
  const group = new THREE.Group();

  const geo = new THREE.TetrahedronGeometry(15, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0x88ff22, wireframe: false });
  const beacon = new THREE.Mesh(geo, mat);
  group.add(beacon);

  const glowMat = new THREE.MeshBasicMaterial({ color: 0xaaffaa, transparent: true, opacity: 0.25, side: THREE.BackSide });
  const glowGeo = new THREE.TetrahedronGeometry(22, 0);
  const beaconGlow = new THREE.Mesh(glowGeo, glowMat);
  group.add(beaconGlow);

  const bLight = new THREE.PointLight(0x88ff22, 1.5, 400);
  group.add(bLight);

  // Ring around beacon
  const ringGeo = new THREE.TorusGeometry(25, 1, 6, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x44ff44, transparent: true, opacity: 0.5 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  group.userData.innerMesh = beacon;
  group.userData.glowMesh = beaconGlow;

  return group;
}

// ============================================================
//  SECTION 4 — COCKPIT GEOMETRY
// ============================================================

let cockpitGroup;

function buildCockpit() {
  cockpitGroup = new THREE.Group();

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111511,
    roughness: 0.9,
    metalness: 0.3,
    emissive: new THREE.Color(0x0a1a05),
    emissiveIntensity: 0.3,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1a2a10,
    roughness: 0.8,
    metalness: 0.5,
    emissive: new THREE.Color(0x112206),
    emissiveIntensity: 0.5,
  });
  const emMat = new THREE.MeshBasicMaterial({ color: 0x88ff44, transparent: true, opacity: 0.8 });
  const emAmber = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0.7 });

  // ── Bottom bar ──
  const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(5, 0.35, 0.3), darkMat.clone());
  bottomBar.position.set(0, -0.82, -1.8);
  cockpitGroup.add(bottomBar);

  // ── Left strut ──
  const leftStrut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.25), darkMat.clone());
  leftStrut.position.set(-1.55, -0.1, -1.8);
  leftStrut.rotation.z = 0.12;
  cockpitGroup.add(leftStrut);

  // ── Right strut ──
  const rightStrut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.25), darkMat.clone());
  rightStrut.position.set(1.55, -0.1, -1.8);
  rightStrut.rotation.z = -0.12;
  cockpitGroup.add(rightStrut);

  // ── Overhead bar ──
  const overheadBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.22), darkMat.clone());
  overheadBar.position.set(0, 0.92, -1.85);
  cockpitGroup.add(overheadBar);

  // ── Center console ──
  const console1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.4), darkMat.clone());
  console1.position.set(0, -0.78, -1.6);
  cockpitGroup.add(console1);

  // ── Left instrument panel ──
  const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.12), darkMat.clone());
  leftPanel.position.set(-1.3, -0.5, -1.75);
  leftPanel.rotation.y = 0.3;
  cockpitGroup.add(leftPanel);

  // Indicator lights on left panel
  for (let i = 0; i < 4; i++) {
    const indGeo = new THREE.BoxGeometry(0.04, 0.04, 0.02);
    const indMat = (i % 2 === 0) ? emMat.clone() : emAmber.clone();
    const ind = new THREE.Mesh(indGeo, indMat);
    ind.position.set(-1.18 + (i % 2) * 0.08, -0.38 + Math.floor(i / 2) * (-0.1), -1.7);
    ind.rotation.y = 0.3;
    cockpitGroup.add(ind);
  }

  // ── Right instrument panel ──
  const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.12), darkMat.clone());
  rightPanel.position.set(1.3, -0.5, -1.75);
  rightPanel.rotation.y = -0.3;
  cockpitGroup.add(rightPanel);

  for (let i = 0; i < 4; i++) {
    const indGeo = new THREE.BoxGeometry(0.04, 0.04, 0.02);
    const indMat = (i % 2 === 0) ? emAmber.clone() : emMat.clone();
    const ind = new THREE.Mesh(indGeo, indMat);
    ind.position.set(1.18 - (i % 2) * 0.08, -0.38 + Math.floor(i / 2) * (-0.1), -1.7);
    ind.rotation.y = -0.3;
    cockpitGroup.add(ind);
  }

  // ── Trim strips (emissive edge lines) ──
  const trimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.6, 0.04), trimMat.clone());
  trimLeft.position.set(-1.46, -0.1, -1.78);
  cockpitGroup.add(trimLeft);

  const trimRight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.6, 0.04), trimMat.clone());
  trimRight.position.set(1.46, -0.1, -1.78);
  cockpitGroup.add(trimRight);

  const trimBottom = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.02, 0.04), trimMat.clone());
  trimBottom.position.set(0, -0.74, -1.78);
  cockpitGroup.add(trimBottom);

  // Parent cockpit group to camera so it's always fixed in view
  camera.add(cockpitGroup);
  cockpitGroup.position.set(0, 0, 0);

  // Player thrust light
  cockpitThrustLight = new THREE.PointLight(0x88ff44, 0, 8);
  cockpitThrustLight.position.set(0, -0.5, 0.5);
  camera.add(cockpitThrustLight);
}

let cockpitThrustLight;

// ============================================================
//  SECTION 5 — NPC SHIPS
// ============================================================

function buildNPCShip(type) {
  const group = new THREE.Group();
  const thrustFX = [];

  const hullMat = () => new THREE.MeshStandardMaterial({
    color: 0x1a1f1a,
    roughness: 0.8,
    metalness: 0.7,
  });
  const darkMat = () => new THREE.MeshStandardMaterial({
    color: 0x0f1510,
    roughness: 0.9,
    metalness: 0.4,
  });

  if (type === 'freighter') {
    // Main hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 18), hullMat());
    group.add(hull);
    // Cargo pods
    const pod1 = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 12), hullMat());
    pod1.position.set(6, 0, 1);
    group.add(pod1);
    const pod2 = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 12), hullMat());
    pod2.position.set(-6, 0, 1);
    group.add(pod2);
    // Sensor boom
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 10, 6), darkMat());
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0, -14);
    group.add(boom);
    // Rear engine block
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 5), darkMat());
    engBlock.position.set(0, 0, 11);
    group.add(engBlock);
    // Engine nacelles
    const nac1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 6, 8), hullMat());
    nac1.rotation.x = Math.PI / 2;
    nac1.position.set(5, 0, 13);
    group.add(nac1);
    const nac2 = nac1.clone();
    nac2.position.set(-5, 0, 13);
    group.add(nac2);
    // Dorsal fin
    const fin = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5, 4), hullMat());
    fin.position.set(0, 4, 2);
    group.add(fin);
    // Nav lights
    addNavLights(group);
    // Extra details
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 3), darkMat());
    sensor.position.set(0, 3, -4);
    group.add(sensor);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 3), darkMat());
    bridge.position.set(0, 3.2, -5);
    group.add(bridge);
    // Thrust FX
    thrustFX.push(...addThrustFX(group, [new THREE.Vector3(5,0,16), new THREE.Vector3(-5,0,16)]));

  } else if (type === 'shuttle') {
    // Sleek wedge hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(6, 2.5, 12), hullMat());
    group.add(hull);
    // Wings
    const wing1 = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 5), hullMat());
    wing1.position.set(5, -0.5, 1);
    wing1.rotation.z = -0.25;
    group.add(wing1);
    const wing2 = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 5), hullMat());
    wing2.position.set(-5, -0.5, 1);
    wing2.rotation.z = 0.25;
    group.add(wing2);
    // Nose cone
    const nose = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 6), darkMat());
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0, -8.5);
    group.add(nose);
    // Cockpit blister
    const blister = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), darkMat());
    blister.position.set(0, 1.6, -4);
    group.add(blister);
    // Engine pod
    const engPod = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2, 4, 8), hullMat());
    engPod.rotation.x = Math.PI / 2;
    engPod.position.set(0, 0, 7);
    group.add(engPod);
    addNavLights(group);
    // Extra detail
    const vane1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2, 3), darkMat());
    vane1.position.set(0, 1.5, 3);
    group.add(vane1);
    thrustFX.push(...addThrustFX(group, [new THREE.Vector3(0,0,9)]));

  } else { // patrol
    // Narrow hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 14), hullMat());
    group.add(hull);
    // Forward guns
    const gun1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 10, 6), darkMat());
    gun1.rotation.x = Math.PI / 2;
    gun1.position.set(2, 0, -10);
    group.add(gun1);
    const gun2 = gun1.clone();
    gun2.position.set(-2, 0, -10);
    group.add(gun2);
    // Side fins
    const fin1 = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 4), hullMat());
    fin1.position.set(4, 0, 1);
    fin1.rotation.z = 0.4;
    group.add(fin1);
    const fin2 = new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 4), hullMat());
    fin2.position.set(-4, 0, 1);
    fin2.rotation.z = -0.4;
    group.add(fin2);
    // Sensor dish
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 8, 0, Math.PI), darkMat());
    dish.position.set(0, 2, -2);
    group.add(dish);
    // Engine exhausts
    const exh1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 3, 8), hullMat());
    exh1.rotation.x = Math.PI / 2;
    exh1.position.set(1.2, 0, 8);
    group.add(exh1);
    const exh2 = exh1.clone();
    exh2.position.set(-1.2, 0, 8);
    group.add(exh2);
    addNavLights(group);
    // Bridge
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 3), darkMat());
    bridge.position.set(0, 1.5, -3);
    group.add(bridge);
    thrustFX.push(...addThrustFX(group, [new THREE.Vector3(1.2,0,10), new THREE.Vector3(-1.2,0,10)]));
  }

  // Point light at center
  const shipLight = new THREE.PointLight(0xaaccff, 0.4, 80);
  shipLight.position.set(0, 0, 0);
  group.add(shipLight);

  return { group, thrustFX };
}

function addNavLights(group) {
  const geo = new THREE.SphereGeometry(0.5, 4, 4);
  const red = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff2200 }));
  red.position.set(7, 0, 0);
  group.add(red);
  const green = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: 0x22ff44 }));
  green.position.set(-7, 0, 0);
  group.add(green);
  const white = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  white.position.set(0, 0, 8);
  group.add(white);
}

function addThrustFX(group, positions) {
  const effects = [];
  positions.forEach(pos => {
    const sphereGeo = new THREE.SphereGeometry(1.5, 6, 6);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0x88ff44, transparent: true, opacity: 0.8 });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    sphere.position.copy(pos);
    group.add(sphere);

    const light = new THREE.PointLight(0x88ff44, 1.5, 20);
    light.position.copy(pos);
    group.add(light);

    effects.push({ sphere, light, baseIntensity: 1.5, mat: sphereMat });
  });
  return effects;
}

// NPC update
const _tmpVec = new THREE.Vector3();
const _avoidVec = new THREE.Vector3();

function updateNPCShips(delta, playerPos) {
  const sysObj = systemObjects[GameState.currentSystemIndex];
  if (!sysObj) return;

  const stationPos = sysObj.station.position.clone();
  const beaconPos  = sysObj.beacon.position.clone();

  sysObj.npcShips.forEach((ship, idx) => {
    if (!ship.group.parent) return;

    // Avoidance: repulse if player too close
    _avoidVec.set(0,0,0);
    const dPlayer = ship.group.position.distanceTo(playerPos);
    if (dPlayer < 80) {
      _avoidVec.subVectors(ship.group.position, playerPos).normalize().multiplyScalar((80 - dPlayer) / 80 * 20);
    }

    if (ship.behavior === 'patrol') {
      // Alternate between station and beacon
      const target = ship.patrolDir === 1 ? beaconPos : stationPos;
      _tmpVec.subVectors(target, ship.group.position);
      const dist = _tmpVec.length();
      if (dist < 50) {
        ship.patrolDir *= -1;
      } else {
        _tmpVec.normalize().multiplyScalar(ship.speed * delta);
        ship.group.position.add(_tmpVec);
      }
      // Face direction
      if (dist > 1) {
        ship.group.lookAt(target);
        ship.group.rotation.y += Math.PI; // ships face forward
      }
    } else {
      // orbit
      ship.orbitAngle += ship.orbitSpeed * delta;
      const ox = stationPos.x + Math.cos(ship.orbitAngle) * ship.orbitRadius;
      const oz = stationPos.z + Math.sin(ship.orbitAngle) * ship.orbitRadius;
      ship.group.position.set(ox, ship.group.position.y, oz);
      // face tangent
      const tangentX = -Math.sin(ship.orbitAngle);
      const tangentZ =  Math.cos(ship.orbitAngle);
      ship.group.lookAt(
        ship.group.position.x + tangentX,
        ship.group.position.y,
        ship.group.position.z + tangentZ
      );
      ship.group.rotation.y += Math.PI;
    }

    // Apply avoidance
    ship.group.position.add(_avoidVec.multiplyScalar(delta));
  });
}

// ============================================================
//  SECTION 6 — FLIGHT CONTROLS
// ============================================================

const keys = { w: false, s: false, a: false, d: false, q: false, e: false, f: false, m: false };
let mouseDX = 0, mouseDY = 0;
let pitchAngle = 0, yawAngle = 0, rollAngle = 0;
let pointerLocked = false;

function initFlightControls() {
  canvas.addEventListener('click', () => {
    if (!GameState.docked && !GameState.inWarp) {
      canvas.requestPointerLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    pointerLocked = (document.pointerLockElement === canvas);
  });

  document.addEventListener('mousemove', e => {
    if (!pointerLocked) return;
    mouseDX += e.movementX;
    mouseDY += e.movementY;
  });

  document.addEventListener('keydown', e => {
    handleKeyDown(e);
  });
  document.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (k in keys) keys[k] = false;
  });
}

function handleKeyDown(e) {
  const k = e.key.toLowerCase();
  if (k in keys) keys[k] = true;

  // Targeting (1-9, 0) — only when not in modal
  if (!GameState.docked && !starmapOpen) {
    if (e.key >= '1' && e.key <= '9') {
      const idx = parseInt(e.key) - 1;
      if (idx < currentContacts.length) {
        if (GameState.lockedTargetIndex === idx) {
          GameState.lockedTargetIndex = null;
          addMessage('Target lock cleared.');
        } else {
          GameState.lockedTargetIndex = idx;
          addMessage(`Target locked: ${currentContacts[idx].label}`);
        }
      }
    }
    if (e.key === '0') {
      GameState.lockedTargetIndex = null;
      addMessage('Target lock cleared.');
    }
  }

  // Docking
  if (k === 'f' && GameState.dockingAvailable && !GameState.docked && !GameState.inWarp) {
    dock();
  }

  // Starmap
  if (k === 'm' && !GameState.docked && !GameState.inWarp) {
    toggleStarmap();
  }

  // Close starmap with Escape
  if (e.key === 'Escape' && starmapOpen) {
    closeStarmap();
  }
}

function updateFlight(delta) {
  if (GameState.docked) return;

  // Apply mouse look
  yawAngle   -= mouseDX * 0.002;
  pitchAngle -= mouseDY * 0.002;
  pitchAngle = Math.max(-Math.PI * 0.44, Math.min(Math.PI * 0.44, pitchAngle));

  // Roll
  if (keys.q) rollAngle += 0.6 * delta;
  if (keys.e) rollAngle -= 0.6 * delta;
  rollAngle *= Math.pow(0.92, delta * 60); // dampen roll

  camera.rotation.order = 'YXZ';
  camera.rotation.y = yawAngle;
  camera.rotation.x = pitchAngle;
  camera.rotation.z = rollAngle;

  mouseDX = 0;
  mouseDY = 0;

  // Speed control
  const maxSpeed = UPGRADE_TIERS.engineSpeed[GameState.upgrades.engineSpeed];
  if (keys.w) {
    GameState.speed = Math.min(maxSpeed, GameState.speed + 60 * delta);
  } else if (keys.s) {
    GameState.speed = Math.max(-maxSpeed * 0.3, GameState.speed - 80 * delta);
  } else {
    // Decelerate toward 0
    if (Math.abs(GameState.speed) < 2) {
      GameState.speed = 0;
    } else {
      GameState.speed -= Math.sign(GameState.speed) * 40 * delta;
    }
  }
  GameState.maxSpeed = maxSpeed;

  // Get forward vector from camera
  const forward = new THREE.Vector3(0, 0, -1);
  forward.applyQuaternion(camera.quaternion);

  const right = new THREE.Vector3(1, 0, 0);
  right.applyQuaternion(camera.quaternion);

  // Move
  camera.position.addScaledVector(forward, GameState.speed * delta);

  // Strafe (a/d) — at 20% of speed
  if (keys.a) camera.position.addScaledVector(right, -30 * delta);
  if (keys.d) camera.position.addScaledVector(right,  30 * delta);
}

// ============================================================
//  SECTION 7 — DOCKING SYSTEM
// ============================================================

function updateDockingProximity() {
  const sysObj = systemObjects[GameState.currentSystemIndex];
  if (!sysObj || GameState.docked) return;

  const stationDist = camera.position.distanceTo(sysObj.station.position);
  const beaconDist  = camera.position.distanceTo(sysObj.beacon.position);

  const dockPrompt = document.getElementById('prompt-dock');
  const warpPrompt = document.getElementById('prompt-warp');

  GameState.dockingAvailable = stationDist < 120;
  GameState.warpReady        = beaconDist < 150;

  dockPrompt.classList.toggle('visible', GameState.dockingAvailable);
  warpPrompt.classList.toggle('visible', true); // always show for map access
}

function dock() {
  if (GameState.docked || GameState.inWarp) return;
  GameState.docked = true;
  GameState.speed = 0;

  // Release pointer lock
  if (document.pointerLockElement === canvas) document.exitPointerLock();

  flashOverlay(0.4, () => {
    const sys = Systems[GameState.currentSystemIndex];
    GameState.dockedStation = sys.name;
    addMessage(`Docked at ${sys.name}`);
    recoverPrices(GameState.currentSystemIndex);
    showStationModal();
  });
}

function undock() {
  hideStationModal();
  flashOverlay(0.3, () => {
    GameState.docked = false;
    GameState.dockedStation = null;
    // Move slightly away from station to avoid immediate re-dock
    const sysObj = systemObjects[GameState.currentSystemIndex];
    const stationPos = sysObj.station.position;
    const dir = camera.position.clone().sub(stationPos).normalize();
    if (dir.length() < 0.1) dir.set(0, 0, -1);
    camera.position.copy(stationPos).addScaledVector(dir, 130);
    addMessage('Undocked. Safe travels.');
  });
}

// ============================================================
//  SECTION 8 — WARP SYSTEM
// ============================================================

let starmapOpen = false;
let starmapDestinationIndex = null;

function toggleStarmap() {
  if (starmapOpen) {
    closeStarmap();
  } else {
    openStarmap();
  }
}

function openStarmap() {
  starmapOpen = true;
  starmapDestinationIndex = null;
  const modal = document.getElementById('starmap-modal');
  modal.classList.add('open');
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  renderStarmap();
  document.getElementById('starmap-jump-btn').disabled = true;
  document.getElementById('starmap-info').textContent = 'SELECT DESTINATION';
}

function closeStarmap() {
  starmapOpen = false;
  starmapDestinationIndex = null;
  document.getElementById('starmap-modal').classList.remove('open');
}

function renderStarmap() {
  const svg = document.getElementById('starmap-svg');
  svg.innerHTML = '';
  const W = 700, H = 420;

  // Draw connection lines between all systems
  for (let i = 0; i < Systems.length; i++) {
    for (let j = i + 1; j < Systems.length; j++) {
      const a = Systems[i].position;
      const b = Systems[j].position;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
      line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
      line.setAttribute('stroke', '#113311');
      line.setAttribute('stroke-width', '1');
      line.setAttribute('stroke-dasharray', '4 6');
      svg.appendChild(line);
    }
  }

  // Draw system nodes
  Systems.forEach((sys, idx) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'starmap-node');
    g.setAttribute('transform', `translate(${sys.position.x}, ${sys.position.y})`);
    g.style.cursor = 'pointer';

    const isCurrent = (idx === GameState.currentSystemIndex);
    const isSelected = (idx === starmapDestinationIndex);

    // Outer glow
    const glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    glow.setAttribute('r', '18');
    glow.setAttribute('fill', isCurrent ? 'rgba(255,170,34,0.12)' : 'rgba(68,255,68,0.06)');
    g.appendChild(glow);

    // Main circle
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('r', '11');
    circle.setAttribute('fill', isCurrent ? '#332200' : '#001800');
    circle.setAttribute('stroke', isCurrent ? '#ffaa22' : (isSelected ? '#44ff44' : '#224411'));
    circle.setAttribute('stroke-width', isCurrent ? '2' : (isSelected ? '2' : '1'));
    g.appendChild(circle);

    // Inner dot (star color)
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '5');
    dot.setAttribute('fill', sys.starColorHex);
    dot.setAttribute('opacity', '0.85');
    g.appendChild(dot);

    // System name
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('y', '-18');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-family', 'Courier New');
    label.setAttribute('font-size', '11');
    label.setAttribute('fill', isCurrent ? '#ffcc66' : (isSelected ? '#88ff44' : '#557744'));
    label.setAttribute('letter-spacing', '1');
    label.textContent = sys.name.toUpperCase();
    g.appendChild(label);

    // Fuel cost
    const fuelLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    fuelLabel.setAttribute('y', '26');
    fuelLabel.setAttribute('text-anchor', 'middle');
    fuelLabel.setAttribute('font-family', 'Courier New');
    fuelLabel.setAttribute('font-size', '9');
    fuelLabel.setAttribute('fill', '#336633');
    fuelLabel.setAttribute('letter-spacing', '1');
    const fuelCost = getFuelCost();
    fuelLabel.textContent = isCurrent ? '[ HERE ]' : `FUEL: ${fuelCost}`;
    g.appendChild(fuelLabel);

    if (!isCurrent) {
      g.addEventListener('click', () => selectStarmapDestination(idx));
    }

    svg.appendChild(g);
  });
}

function selectStarmapDestination(idx) {
  starmapDestinationIndex = idx;
  const fuelCost = getFuelCost();
  const canJump = GameState.fuel >= fuelCost;

  document.getElementById('starmap-jump-btn').disabled = !canJump;
  document.getElementById('starmap-info').textContent =
    `DEST: ${Systems[idx].name.toUpperCase()}  —  FUEL REQ: ${fuelCost}u  ${canJump ? '' : '[ INSUFFICIENT FUEL ]'}`;

  renderStarmap(); // re-render with new selection
}

document.getElementById('starmap-jump-btn').addEventListener('click', () => {
  if (starmapDestinationIndex !== null) {
    closeStarmap();
    warp(starmapDestinationIndex);
  }
});

document.getElementById('starmap-close-btn').addEventListener('click', closeStarmap);

function warp(destinationIndex) {
  if (GameState.inWarp) return;
  const fuelCost = getFuelCost();
  if (GameState.fuel < fuelCost) {
    addMessage('Insufficient fuel for jump.');
    return;
  }

  GameState.inWarp = true;
  GameState.fuel -= fuelCost;
  GameState.jumpsCompleted++;

  // Flash in
  const flashEl = document.getElementById('flash-overlay');
  flashEl.style.transition = 'opacity 1.2s ease-in';
  flashEl.style.opacity = '1';

  setTimeout(() => {
    // Switch system
    GameState.currentSystemIndex = destinationIndex;
    setSystemVisible(destinationIndex);
    recoverPrices(destinationIndex);
    GameState.lockedTargetIndex = null;

    // Move camera to near beacon
    const sysObj = systemObjects[destinationIndex];
    const beaconPos = sysObj.beacon.position;
    camera.position.set(beaconPos.x - 200, beaconPos.y, beaconPos.z + 100);

    updateSystemNameDisplay();
    addMessage(`Arrived: ${Systems[destinationIndex].name}`);

    // Flash out
    flashEl.classList.add('ripple');
    flashEl.style.transition = 'none';
    setTimeout(() => {
      flashEl.style.opacity = '0';
      flashEl.classList.remove('ripple');
      GameState.inWarp = false;
      GameState.warpReady = false;
    }, 700);
  }, 1200);
}

// ============================================================
//  SECTION 9 — RADAR SYSTEM
// ============================================================

let currentContacts = [];

function buildContacts() {
  const sysObj = systemObjects[GameState.currentSystemIndex];
  if (!sysObj) return [];
  const playerPos = camera.position;
  const contacts = [];

  // NPC ships
  sysObj.npcShips.forEach((ship, idx) => {
    const dist = playerPos.distanceTo(ship.group.position);
    contacts.push({
      label: `NPC-${ship.type.charAt(0).toUpperCase() + ship.type.slice(1)}`,
      type: 'ship',
      position: ship.group.position,
      distance: dist,
      shipIndex: idx,
    });
  });

  // Station
  {
    const dist = playerPos.distanceTo(sysObj.station.position);
    contacts.push({
      label: 'Station',
      type: 'station',
      position: sysObj.station.position,
      distance: dist,
    });
  }

  // Beacon
  {
    const dist = playerPos.distanceTo(sysObj.beacon.position);
    contacts.push({
      label: 'Warp Beacon',
      type: 'beacon',
      position: sysObj.beacon.position,
      distance: dist,
    });
  }

  // Sort by distance, keep up to 9
  contacts.sort((a, b) => a.distance - b.distance);
  return contacts.slice(0, 9);
}

function drawRadar(contacts) {
  const radarCanvas = document.getElementById('radar-canvas');
  const ctx = radarCanvas.getContext('2d');
  const W = 160, H = 160, cx = W / 2, cy = H / 2, R = 72;

  ctx.clearRect(0, 0, W, H);

  // Background
  ctx.fillStyle = '#000800';
  ctx.fillRect(0, 0, W, H);

  // Concentric circles
  ctx.strokeStyle = 'rgba(68,170,34,0.2)';
  ctx.lineWidth = 0.5;
  for (let r = R / 3; r <= R; r += R / 3) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cross grid lines
  ctx.beginPath();
  ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
  ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
  ctx.stroke();

  // Sweep line
  const sweep = (performance.now() / 1000 % 4) / 4 * Math.PI * 2;
  ctx.strokeStyle = 'rgba(68,255,68,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R);
  ctx.stroke();

  // Contacts
  const playerPos = camera.position;
  const maxDist = 600;

  contacts.forEach((c, idx) => {
    const dx = c.position.x - playerPos.x;
    const dz = c.position.z - playerPos.z;
    const dist2D = Math.sqrt(dx * dx + dz * dz);
    if (dist2D > maxDist) return;

    const nx = (dx / maxDist) * R;
    const ny = (dz / maxDist) * R;

    // Rotate by yaw
    const cos = Math.cos(-yawAngle);
    const sin = Math.sin(-yawAngle);
    const rx = nx * cos - ny * sin;
    const ry = nx * sin + ny * cos;

    const px = cx + rx;
    const py = cy + ry;

    const isLocked = (idx === GameState.lockedTargetIndex);

    if (c.type === 'ship') {
      ctx.fillStyle = isLocked ? '#88ff44' : 'rgba(150,200,150,0.8)';
      ctx.beginPath();
      ctx.arc(px, py, isLocked ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.type === 'station') {
      ctx.fillStyle = '#ffaa22';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    } else { // beacon
      ctx.fillStyle = '#44ff88';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    // Lock ring
    if (isLocked) {
      ctx.strokeStyle = '#88ff44';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Player dot
  ctx.fillStyle = '#88ff44';
  ctx.shadowColor = '#88ff44';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function updateContactList(contacts) {
  const list = document.getElementById('contact-list');
  list.innerHTML = '';
  contacts.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'contact-row' + (idx === GameState.lockedTargetIndex ? ' active' : '');
    const dist = Math.round(c.distance);
    row.textContent = `[${idx + 1}] ${c.label.substring(0, 12).padEnd(12)} ${dist}u`;
    list.appendChild(row);
  });
}

// ============================================================
//  SECTION 10 — TARGETING SYSTEM
// ============================================================

function updateTargetBracket(lockedContact) {
  const bracket = document.getElementById('target-bracket');
  const targetInfo = document.getElementById('target-info');

  if (!lockedContact) {
    bracket.style.display = 'none';
    targetInfo.style.display = 'none';
    return;
  }

  // Project to screen
  const pos = lockedContact.position.clone();
  pos.project(camera);

  const halfW = window.innerWidth / 2;
  const halfH = window.innerHeight / 2;
  const sx = pos.x * halfW + halfW;
  const sy = -pos.y * halfH + halfH;

  if (pos.z < 1 && sx > 0 && sx < window.innerWidth && sy > 0 && sy < window.innerHeight) {
    bracket.style.display = 'block';
    bracket.style.left = sx + 'px';
    bracket.style.top  = sy + 'px';

    targetInfo.style.display = 'block';
    targetInfo.textContent = `[TGT] ${lockedContact.type.toUpperCase()}: ${lockedContact.label}  DIST: ${Math.round(lockedContact.distance)}u`;
    targetInfo.style.left = sx + 'px';
    targetInfo.style.top  = (sy + 30) + 'px';
    targetInfo.style.transform = 'translate(-50%, 0)';
  } else {
    // Off-screen — show bracket at screen edge
    bracket.style.display = 'none';
    targetInfo.style.display = 'block';
    targetInfo.style.left = '50%';
    targetInfo.style.top  = 'calc(50% + 40px)';
    targetInfo.style.transform = 'translate(-50%, 0)';
    const dir = pos.z >= 1 ? 'BEHIND' : 'OFF-SCREEN';
    targetInfo.textContent = `[TGT] ${lockedContact.label}  ${dir}  DIST: ${Math.round(lockedContact.distance)}u`;
  }
}

// ============================================================
//  SECTION 11 — THRUST FX
// ============================================================

function updateThrustFX(time) {
  const sysObj = systemObjects[GameState.currentSystemIndex];
  if (!sysObj) return;

  const thrustPct = Math.abs(GameState.speed) / GameState.maxSpeed;

  // NPC thrust FX
  sysObj.npcShips.forEach(ship => {
    const pulseFactor = 0.8 + 0.2 * Math.sin(time * 3 * Math.PI * 2);
    ship.thrustFX.forEach(fx => {
      fx.sphere.scale.setScalar(pulseFactor);
      fx.light.intensity = fx.baseIntensity * pulseFactor;
      fx.mat.opacity = 0.6 * pulseFactor;
    });
  });

  // Player cockpit thrust light
  if (cockpitThrustLight) {
    cockpitThrustLight.intensity = thrustPct * 0.8;
  }
}

// ============================================================
//  SECTION 12 — STATION UI MODAL
// ============================================================

let stationTabActive = 'trade';

function showStationModal() {
  const modal = document.getElementById('station-modal');
  modal.style.display = 'block';
  const sys = Systems[GameState.currentSystemIndex];
  document.getElementById('station-modal-title').textContent = `STATION: ${sys.name.toUpperCase()}`;
  document.getElementById('station-modal-subtitle').textContent = 'DOCKING PORT ALPHA — ALL SYSTEMS NOMINAL';
  renderStationModal();
}

function hideStationModal() {
  document.getElementById('station-modal').style.display = 'none';
}

function renderStationModal() {
  const sysIdx = GameState.currentSystemIndex;
  const sys = Systems[sysIdx];

  document.getElementById('station-credits').textContent = GameState.credits.toLocaleString();

  // Fuel
  document.getElementById('station-fuel').textContent = Math.floor(GameState.fuel);
  document.getElementById('station-fuel-max').textContent = GameState.maxFuel;
  document.getElementById('station-fuel-price').textContent = sys.fuelPrice;

  const fuelBuyBtn = document.getElementById('fuel-buy-btn');
  const fuelNeeded = GameState.maxFuel - GameState.fuel;
  const fuelCost = Math.ceil(fuelNeeded) * sys.fuelPrice;
  fuelBuyBtn.disabled = fuelNeeded < 1 || GameState.credits < sys.fuelPrice;
  fuelBuyBtn.textContent = `BUY FUEL (+${Math.floor(fuelNeeded)}u) ${fuelCost}CR`;

  // Trade table
  const tbody = document.getElementById('trade-tbody');
  tbody.innerHTML = '';
  sys.goods.forEach(g => {
    const buyPrice  = getPrice(sysIdx, g.name);
    const sellPrice = Math.floor(buyPrice * 0.85);
    const cargoItem = GameState.cargo.find(c => c.good === g.name);
    const qtyOwned  = cargoItem ? cargoItem.quantity : 0;
    const cargoFull = getCargoCount() >= GameState.cargoMax;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="good-name">${g.name}</td>
      <td class="price-buy">${buyPrice} CR</td>
      <td class="price-sell">${sellPrice} CR</td>
      <td class="cargo-qty">${qtyOwned}</td>
      <td>
        <button class="trade-btn buy-btn" data-good="${g.name}" data-action="buy" ${(GameState.credits < buyPrice || cargoFull) ? 'disabled' : ''}>BUY</button>
        <button class="trade-btn sell sell-btn" data-good="${g.name}" data-action="sell" ${qtyOwned === 0 ? 'disabled' : ''}>SELL</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Upgrades
  const upgradesList = document.getElementById('upgrades-list');
  upgradesList.innerHTML = '';
  ['cargoHold', 'engineSpeed', 'fuelEfficiency', 'hullDurability'].forEach(key => {
    const tier = GameState.upgrades[key];
    const tiers = UPGRADE_TIERS[key];
    const maxed = tier >= tiers.length - 1;
    const nextCost = maxed ? null : UPGRADE_COSTS[tier];
    const currentVal = tiers[tier];
    const nextVal = maxed ? null : tiers[tier + 1];

    const row = document.createElement('div');
    row.className = 'upgrade-row';
    row.innerHTML = `
      <div class="upgrade-name">${UPGRADE_LABELS[key]}</div>
      <div class="upgrade-tier">TIER ${tier + 1} / ${tiers.length}<br><span style="color:#aaffaa;font-size:10px">VAL: ${currentVal}</span></div>
      <div class="upgrade-cost">${maxed ? 'MAXED' : `${nextCost.toLocaleString()} CR`}<br><span style="color:#557744;font-size:10px">${maxed ? '' : `→ ${nextVal}`}</span></div>
      <button class="trade-btn" data-upgrade="${key}" ${(maxed || GameState.credits < nextCost) ? 'disabled' : ''}>UPGRADE</button>
    `;
    upgradesList.appendChild(row);
  });
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('tab-' + tab).classList.add('active');
    stationTabActive = tab;
  });
});

// Trade click delegation
document.getElementById('trade-tbody').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const good   = btn.dataset.good;
  const action = btn.dataset.action;
  if (action === 'buy')  buyGood(GameState.currentSystemIndex, good, 1);
  if (action === 'sell') sellGood(GameState.currentSystemIndex, good, 1);
  renderStationModal();
});

// Upgrade click
document.getElementById('upgrades-list').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn || !btn.dataset.upgrade) return;
  const key = btn.dataset.upgrade;
  const tier = GameState.upgrades[key];
  const tiers = UPGRADE_TIERS[key];
  if (tier >= tiers.length - 1) return;
  const cost = UPGRADE_COSTS[tier];
  if (GameState.credits < cost) { addMessage('Insufficient credits.'); return; }
  GameState.credits -= cost;
  GameState.upgrades[key]++;
  addMessage(`${UPGRADE_LABELS[key]} upgraded to Tier ${GameState.upgrades[key] + 1}`);
  renderStationModal();
});

// Fuel buy
document.getElementById('fuel-buy-btn').addEventListener('click', () => {
  const sysIdx = GameState.currentSystemIndex;
  const sys = Systems[sysIdx];
  const fuelNeeded = GameState.maxFuel - GameState.fuel;
  if (fuelNeeded < 1) return;
  const unitsToBuy = Math.min(fuelNeeded, Math.floor(GameState.credits / sys.fuelPrice));
  if (unitsToBuy < 1) { addMessage('Cannot afford fuel.'); return; }
  const cost = Math.ceil(unitsToBuy) * sys.fuelPrice;
  GameState.credits -= cost;
  GameState.fuel = Math.min(GameState.maxFuel, GameState.fuel + unitsToBuy);
  addMessage(`Purchased ${unitsToBuy.toFixed(0)}u fuel for ${cost} CR`);
  renderStationModal();
});

// Undock button
document.getElementById('undock-btn').addEventListener('click', undock);

// ============================================================
//  SECTION 13 — STAR MAP MODAL (supplemental — see section 8)
// ============================================================
// (Main starmap logic is in Section 8 above)
// Additional: keyboard close
// (handled in handleKeyDown)

// ============================================================
//  SECTION 14 — VICTORY
// ============================================================

function triggerVictory() {
  GameState.won = true;
  const screen = document.getElementById('victory-screen');
  screen.classList.add('open');
  const stats = document.getElementById('victory-stats');
  stats.innerHTML = `
    FINAL BALANCE: ${GameState.credits.toLocaleString()} CREDITS<br>
    TOTAL PROFIT: ${GameState.totalCreditsEarned.toLocaleString()} CREDITS<br>
    JUMPS COMPLETED: ${GameState.jumpsCompleted}<br><br>
    TARGET ACHIEVED: 50,000 CREDITS
  `;
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}

// ============================================================
//  SECTION 15 — HUD UPDATE
// ============================================================

function updateHUD() {
  // Credits
  document.getElementById('credits-display').textContent = GameState.credits.toLocaleString();

  // Cargo
  const cargoCount = getCargoCount();
  document.getElementById('cargo-display').textContent = `${cargoCount} / ${GameState.cargoMax}`;
  const cargoBar = document.getElementById('cargo-bar');
  cargoBar.style.width = (cargoCount / GameState.cargoMax * 100) + '%';

  // Fuel
  document.getElementById('fuel-display').textContent = Math.floor(GameState.fuel);
  document.getElementById('fuel-bar').style.width = (GameState.fuel / GameState.maxFuel * 100) + '%';

  // Speed
  document.getElementById('speed-display').textContent = Math.abs(Math.round(GameState.speed));
}

function updateSystemNameDisplay() {
  document.getElementById('system-name').textContent = Systems[GameState.currentSystemIndex].name.toUpperCase();
}

// ============================================================
//  ANIMATION: beacon pulsing, planet orbit, station ring
// ============================================================

function animateBeacon(time) {
  const sysObj = systemObjects[GameState.currentSystemIndex];
  if (!sysObj) return;
  const beacon = sysObj.beacon;
  beacon.scale.setScalar(1 + 0.15 * Math.sin(time * 2));
  beacon.rotation.y = time * 0.8;
  beacon.rotation.x = time * 0.3;
}

function animatePlanetOrbit(time) {
  for (let i = 0; i < Systems.length; i++) {
    const sysObj = systemObjects[i];
    if (!sysObj) continue;
    const planet = sysObj.planet;
    const { orbitRadius, orbitSpeed, orbitCenter } = planet.userData;
    const angle = time * orbitSpeed;
    planet.position.set(
      orbitCenter.x + Math.cos(angle) * orbitRadius,
      orbitCenter.y + 200,
      orbitCenter.z + Math.sin(angle) * 0.3 * orbitRadius
    );
    planet.rotation.y += 0.001;
  }
}

function animateStations(time) {
  for (let i = 0; i < systemObjects.length; i++) {
    const sysObj = systemObjects[i];
    if (!sysObj) continue;
    const { ringGlow, ringGlowMat } = sysObj.station.userData;
    if (ringGlowMat) {
      ringGlowMat.opacity = 0.2 + 0.12 * Math.sin(time * 1.5);
    }
  }
}

// ── Flash overlay utility ──
function flashOverlay(duration, callback) {
  const el = document.getElementById('flash-overlay');
  el.style.transition = `opacity ${duration * 0.5}s ease-in`;
  el.style.opacity = '0.8';
  setTimeout(() => {
    el.style.transition = `opacity ${duration * 0.5}s ease-out`;
    el.style.opacity = '0';
    if (callback) callback();
  }, duration * 500);
}

// ============================================================
//  MAIN ANIMATE LOOP
// ============================================================

let lastTime = 0;

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now() / 1000;
  const delta = Math.min(now - lastTime, 0.1);
  lastTime = now;

  if (!GameState.docked && !GameState.inWarp && !GameState.won) {
    updateFlight(delta);
    updateDockingProximity();
    updateNPCShips(delta, camera.position);
    updateThrustFX(now);
    animateBeacon(now);
    animatePlanetOrbit(now);
    animateStations(now);
  }

  // Contacts always built (even when docked, for radar)
  currentContacts = buildContacts();
  updateContactList(currentContacts);
  updateTargetBracket(
    GameState.lockedTargetIndex !== null ? currentContacts[GameState.lockedTargetIndex] : null
  );

  updateHUD();

  // Render
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(cockpitScene, camera);

  drawRadar(currentContacts);
}

// ============================================================
//  INITIALISATION
// ============================================================

function init() {
  initRenderer();
  buildAllSystems();
  buildCockpit();
  initFlightControls();

  // Start position — near station in system 0
  camera.position.set(0, 20, -1850);

  updateSystemNameDisplay();
  updateHUD();

  addMessage('VOIDRUN INITIALIZED');
  addMessage('Click to enable flight controls');
  addMessage('Goal: accumulate 50,000 credits');

  animate();
}

// Wait for DOM + Three.js to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
