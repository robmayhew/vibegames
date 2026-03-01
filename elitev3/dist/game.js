// ─────────────────────────────────────────────────────────────────────────────
// VOID TRADER — Space Trading Game
// ─────────────────────────────────────────────────────────────────────────────
// ── CONSTANTS ────────────────────────────────────────────────────────────────
const GOODS_NAMES = ['Food', 'Metals', 'Technology', 'Medicine', 'Fuel Cells', 'Luxury Goods'];
const UPGRADE_DEFS = [
    { key: 'cargoHold', label: 'Cargo Hold', costs: [800, 2000, 5000], desc: ['10u', '20u', '35u', '50u'] },
    { key: 'engineSpeed', label: 'Engine Speed', costs: [600, 1500, 4000], desc: ['1x', '1.5x', '2x', '3x'] },
    { key: 'fuelEfficiency', label: 'Fuel Efficiency', costs: [500, 1200, 3000], desc: ['20/jump', '15/jump', '10/jump', '5/jump'] },
    { key: 'hullDurability', label: 'Hull Durability', costs: [700, 1800, 4500], desc: ['100', '150', '220', '350'] },
];
const CARGO_MAXES = [10, 20, 35, 50];
const ENGINE_SPEEDS = [60, 90, 120, 180];
const FUEL_COSTS = [20, 15, 10, 5];
const DOCK_RANGE = 120;
const WARP_RANGE = 150;
const NPC_AVOID_RANGE = 90;
// ── STAR SYSTEMS DATA ────────────────────────────────────────────────────────
function buildSystems() {
    const makeGoods = (prices) => GOODS_NAMES.map((name, i) => ({
        name,
        basePrice: prices[i],
        supply: 50 + Math.floor(Math.random() * 30),
        maxSupply: 100,
    }));
    return [
        {
            name: 'ARCTURUS PRIME',
            starColor: 0xff6622, starSize: 280, planetColor: 0x446633,
            mapX: 0.18, mapY: 0.35, warpCost: 20,
            goods: makeGoods([30, 80, 200, 150, 90, 300]),
        },
        {
            name: 'VEYRA STATION',
            starColor: 0x88aaff, starSize: 220, planetColor: 0x223355,
            mapX: 0.55, mapY: 0.20, warpCost: 25,
            goods: makeGoods([90, 60, 80, 200, 130, 250]),
        },
        {
            name: 'CRUX HOLLOW',
            starColor: 0xff3322, starSize: 180, planetColor: 0x553322,
            mapX: 0.75, mapY: 0.55, warpCost: 22,
            goods: makeGoods([110, 30, 250, 180, 160, 320]),
        },
        {
            name: 'SERAPIS IV',
            starColor: 0xffdd55, starSize: 260, planetColor: 0x335544,
            mapX: 0.40, mapY: 0.70, warpCost: 18,
            goods: makeGoods([70, 120, 160, 40, 100, 280]),
        },
        {
            name: 'THE DRIFT',
            starColor: 0xaa44ff, starSize: 200, planetColor: 0x442255,
            mapX: 0.20, mapY: 0.78, warpCost: 30,
            goods: makeGoods([150, 140, 220, 130, 80, 50]),
        },
        {
            name: "KEPLER'S END",
            starColor: 0x888899, starSize: 160, planetColor: 0x333344,
            mapX: 0.82, mapY: 0.25, warpCost: 28,
            goods: makeGoods([200, 100, 300, 220, 30, 400]),
        },
    ];
}
// ── ECONOMY ──────────────────────────────────────────────────────────────────
function goodPrice(good) {
    const supplyRatio = good.supply / good.maxSupply; // 1 = full, 0 = empty
    const factor = 1 + (0.5 - supplyRatio) * 0.8; // high demand -> higher price
    return Math.max(1, Math.round(good.basePrice * factor));
}
function playerBuysGood(good, qty) {
    const price = goodPrice(good) * qty;
    good.supply = Math.max(0, good.supply - qty * 5);
    return price;
}
function playerSellsGood(good, qty) {
    const price = goodPrice(good) * qty;
    good.supply = Math.min(good.maxSupply, good.supply + qty * 5);
    return price;
}
function tickEconomy(systems) {
    systems.forEach(sys => {
        sys.goods.forEach(g => {
            const diff = 50 - g.supply;
            g.supply += diff * 0.01;
        });
    });
}
// ── GEOMETRY HELPERS ─────────────────────────────────────────────────────────
function darkMat(color, emissive = 0x000000) {
    return new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: 0.3,
        roughness: 0.85,
        metalness: 0.4,
    });
}
function box(w, h, d, mat) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}
function cone(r, h, seg, mat) {
    return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
}
function cyl(rTop, rBot, h, seg, mat) {
    return new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
}
// ── SPACE STATION GEOMETRY ───────────────────────────────────────────────────
// Industrial, asymmetric, 10+ primitive shapes
function buildStation() {
    const g = new THREE.Group();
    const hull = darkMat(0x2a2a2a);
    const panel = darkMat(0x1a1a1a);
    const accent = darkMat(0x334433);
    const lit = new THREE.MeshStandardMaterial({ color: 0x88ff44, emissive: 0x44aa22, emissiveIntensity: 1, roughness: 1 });
    const warn = new THREE.MeshStandardMaterial({ color: 0xff8800, emissive: 0xff4400, emissiveIntensity: 0.8 });
    // Core block
    const core = box(30, 12, 30, hull);
    g.add(core);
    // Upper hab module
    const hab = box(18, 8, 14, darkMat(0x222222));
    hab.position.set(0, 10, 0);
    g.add(hab);
    // Left arm
    const armL = box(40, 6, 6, panel);
    armL.position.set(-30, 0, 0);
    g.add(armL);
    // Right arm (shorter)
    const armR = box(24, 5, 5, panel);
    armR.position.set(22, -2, 0);
    g.add(armR);
    // Docking ring (flattened torus approximation from cylinders)
    const ring = cyl(18, 18, 3, 16, lit);
    ring.position.set(0, -8, 0);
    g.add(ring);
    // Cargo bay extensions
    const bayA = box(10, 10, 16, darkMat(0x1e2a1e));
    bayA.position.set(-8, -2, 18);
    g.add(bayA);
    const bayB = box(8, 8, 12, darkMat(0x1e2a1e));
    bayB.position.set(8, -4, 16);
    g.add(bayB);
    // Solar panel left
    const solL = box(36, 0.6, 10, darkMat(0x112211));
    solL.position.set(-44, 4, 0);
    g.add(solL);
    // Solar panel right (angled differently)
    const solR = box(20, 0.6, 12, darkMat(0x112211));
    solR.position.set(32, 6, 0);
    solR.rotation.z = 0.15;
    g.add(solR);
    // Antenna tower
    const ant = cyl(0.4, 0.4, 20, 4, accent);
    ant.position.set(4, 20, 2);
    g.add(ant);
    const dish = cone(4, 4, 8, accent);
    dish.position.set(4, 32, 2);
    g.add(dish);
    // Thruster pods
    const thrA = cyl(3, 4, 8, 6, darkMat(0x333333));
    thrA.position.set(-20, -10, 12);
    thrA.rotation.x = Math.PI / 2;
    g.add(thrA);
    const thrB = cyl(3, 4, 8, 6, darkMat(0x333333));
    thrB.position.set(14, -10, 12);
    thrB.rotation.x = Math.PI / 2;
    g.add(thrB);
    // Warning light
    const warnLight = box(2, 2, 2, warn);
    warnLight.position.set(0, 17, 0);
    g.add(warnLight);
    // Support strut
    const strut = box(2, 16, 2, accent);
    strut.position.set(-14, -14, 0);
    strut.rotation.z = 0.3;
    g.add(strut);
    return g;
}
// ── NPC SHIP GEOMETRIES ───────────────────────────────────────────────────────
// Each type uses 10+ box/cone/cylinder primitives
function buildNpcFreighter() {
    const g = new THREE.Group();
    const hullMat = darkMat(0x2b2b2b);
    const darkMat2 = darkMat(0x1a1a1a);
    const engMat = new THREE.MeshStandardMaterial({ color: 0x334433, emissive: 0x00ff44, emissiveIntensity: 0.4 });
    const accentM = darkMat(0x223322);
    // Main fuselage
    const fuse = box(6, 4, 20, hullMat);
    g.add(fuse);
    // Nose cone
    const nose = cone(3, 6, 4, accentM);
    nose.position.set(0, 0, -13);
    nose.rotation.x = Math.PI / 2;
    g.add(nose);
    // Cargo pods (flanking)
    const podL = box(4, 3, 12, darkMat2);
    podL.position.set(-5, -1, 2);
    g.add(podL);
    const podR = box(4, 3, 12, darkMat2);
    podR.position.set(5, -1, 2);
    g.add(podR);
    // Upper spine
    const spine = box(2, 2, 16, accentM);
    spine.position.set(0, 3, 0);
    g.add(spine);
    // Wing plates
    const wingL = box(10, 0.5, 8, darkMat2);
    wingL.position.set(-8, -1, 3);
    wingL.rotation.z = -0.15;
    g.add(wingL);
    const wingR = box(10, 0.5, 8, darkMat2);
    wingR.position.set(8, -1, 3);
    wingR.rotation.z = 0.15;
    g.add(wingR);
    // Engine nacelles
    const engL = cyl(2, 2.5, 6, 6, engMat);
    engL.position.set(-7, -1, 10);
    engL.rotation.x = Math.PI / 2;
    g.add(engL);
    const engR = cyl(2, 2.5, 6, 6, engMat);
    engR.position.set(7, -1, 10);
    engR.rotation.x = Math.PI / 2;
    g.add(engR);
    const engC = cyl(1.5, 2, 5, 6, engMat);
    engC.position.set(0, -1, 11);
    engC.rotation.x = Math.PI / 2;
    g.add(engC);
    // Cockpit blister
    const cockpit = box(3, 2, 3, darkMat(0x334433));
    cockpit.position.set(0, 3, -8);
    g.add(cockpit);
    // Aft struts
    const strutL = box(0.8, 0.8, 5, accentM);
    strutL.position.set(-4, 0, 12);
    g.add(strutL);
    const strutR = box(0.8, 0.8, 5, accentM);
    strutR.position.set(4, 0, 12);
    g.add(strutR);
    g.scale.setScalar(0.5 + Math.random() * 0.3);
    return g;
}
function buildNpcShuttle() {
    const g = new THREE.Group();
    const hullMat = darkMat(0x222233);
    const engMat = new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x0044ff, emissiveIntensity: 0.35 });
    const darkMat2 = darkMat(0x111122);
    const accent = darkMat(0x223355);
    // Stubby body
    const body = box(5, 3, 10, hullMat);
    g.add(body);
    // Rounded nose
    const nose = box(3, 2.5, 4, accent);
    nose.position.set(0, 0, -7);
    g.add(nose);
    const noseTip = cone(2, 4, 4, accent);
    noseTip.position.set(0, 0, -10);
    noseTip.rotation.x = Math.PI / 2;
    g.add(noseTip);
    // Swept wings
    const wingL = box(8, 0.4, 5, darkMat2);
    wingL.position.set(-6, 0, 1);
    wingL.rotation.z = 0.2;
    g.add(wingL);
    const wingR = box(8, 0.4, 5, darkMat2);
    wingR.position.set(6, 0, 1);
    wingR.rotation.z = -0.2;
    g.add(wingR);
    // Dorsal fin
    const fin = box(0.5, 4, 6, accent);
    fin.position.set(0, 4, 2);
    g.add(fin);
    // Engine block
    const engBlock = box(4, 2.5, 4, darkMat(0x1a1a2a));
    engBlock.position.set(0, 0, 6);
    g.add(engBlock);
    const engL = cyl(1.5, 2, 4, 6, engMat);
    engL.position.set(-2, -0.5, 9);
    engL.rotation.x = Math.PI / 2;
    g.add(engL);
    const engR = cyl(1.5, 2, 4, 6, engMat);
    engR.position.set(2, -0.5, 9);
    engR.rotation.x = Math.PI / 2;
    g.add(engR);
    // Landing skids
    const skidL = box(0.6, 0.6, 8, accent);
    skidL.position.set(-3, -2, 1);
    g.add(skidL);
    const skidR = box(0.6, 0.6, 8, accent);
    skidR.position.set(3, -2, 1);
    g.add(skidR);
    // Cockpit
    const cockpit = box(2.5, 1.5, 2, darkMat(0x334455));
    cockpit.position.set(0, 2, -4);
    g.add(cockpit);
    g.scale.setScalar(0.45 + Math.random() * 0.25);
    return g;
}
function buildNpcPatrol() {
    const g = new THREE.Group();
    const hullMat = darkMat(0x1a2a1a);
    const engMat = new THREE.MeshStandardMaterial({ color: 0x33ff66, emissive: 0x33ff66, emissiveIntensity: 0.5 });
    const darkMat2 = darkMat(0x112211);
    const accent = darkMat(0x225522);
    // Slim fuselage
    const fuse = box(3, 2.5, 16, hullMat);
    g.add(fuse);
    // Forward nacelles
    const nacL = box(1.5, 1.5, 10, darkMat2);
    nacL.position.set(-3, 0, -3);
    g.add(nacL);
    const nacR = box(1.5, 1.5, 10, darkMat2);
    nacR.position.set(3, 0, -3);
    g.add(nacR);
    // Nose spike
    const nose = cone(1.2, 8, 4, accent);
    nose.position.set(0, 0, -12);
    nose.rotation.x = Math.PI / 2;
    g.add(nose);
    // Wings (delta)
    const wingL = box(12, 0.3, 8, darkMat2);
    wingL.position.set(-7, 0, 2);
    wingL.rotation.z = 0.1;
    g.add(wingL);
    const wingR = box(12, 0.3, 8, darkMat2);
    wingR.position.set(7, 0, 2);
    wingR.rotation.z = -0.1;
    g.add(wingR);
    // Wing tips (cones)
    const tipL = cone(0.8, 4, 4, accent);
    tipL.position.set(-13, 0, 2);
    tipL.rotation.z = -Math.PI / 2;
    g.add(tipL);
    const tipR = cone(0.8, 4, 4, accent);
    tipR.position.set(13, 0, 2);
    tipR.rotation.z = Math.PI / 2;
    g.add(tipR);
    // Engine glow
    const engL = cyl(1, 1.5, 4, 6, engMat);
    engL.position.set(-3, 0, 9);
    engL.rotation.x = Math.PI / 2;
    g.add(engL);
    const engR = cyl(1, 1.5, 4, 6, engMat);
    engR.position.set(3, 0, 9);
    engR.rotation.x = Math.PI / 2;
    g.add(engR);
    const engC = cyl(0.8, 1.2, 3, 6, engMat);
    engC.position.set(0, 0, 9);
    engC.rotation.x = Math.PI / 2;
    g.add(engC);
    // Cockpit pod
    const cockpit = box(2, 1.5, 4, darkMat(0x224422));
    cockpit.position.set(0, 2, -5);
    g.add(cockpit);
    // Ventral fin
    const vfin = box(0.4, 4, 5, accent);
    vfin.position.set(0, -3, 3);
    g.add(vfin);
    g.scale.setScalar(0.35 + Math.random() * 0.2);
    return g;
}
function buildNpcShip() {
    const r = Math.random();
    if (r < 0.4)
        return buildNpcFreighter();
    if (r < 0.7)
        return buildNpcShuttle();
    return buildNpcPatrol();
}
// ── WARP BEACON GEOMETRY ─────────────────────────────────────────────────────
function buildBeacon() {
    const g = new THREE.Group();
    const matCore = new THREE.MeshStandardMaterial({
        color: 0xaaff44, emissive: 0x88ee00, emissiveIntensity: 1.2, roughness: 0.3,
    });
    const matRing = new THREE.MeshStandardMaterial({
        color: 0x44ff88, emissive: 0x22cc44, emissiveIntensity: 0.8, roughness: 0.5,
    });
    // Diamond (octahedron)
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(12, 0), matCore);
    g.add(diamond);
    // Outer ring (torus)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 1.5, 8, 32), matRing);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    // Vertical rings
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(16, 1, 8, 32), matRing);
    g.add(ring2);
    const ring3 = new THREE.Mesh(new THREE.TorusGeometry(16, 1, 8, 32), matRing);
    ring3.rotation.y = Math.PI / 2;
    g.add(ring3);
    // Light
    const light = new THREE.PointLight(0x66ff66, 1.5, 400);
    g.add(light);
    // Pulsing managed externally via scale animation in tick
    g.pulseT = 0;
    g.innerDiamond = diamond;
    g.outerRing = ring;
    return g;
}
// ── SYSTEM SCENE BUILDER ─────────────────────────────────────────────────────
function buildSystemScene(sys) {
    const root = new THREE.Group();
    // Star (sun) — far away
    const starMat = new THREE.MeshStandardMaterial({
        color: sys.starColor, emissive: sys.starColor, emissiveIntensity: 1.5, roughness: 1,
    });
    const star = new THREE.Mesh(new THREE.SphereGeometry(sys.starSize, 16, 16), starMat);
    star.position.set(3000, 500, -5000);
    root.add(star);
    // Star point light
    const sunLight = new THREE.PointLight(sys.starColor, 0.6, 12000);
    sunLight.position.copy(star.position);
    root.add(sunLight);
    // Planet
    const planetMat = new THREE.MeshStandardMaterial({ color: sys.planetColor, roughness: 0.9 });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(80, 16, 16), planetMat);
    planet.position.set(600, 0, -1200);
    root.add(planet);
    // Station
    const station = buildStation();
    const stationPos = new THREE.Vector3(0, 0, -600);
    station.position.copy(stationPos);
    root.add(station);
    // Lights for Station
    const stationLight = new THREE.PointLight(0x66ff66, 10, 400);
    stationLight.position.copy(stationPos).add(new THREE.Vector3(0, 20, 40));
    root.add(stationLight);
    // Docking ring glow light
    const dockLight = new THREE.PointLight(0x44ff22, 0.8, 300);
    dockLight.position.set(0, -8, -600);
    root.add(dockLight);
    // Warp beacon
    const beacon = buildBeacon();
    const beaconPos = new THREE.Vector3(1400, 0, 400);
    beacon.position.copy(beaconPos);
    root.add(beacon);
    // Beacon glow light
    const beaconLight = new THREE.PointLight(0x88ff44, 1.2, 600);
    beaconLight.position.copy(beaconPos);
    root.add(beaconLight);
    // NPC ships
    const npcs = [];
    const npcCount = 6 + Math.floor(Math.random() * 5);
    for (let i = 0; i < npcCount; i++) {
        const mesh = buildNpcShip();
        const isOrbiter = i < Math.floor(npcCount * 0.35);
        if (isOrbiter) {
            const orbitRadius = 150 + Math.random() * 100;
            const angle = Math.random() * Math.PI * 2;
            mesh.position.set(stationPos.x + Math.cos(angle) * orbitRadius, stationPos.y + (Math.random() - 0.5) * 40, stationPos.z + Math.sin(angle) * orbitRadius);
            npcs.push({
                mesh, type: 'orbiter', t: angle,
                speed: 0.003 + Math.random() * 0.004,
                orbitRadius,
                orbitAxis: stationPos.clone(),
            });
        }
        else {
            // Patrol: station <-> beacon with some scatter
            const tInit = Math.random();
            const offset = new THREE.Vector3((Math.random() - 0.5) * 80, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 80);
            mesh.position.lerpVectors(stationPos, beaconPos, tInit).add(offset);
            mesh.patrolOffset = offset;
            npcs.push({
                mesh, type: 'patrol', t: tInit,
                speed: 0.0015 + Math.random() * 0.0025,
            });
        }
        root.add(mesh);
    }
    return { root, station, beacon, planet, star, npcs, stationPos, beaconPos };
}
// ── RENDERER SETUP ────────────────────────────────────────────────────────────
function setupRenderer() {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.6;
    document.getElementById('canvas-container').appendChild(renderer.domElement);
    return renderer;
}
function buildStarfield() {
    const count = 2000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 4000 + Math.random() * 2000;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
        // Dim, cold whites and blues
        const brightness = 0.25 + Math.random() * 0.45;
        const cold = Math.random() < 0.3;
        colors[i * 3] = cold ? brightness * 0.7 : brightness;
        colors[i * 3 + 1] = cold ? brightness * 0.85 : brightness;
        colors[i * 3 + 2] = cold ? brightness : brightness * 0.85;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({ size: 1.2, vertexColors: true, sizeAttenuation: false });
    return new THREE.Points(geo, mat);
}
// ── GAME INIT ─────────────────────────────────────────────────────────────────
(function main() {
    // State
    const state = {
        credits: 500,
        cargo: {},
        fuel: 100,
        fuelMax: 100,
        currentSystem: 0,
        docked: false,
        warpReady: false,
        upgrades: { cargoHold: 0, engineSpeed: 0, fuelEfficiency: 0, hullDurability: 0 },
    };
    GOODS_NAMES.forEach(g => state.cargo[g] = 0);
    const systems = buildSystems();
    const scenes = [];
    // Three.js
    const renderer = setupRenderer();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020406);
    scene.fog = new THREE.FogExp2(0x020406, 0.00012);
    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 12000);
    // Lighting — harsh, directional, alien
    const ambientLight = new THREE.AmbientLight(0x0a0e14, 0.4);
    scene.add(ambientLight);
    const starfield = buildStarfield();
    scene.add(starfield);
    // Build all system scenes, only show current
    systems.forEach((sys, i) => {
        const sc = buildSystemScene(sys);
        scenes.push(sc);
        sc.root.visible = (i === 0);
        scene.add(sc.root);
    });
    // Camera starts at station of system 0
    const startStation = scenes[0].stationPos;
    camera.position.set(startStation.x, startStation.y + 10, startStation.z + 60);
    // ── FLIGHT CONTROLS ──────────────────────────────────────────────────────
    const keys = {};
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    const velocity = new THREE.Vector3();
    let pointerLocked = false;
    document.addEventListener('keydown', e => { keys[e.code] = true; });
    document.addEventListener('keyup', e => { keys[e.code] = false; });
    document.addEventListener('mousemove', e => {
        if (!pointerLocked || state.docked)
            return;
        euler.y -= e.movementX * 0.0018;
        euler.x -= e.movementY * 0.0018;
        euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
        camera.quaternion.setFromEuler(euler);
    });
    renderer.domElement.addEventListener('click', () => {
        if (state.docked || starmapOpen)
            return;
        renderer.domElement.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
        pointerLocked = !!document.pointerLockElement;
    });
    // ── WARP / DOCK SYSTEM ───────────────────────────────────────────────────
    let starmapOpen = false;
    let selectedWarpTarget = -1;
    const flashEl = document.getElementById('flash');
    function flash(color, duration, cb) {
        flashEl.style.background = color;
        flashEl.style.transition = `opacity ${duration * 0.4}s ease-in`;
        flashEl.style.opacity = '1';
        setTimeout(() => {
            flashEl.style.transition = `opacity ${duration * 0.4}s ease-out`;
            flashEl.style.opacity = '0';
            if (cb)
                setTimeout(cb, duration * 400);
        }, duration * 600);
    }
    function dock() {
        if (state.docked)
            return;
        state.docked = true;
        flash('#001a00', 0.5, () => {
            showStationModal();
        });
        if (pointerLocked)
            document.exitPointerLock();
    }
    function undock() {
        state.docked = false;
        hideStationModal();
        flash('#001a00', 0.6);
        // Push camera away from station
        const sc = scenes[state.currentSystem];
        camera.position.copy(sc.stationPos).add(new THREE.Vector3(0, 20, 80));
    }
    function initiateWarp(destIdx) {
        const fuelCost = FUEL_COSTS[state.upgrades.fuelEfficiency];
        if (state.fuel < fuelCost)
            return;
        state.fuel = Math.max(0, state.fuel - fuelCost);
        closeStarmap();
        // Warp out effect
        flashEl.style.background = 'radial-gradient(circle, #ccff44 0%, #000 100%)';
        flashEl.style.transition = 'opacity 1.4s ease-in';
        flashEl.style.opacity = '1';
        setTimeout(() => {
            // Switch system
            scenes[state.currentSystem].root.visible = false;
            state.currentSystem = destIdx;
            scenes[state.currentSystem].root.visible = true;
            // Spawn near beacon
            const sc = scenes[state.currentSystem];
            camera.position.copy(sc.beaconPos).add(new THREE.Vector3(0, 20, 80));
            euler.set(0, 0, 0);
            camera.quaternion.setFromEuler(euler);
            velocity.set(0, 0, 0);
            updateHUD();
            // Arrive flash
            flashEl.style.transition = 'opacity 0.5s ease-out';
            flashEl.style.opacity = '0';
        }, 1500);
    }
    // ── STAR MAP ─────────────────────────────────────────────────────────────
    function openStarmap() {
        starmapOpen = true;
        selectedWarpTarget = -1;
        if (pointerLocked)
            document.exitPointerLock();
        renderStarmap();
        document.getElementById('starmap-modal').classList.add('active');
        document.getElementById('warp-confirm-btn').setAttribute('disabled', 'true');
        updateStarmapFuel();
    }
    function closeStarmap() {
        starmapOpen = false;
        document.getElementById('starmap-modal').classList.remove('active');
        selectedWarpTarget = -1;
    }
    function updateStarmapFuel() {
        document.getElementById('starmap-fuel-display').textContent =
            `FUEL: ${Math.floor(state.fuel)} UNITS`;
    }
    function renderStarmap() {
        const svg = document.getElementById('starmap-svg');
        svg.innerHTML = '';
        const W = svg.clientWidth || window.innerWidth;
        const H = svg.clientHeight || (window.innerHeight - 140);
        const ns = 'http://www.w3.org/2000/svg';
        // Background grid
        const grid = document.createElementNS(ns, 'rect');
        grid.setAttribute('width', String(W));
        grid.setAttribute('height', String(H));
        grid.setAttribute('fill', 'none');
        svg.appendChild(grid);
        const fuelCost = FUEL_COSTS[state.upgrades.fuelEfficiency];
        systems.forEach((sys, i) => {
            const x = sys.mapX * W;
            const y = sys.mapY * H;
            const isCurrent = i === state.currentSystem;
            const canReach = !isCurrent && state.fuel >= fuelCost;
            const isSelected = i === selectedWarpTarget;
            // Connection lines
            if (isCurrent) {
                systems.forEach((dest, j) => {
                    if (j === i)
                        return;
                    const line = document.createElementNS(ns, 'line');
                    line.setAttribute('x1', String(x));
                    line.setAttribute('y1', String(y));
                    line.setAttribute('x2', String(dest.mapX * W));
                    line.setAttribute('y2', String(dest.mapY * H));
                    line.setAttribute('stroke', '#1a3a1a');
                    line.setAttribute('stroke-width', '1');
                    line.setAttribute('stroke-dasharray', '4,6');
                    svg.appendChild(line);
                });
            }
            // Node
            const circle = document.createElementNS(ns, 'circle');
            circle.setAttribute('cx', String(x));
            circle.setAttribute('cy', String(y));
            circle.setAttribute('r', isCurrent ? '14' : isSelected ? '12' : '9');
            circle.setAttribute('fill', isCurrent ? '#33ff66' : isSelected ? '#ffcc00' : canReach ? '#1a4a1a' : '#111');
            circle.setAttribute('stroke', isCurrent ? '#33ff66' : isSelected ? '#ffcc00' : canReach ? '#33ff66' : '#2a2a2a');
            circle.setAttribute('stroke-width', isSelected ? '2' : '1');
            circle.style.cursor = (!isCurrent && canReach) ? 'pointer' : 'default';
            circle.style.filter = (isCurrent || isSelected) ? `drop-shadow(0 0 8px ${isCurrent ? '#33ff66' : '#ffcc00'})` : 'none';
            if (!isCurrent && canReach) {
                circle.addEventListener('click', () => {
                    selectedWarpTarget = i;
                    const confirmBtn = document.getElementById('warp-confirm-btn');
                    confirmBtn.removeAttribute('disabled');
                    renderStarmap();
                    document.getElementById('starmap-info').textContent =
                        `DESTINATION: ${sys.name}  |  FUEL COST: ${fuelCost} UNITS`;
                });
            }
            svg.appendChild(circle);
            // Label
            const label = document.createElementNS(ns, 'text');
            label.setAttribute('x', String(x));
            label.setAttribute('y', String(y + 26));
            label.setAttribute('text-anchor', 'middle');
            label.setAttribute('font-family', 'Courier New, monospace');
            label.setAttribute('font-size', '10');
            label.setAttribute('fill', isCurrent ? '#33ff66' : canReach ? '#558855' : '#334433');
            label.setAttribute('letter-spacing', '1');
            label.textContent = sys.name;
            svg.appendChild(label);
            // Fuel cost badge
            if (!isCurrent) {
                const badge = document.createElementNS(ns, 'text');
                badge.setAttribute('x', String(x));
                badge.setAttribute('y', String(y - 16));
                badge.setAttribute('text-anchor', 'middle');
                badge.setAttribute('font-family', 'Courier New, monospace');
                badge.setAttribute('font-size', '9');
                badge.setAttribute('fill', canReach ? '#ffcc00' : '#443300');
                badge.textContent = `${fuelCost}F`;
                svg.appendChild(badge);
            }
        });
    }
    // ── STATION UI ───────────────────────────────────────────────────────────
    function showStationModal() {
        const sys = systems[state.currentSystem];
        document.getElementById('station-name').textContent =
            `${sys.name} — DOCKING BAY`;
        document.getElementById('station-system-label').textContent =
            `SYSTEM: ${sys.name}`;
        refreshStationModal();
        document.getElementById('station-modal').classList.add('active');
    }
    function hideStationModal() {
        document.getElementById('station-modal').classList.remove('active');
    }
    function cargoTotal() {
        return GOODS_NAMES.reduce((s, g) => s + (state.cargo[g] || 0), 0);
    }
    function cargoMax() {
        return CARGO_MAXES[state.upgrades.cargoHold];
    }
    function refreshStationModal() {
        const sys = systems[state.currentSystem];
        document.getElementById('station-credits-display').textContent =
            `CR: ${state.credits}`;
        // Trade rows
        const tradeDiv = document.getElementById('trade-rows');
        tradeDiv.innerHTML = '';
        sys.goods.forEach(good => {
            const price = goodPrice(good);
            const held = state.cargo[good.name] || 0;
            const cMax = cargoMax();
            const cUsed = cargoTotal();
            const canBuy = state.credits >= price && cUsed < cMax;
            const canSell = held > 0;
            const row = document.createElement('div');
            row.className = 'trade-row';
            row.innerHTML = `
        <span class="good-name">${good.name}</span>
        <span class="price">${price} CR</span>
        <span class="qty">${held}</span>
        <button class="btn" ${canBuy ? '' : 'disabled'} data-buy="${good.name}">BUY</button>
        <button class="btn" ${canSell ? '' : 'disabled'} data-sell="${good.name}">SELL</button>
      `;
            tradeDiv.appendChild(row);
            row.querySelector('[data-buy]').addEventListener('click', () => {
                const price2 = goodPrice(good);
                const qty = Math.min(5, cargoMax() - cargoTotal(), Math.floor(state.credits / price2));
                if (qty <= 0)
                    return;
                const cost = playerBuysGood(good, qty);
                state.credits -= cost;
                state.cargo[good.name] = (state.cargo[good.name] || 0) + qty;
                refreshStationModal();
                updateHUD();
            });
            row.querySelector('[data-sell]').addEventListener('click', () => {
                const held2 = state.cargo[good.name] || 0;
                const qty = Math.min(5, held2);
                if (qty <= 0)
                    return;
                const revenue = playerSellsGood(good, qty);
                state.credits += revenue;
                state.cargo[good.name] -= qty;
                refreshStationModal();
                updateHUD();
            });
        });
        // Upgrade rows
        const upgradeDiv = document.getElementById('upgrade-rows');
        upgradeDiv.innerHTML = '';
        UPGRADE_DEFS.forEach(def => {
            const tier = state.upgrades[def.key];
            const maxed = tier >= 3;
            const cost = maxed ? 0 : def.costs[tier];
            const canBuy2 = !maxed && state.credits >= cost;
            const pips = [0, 1, 2, 3].map(t => `<span class="tier-pip ${t <= tier ? 'filled' : ''}"></span>`).join('');
            const row = document.createElement('div');
            row.className = 'upgrade-row';
            row.innerHTML = `
        <div>
          <div style="font-size:12px;letter-spacing:0.1em;">${def.label}</div>
          <div style="font-size:10px;color:#446644;margin-top:3px;">${def.desc[tier]}</div>
          <div class="upgrade-tier" style="margin-top:5px;">${pips}</div>
        </div>
        <div style="font-size:11px;color:${maxed ? '#33ff66' : '#ffcc00'};">
          ${maxed ? 'MAXED' : cost + ' CR'}
        </div>
        <button class="btn ${canBuy2 ? 'highlight' : ''}" ${canBuy2 ? '' : 'disabled'} data-upgrade="${def.key}">
          ${maxed ? '——' : 'UPGRADE'}
        </button>
      `;
            upgradeDiv.appendChild(row);
            if (canBuy2) {
                row.querySelector('[data-upgrade]').addEventListener('click', () => {
                    state.credits -= cost;
                    state.upgrades[def.key]++;
                    refreshStationModal();
                    updateHUD();
                    checkWin();
                });
            }
        });
        // Cargo detail
        document.getElementById('cargo-detail').textContent =
            `CARGO: ${cargoTotal()} / ${cargoMax()} UNITS`;
        // Fuel panel
        document.getElementById('fuel-detail').textContent =
            `FUEL: ${Math.floor(state.fuel)} / ${state.fuelMax} UNITS\n10 units = 50 CR`;
        const fillCost = Math.ceil((state.fuelMax - state.fuel) / 10) * 50;
        document.getElementById('buy-fuel-max').textContent =
            `FILL TANK — ${fillCost} CR`;
    }
    // Fuel buttons
    document.getElementById('buy-fuel-10').addEventListener('click', () => {
        if (state.credits < 50)
            return;
        const add = Math.min(10, state.fuelMax - state.fuel);
        if (add <= 0)
            return;
        state.fuel += add;
        state.credits -= 50;
        refreshStationModal();
        updateHUD();
    });
    document.getElementById('buy-fuel-50').addEventListener('click', () => {
        if (state.credits < 200)
            return;
        const add = Math.min(50, state.fuelMax - state.fuel);
        if (add <= 0)
            return;
        state.fuel = Math.min(state.fuelMax, state.fuel + 50);
        state.credits -= 200;
        refreshStationModal();
        updateHUD();
    });
    document.getElementById('buy-fuel-max').addEventListener('click', () => {
        const add = state.fuelMax - state.fuel;
        if (add <= 0)
            return;
        const cost = Math.ceil(add / 10) * 50;
        if (state.credits < cost)
            return;
        state.fuel = state.fuelMax;
        state.credits -= cost;
        refreshStationModal();
        updateHUD();
    });
    document.getElementById('undock-btn').addEventListener('click', undock);
    document.getElementById('starmap-close-btn').addEventListener('click', closeStarmap);
    document.getElementById('warp-confirm-btn').addEventListener('click', () => {
        if (selectedWarpTarget < 0)
            return;
        initiateWarp(selectedWarpTarget);
    });
    // Keyboard events
    document.addEventListener('keydown', e => {
        if (e.code === 'KeyF') {
            if (state.docked) {
                undock();
                return;
            }
            if (state.warpReady)
                return;
            const sc = scenes[state.currentSystem];
            const dist = camera.position.distanceTo(sc.stationPos);
            if (dist < DOCK_RANGE)
                dock();
        }
        if (e.code === 'KeyM') {
            if (starmapOpen) {
                closeStarmap();
                return;
            }
            if (state.warpReady && !state.docked)
                openStarmap();
        }
        if (e.code === 'Escape') {
            if (starmapOpen) {
                closeStarmap();
                return;
            }
        }
    });
    // ── WIN CHECK ────────────────────────────────────────────────────────────
    function checkWin() {
        const u = state.upgrades;
        if (u.cargoHold >= 3 && u.engineSpeed >= 3 && u.fuelEfficiency >= 3 && u.hullDurability >= 3) {
            hideStationModal();
            document.getElementById('win-screen').classList.add('active');
        }
    }
    // ── HUD UPDATE ───────────────────────────────────────────────────────────
    function updateHUD() {
        document.getElementById('hud-credits').textContent = `CR: ${state.credits}`;
        document.getElementById('hud-system').textContent = systems[state.currentSystem].name;
        document.getElementById('hud-cargo').textContent =
            `CARGO: ${cargoTotal()}/${cargoMax()}  |  FUEL: ${Math.floor(state.fuel)}`;
        document.getElementById('hud-system-detail').textContent =
            `SYSTEM: ${systems[state.currentSystem].name}`;
    }
    function updateProximityHUD(distStation, distBeacon) {
        const el = document.getElementById('proximity-prompt');
        if (state.docked) {
            el.textContent = '';
            return;
        }
        if (distStation < DOCK_RANGE) {
            el.textContent = 'DOCK [F]';
        }
        else if (distBeacon < WARP_RANGE) {
            state.warpReady = true;
            el.textContent = 'WARP READY [M]';
        }
        else {
            state.warpReady = false;
            el.textContent = '';
        }
    }
    // ── RESIZE ───────────────────────────────────────────────────────────────
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
    // ── START OVERLAY ────────────────────────────────────────────────────────
    const startOverlay = document.getElementById('start-overlay');
    let gameStarted = false;
    startOverlay.addEventListener('click', () => {
        startOverlay.style.display = 'none';
        gameStarted = true;
        state.docked = true;
        showStationModal();
    });
    // ── MAIN LOOP ─────────────────────────────────────────────────────────────
    const clock = new THREE.Clock();
    let frameCount = 0;
    function tick() {
        requestAnimationFrame(tick);
        const dt = clock.getDelta();
        frameCount++;
        if (!gameStarted) {
            renderer.render(scene, camera);
            return;
        }
        // Economy tick (every 300 frames)
        if (frameCount % 300 === 0)
            tickEconomy(systems);
        const sc = scenes[state.currentSystem];
        // ── FLIGHT PHYSICS ──────────────────────────────────────────────────
        if (!state.docked && !starmapOpen) {
            const speed = ENGINE_SPEEDS[state.upgrades.engineSpeed];
            const forward = new THREE.Vector3();
            const right = new THREE.Vector3();
            const up = new THREE.Vector3();
            camera.getWorldDirection(forward);
            camera.getWorldDirection(right); // will be overwritten
            up.set(0, 1, 0);
            right.crossVectors(forward, up).normalize();
            // Target velocity from input
            const targetVel = new THREE.Vector3();
            if (keys['KeyW'])
                targetVel.addScaledVector(forward, 1);
            if (keys['KeyS'])
                targetVel.addScaledVector(forward, -1);
            if (keys['KeyA'])
                targetVel.addScaledVector(right, -1);
            if (keys['KeyD'])
                targetVel.addScaledVector(right, 1);
            if (targetVel.lengthSq() > 0)
                targetVel.normalize().multiplyScalar(speed);
            // Roll
            if (keys['KeyQ'])
                euler.z += 0.015;
            if (keys['KeyE'])
                euler.z -= 0.015;
            if (keys['KeyQ'] || keys['KeyE'])
                camera.quaternion.setFromEuler(euler);
            // Arcade-feel: immediate velocity change with slight lerp
            velocity.lerp(targetVel, 0.18);
            camera.position.addScaledVector(velocity, dt);
            // Speed HUD
            document.getElementById('hud-speed').textContent =
                `SPD: ${Math.round(velocity.length())}`;
            // Proximity checks
            const distStation = camera.position.distanceTo(sc.stationPos);
            const distBeacon = camera.position.distanceTo(sc.beaconPos);
            updateProximityHUD(distStation, distBeacon);
        }
        // ── BEACON PULSE ──────────────────────────────────────────────────
        const beaconGroup = sc.beacon;
        beaconGroup.pulseT = (beaconGroup.pulseT || 0) + dt * 1.4;
        const pulse = 0.85 + Math.sin(beaconGroup.pulseT) * 0.15;
        beaconGroup.scale.setScalar(pulse);
        beaconGroup.rotation.y += dt * 0.4;
        // ── PLANET ORBIT ─────────────────────────────────────────────────
        sc.planet.position.x = sc.stationPos.x + 600 + Math.cos(frameCount * 0.0003) * 80;
        sc.planet.position.z = sc.stationPos.z - 1200 + Math.sin(frameCount * 0.0003) * 80;
        // ── STATION SLOW ROTATION ────────────────────────────────────────
        sc.station.rotation.y += dt * 0.04;
        // ── NPC SHIPS ────────────────────────────────────────────────────
        sc.npcs.forEach(npc => {
            // Avoidance
            const toPlayer = new THREE.Vector3().subVectors(camera.position, npc.mesh.position);
            const distToPlayer = toPlayer.length();
            if (npc.type === 'orbiter') {
                npc.t += npc.speed;
                const r = npc.orbitRadius;
                const center = npc.orbitAxis; // stationPos
                npc.mesh.position.set(center.x + Math.cos(npc.t) * r, center.y + Math.sin(npc.t * 0.3) * 20, center.z + Math.sin(npc.t) * r);
                // Face direction of travel
                const dx = -Math.sin(npc.t) * r;
                const dz = Math.cos(npc.t) * r;
                npc.mesh.rotation.y = Math.atan2(dx, dz);
                if (distToPlayer < NPC_AVOID_RANGE) {
                    npc.mesh.position.addScaledVector(toPlayer.negate().normalize(), 2);
                }
            }
            else {
                // Patrol
                npc.t += npc.speed;
                if (npc.t > 1)
                    npc.t = 0;
                const pDir = npc.t < 0.5 ? 1 : -1; // 0-0.5 station->beacon, 0.5-1 back
                const progress = npc.t < 0.5 ? npc.t * 2 : (npc.t - 0.5) * 2;
                const patOff = npc.mesh.patrolOffset || new THREE.Vector3();
                const targetPos = new THREE.Vector3().lerpVectors(pDir === 1 ? sc.stationPos : sc.beaconPos, pDir === 1 ? sc.beaconPos : sc.stationPos, progress).add(patOff);
                // Avoidance push
                if (distToPlayer < NPC_AVOID_RANGE) {
                    targetPos.addScaledVector(toPlayer.negate().normalize(), 3);
                }
                npc.mesh.position.lerp(targetPos, 0.02);
                // Face direction
                const dir = new THREE.Vector3().subVectors(targetPos, npc.mesh.position);
                if (dir.lengthSq() > 0.01) {
                    const angle = Math.atan2(dir.x, dir.z);
                    npc.mesh.rotation.y = angle;
                }
            }
        });
        // ── STARFIELD follows camera ──────────────────────────────────────
        starfield.position.copy(camera.position);
        renderer.render(scene, camera);
    }
    updateHUD();
    tick();
})();
