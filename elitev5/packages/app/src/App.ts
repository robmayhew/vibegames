import * as THREE from 'three';
import type { GameConfig, IStationDef, ICargoItem } from '@space/core';
import { GameState } from '@space/core';
import { Renderer } from '@space/renderer';
import { World } from '@space/world';
import { Player } from '@space/player';
import { PhysicsSystem } from '@space/physics';
import { EconomySystem } from '@space/economy';
import { UILayer } from '@space/ui';
import { AudioManager } from '@space/audio';
import { StateMachine } from './StateMachine';
import { saveGame, loadGame, deleteSave, hasSave } from './saveLoad';
import { updateChaseCamera } from './camera';

const DOCK_RANGE = 120;
const AUTO_SAVE_INTERVAL = 60;

export class App {
  private renderer = new Renderer();
  private world = new World();
  private player!: Player;
  private physics = new PhysicsSystem();
  private economy = new EconomySystem();
  private ui = new UILayer();
  private audio = new AudioManager();
  private sm = new StateMachine();
  private config!: GameConfig;
  private autoSaveTimer = 0;
  private elapsedTime = 0;

  init(config: GameConfig): void {
    this.config = config;
    const canvas = document.getElementById('canvas') as HTMLCanvasElement;
    const uiRoot = document.getElementById('ui-root') as HTMLDivElement;

    this.renderer.init(canvas);
    this.ui.mount(uiRoot);
    if (config.audioEnabled) this.audio.init();

    const galaxy = this.world.generate(config.seed);
    this.economy.loadGalaxy(galaxy);
    this.ui.setGalaxy(galaxy);

    const save = loadGame();
    const startSystem = save?.playerState.currentSystemId ?? config.startingSystemId;
    this.player = new Player(startSystem);
    this.player.init(config.playerStartPosition);
    if (save) {
      Object.assign(this.player.state, save.playerState);
      // Restore discovered state
      for (const sys of save.galaxy.systems) {
        const live = galaxy.systems.find((s) => s.id === sys.id);
        if (live) live.discovered = sys.discovered;
      }
    }

    this.physics.init();
    this.world.loadSystem(startSystem, this.renderer.scene);
    this.markDiscovered(startSystem);

    this.ui.setCallbacks(
      (items) => this.onSell(items),
      (amount) => this.onRefuel(amount),
      () => this.onUndock(),
      (systemId) => this.onJumpRequest(systemId),
    );

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.ui.toggleControls();
    });

    this.renderer.setUpdateCallback((dt) => this.tick(dt));
    this.sm.transition(GameState.MENU);
    this.ui.showMenu(
      hasSave(),
      () => this.startNewGame(),
      () => this.startContinue(),
    );
  }

  private startNewGame(): void {
    deleteSave();
    this.player.dispose();
    const startSystem = this.config.startingSystemId;
    this.player = new Player(startSystem);
    this.player.init(this.config.playerStartPosition);
    this.world.loadSystem(startSystem, this.renderer.scene);
    this.markDiscovered(startSystem);
    this.ui.hideMenu();
    this.sm.transition(GameState.PLAYING);
  }

  private startContinue(): void {
    this.ui.hideMenu();
    this.sm.transition(GameState.PLAYING);
  }

  private tick(dt: number): void {
    if (this.sm.is(GameState.MENU) || this.sm.is(GameState.PAUSED) || this.sm.is(GameState.DOCKED)) return;
    if (!this.sm.is(GameState.PLAYING)) return;

    this.player.update(dt);
    this.physics.update(dt);
    this.world.update(dt);
    this.economy.update(dt);

    // Sync player mesh
    this.syncPlayerMesh(dt);

    // Chase camera
    this.elapsedTime += dt;
    updateChaseCamera(this.renderer.camera, this.player.transform, this.player.input.state.thrust, this.elapsedTime);

    // Audio listener
    this.audio.setListener(this.player.transform);

    // Mining
    this.handleMining(dt);

    // Docking check
    this.checkDocking();

    // Jump input
    this.handleJumpInput();

    // Map toggle
    if (this.player.input.state.map) this.ui.toggleMap();

    // UI update
    this.ui.update(this.player.state, this.sm.state, dt);

    // Auto-save
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= AUTO_SAVE_INTERVAL) {
      this.autoSaveTimer = 0;
      saveGame({ playerState: this.player.state, galaxy: this.world.getGalaxy(), timestamp: Date.now() });
    }
  }

  private shipGroup?: THREE.Group;
  private engineLights: THREE.PointLight[] = [];
  private engineGlowMeshes: THREE.Mesh[] = [];
  private enginePlaying = false;

  private buildShip(): THREE.Group {
    const group = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: 0x2a3a55, metalness: 0.85, roughness: 0.2 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x3a5080, metalness: 0.7, roughness: 0.3 });
    const windowMat = new THREE.MeshStandardMaterial({ color: 0x88eeff, emissive: 0x44bbff, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff2200, emissiveIntensity: 3 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x00ff44, emissive: 0x00ff44, emissiveIntensity: 3 });
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.9, roughness: 0.1 });

    // Main fuselage (cylinder along Z)
    const fuseGeo = new THREE.CylinderGeometry(3, 3, 14, 10);
    fuseGeo.rotateX(Math.PI / 2);
    group.add(new THREE.Mesh(fuseGeo, hullMat));

    // Nose cone (tip at +Z)
    const noseGeo = new THREE.ConeGeometry(3, 6, 10);
    noseGeo.rotateX(Math.PI / 2);
    const noseMesh = new THREE.Mesh(noseGeo, noseMat);
    noseMesh.position.z = 10;
    group.add(noseMesh);

    // Nacelles (port and starboard)
    for (const sx of [-5.5, 5.5]) {
      const nacGeo = new THREE.CylinderGeometry(1.2, 1.5, 9, 8);
      nacGeo.rotateX(Math.PI / 2);
      const nac = new THREE.Mesh(nacGeo, hullMat);
      nac.position.set(sx, -0.5, -0.5);
      group.add(nac);

      const nacNoseGeo = new THREE.ConeGeometry(1.2, 3.5, 8);
      nacNoseGeo.rotateX(Math.PI / 2);
      const nacNose = new THREE.Mesh(nacNoseGeo, noseMat);
      nacNose.position.set(sx, -0.5, 4.25);
      group.add(nacNose);

      // Exhaust ring
      const exhaustGeo = new THREE.CylinderGeometry(1.4, 1.0, 1, 8);
      exhaustGeo.rotateX(Math.PI / 2);
      const exhaustMesh = new THREE.Mesh(exhaustGeo, exhaustMat);
      exhaustMesh.position.set(sx, -0.5, -5);
      group.add(exhaustMesh);

      // Engine glow sphere
      const glowGeo = new THREE.SphereGeometry(0.9, 8, 8);
      const glowMat = new THREE.MeshStandardMaterial({ color: 0x2244ff, emissive: 0x2244ff, emissiveIntensity: 0, transparent: true, opacity: 0.8 });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      glowMesh.position.set(sx, -0.5, -5.6);
      group.add(glowMesh);
      this.engineGlowMeshes.push(glowMesh);

      const light = new THREE.PointLight(0x4488ff, 0, 25);
      light.position.set(sx, -0.5, -6.5);
      group.add(light);
      this.engineLights.push(light);
    }

    // Centre engine
    const cExhaustGeo = new THREE.CylinderGeometry(1.8, 1.2, 1.5, 8);
    cExhaustGeo.rotateX(Math.PI / 2);
    const cExhaust = new THREE.Mesh(cExhaustGeo, exhaustMat);
    cExhaust.position.set(0, 0, -7.5);
    group.add(cExhaust);

    const cGlowMat = new THREE.MeshStandardMaterial({ color: 0x2244ff, emissive: 0x2244ff, emissiveIntensity: 0, transparent: true, opacity: 0.8 });
    const cGlowMesh = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 8), cGlowMat);
    cGlowMesh.position.set(0, 0, -8.3);
    group.add(cGlowMesh);
    this.engineGlowMeshes.push(cGlowMesh);

    const cLight = new THREE.PointLight(0x4488ff, 0, 30);
    cLight.position.set(0, 0, -9.5);
    group.add(cLight);
    this.engineLights.push(cLight);

    // Windows
    const winGeo = new THREE.SphereGeometry(0.45, 8, 8);
    for (const [wx, wy, wz] of [[0, 3, 5], [0, 3, 1], [0, 3, -3]] as [number, number, number][]) {
      const win = new THREE.Mesh(winGeo, windowMat);
      win.position.set(wx, wy, wz);
      group.add(win);
    }

    // Running lights (port red, starboard green)
    const runGeo = new THREE.SphereGeometry(0.3, 6, 6);
    const portLight = new THREE.Mesh(runGeo, redMat);
    portLight.position.set(-6.8, -0.5, -2);
    group.add(portLight);

    const stbdLight = new THREE.Mesh(runGeo, greenMat);
    stbdLight.position.set(6.8, -0.5, -2);
    group.add(stbdLight);

    return group;
  }

  private syncPlayerMesh(dt: number): void {
    if (!this.shipGroup) {
      this.shipGroup = this.buildShip();
      this.renderer.scene.add(this.shipGroup);
    }
    const p = this.player.transform;
    this.shipGroup.position.set(p.position.x, p.position.y, p.position.z);
    this.shipGroup.rotation.set(p.rotation.x, p.rotation.y, p.rotation.z);

    // Engine glow on thrust
    const thrustOn = this.player.input.state.thrust;
    const lightIntensity = thrustOn ? 2.5 : 0;
    for (const l of this.engineLights) l.intensity = lightIntensity;
    for (const m of this.engineGlowMeshes) {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = thrustOn ? 3 : 0;
    }

    // Engine audio
    if (thrustOn) {
      if (!this.enginePlaying) { this.audio.play('engine_hum'); this.enginePlaying = true; }
    } else if (this.enginePlaying) {
      this.audio.stop('engine_hum'); this.enginePlaying = false;
    }
  }

  private miningLaserPlaying = false;
  private miningTimer = 0;
  private readonly MINE_CYCLE = 3;

  private handleMining(dt: number): void {
    const sys = this.world.getSystem(this.player.state.currentSystemId);
    const allAsteroids = sys?.belts.flatMap((b) => b.asteroids) ?? [];
    const target = this.player.getNearbyAsteroid(allAsteroids);
    if (target && this.player.input.state.mine) {
      this.player.mine(target, dt);
      this.miningTimer = (this.miningTimer + dt) % this.MINE_CYCLE;
      this.ui.showMiningTarget(target.oreType, this.miningTimer / this.MINE_CYCLE);
      if (!this.miningLaserPlaying) {
        this.audio.play('mining_laser', target.transform.position);
        this.miningLaserPlaying = true;
      }
    } else {
      this.miningTimer = 0;
      this.ui.hideMiningTarget();
      if (this.miningLaserPlaying) {
        this.audio.stop('mining_laser'); this.miningLaserPlaying = false;
      }
    }
  }

  private checkDocking(): void {
    if (!this.player.input.state.dock) return;
    const sys = this.world.getSystem(this.player.state.currentSystemId);
    if (!sys) return;
    const pp = this.player.transform.position;
    for (const station of sys.stations) {
      const sp = station.position;
      const d2 = (pp.x - sp.x) ** 2 + (pp.y - sp.y) ** 2 + (pp.z - sp.z) ** 2;
      if (d2 < DOCK_RANGE * DOCK_RANGE) {
        this.dockAt(station);
        return;
      }
    }
    this.ui.showAlert('No station in range');
  }

  private dockAt(station: IStationDef): void {
    this.player.state.currentStationId = station.id;
    this.sm.transition(GameState.DOCKED);
    this.audio.play('dock_clunk');
    this.ui.showDock(station, this.player.state);
  }

  private onUndock(): void {
    this.player.state.currentStationId = null;
    this.sm.transition(GameState.PLAYING);
    this.ui.hideDock();
  }

  private onSell(items: ICargoItem[]): void {
    const stationId = this.player.state.currentStationId;
    if (!stationId) return;
    const wholeitems = items.map((i) => ({ ...i, quantity: Math.floor(i.quantity) }));
    const earned = this.economy.sell(stationId, wholeitems);
    this.player.state.credits += earned;
    this.player.state.cargo = [];
    this.ui.showAlert(`Sold for ${earned} credits`);
    this.audio.play('market_alert');
    const sys = this.world.getSystem(this.player.state.currentSystemId);
    const station = sys?.stations.find((s) => s.id === stationId);
    if (station) this.ui.showDock(station, this.player.state);
  }

  private onRefuel(amount: number): void {
    const FUEL_PRICE = 5; // cr per unit
    const affordable = Math.floor(this.player.state.credits / FUEL_PRICE);
    const units = Math.min(amount, affordable);
    if (units <= 0) {
      this.ui.showAlert('Not enough credits to refuel');
      return;
    }
    const cost = Math.round(units * FUEL_PRICE);
    this.player.state.credits -= cost;
    this.player.state.fuel = Math.min(
      this.player.state.fuel + units,
      this.player.state.shipStats.fuelCapacity,
    );
    this.ui.showAlert(`Refueled ${Math.floor(units)} units for ${cost} credits`);
    const stationId = this.player.state.currentStationId;
    const sys = this.world.getSystem(this.player.state.currentSystemId);
    const station = sys?.stations.find((s) => s.id === stationId);
    if (station) this.ui.showDock(station, this.player.state);
  }

  private handleJumpInput(): void {
    if (!this.player.input.state.jump) return;
    const target = this.ui.getSelectedJumpTarget();
    if (!target) { this.ui.showAlert('Open map (M) and select target system'); return; }
    this.onJumpRequest(target);
  }

  private onJumpRequest(targetSystemId: string): void {
    if (targetSystemId === this.player.state.currentSystemId) return;
    if (this.player.state.fuel < 20) {
      this.ui.showAlert('Not enough fuel to jump');
      return;
    }
    this.ui.hideMap();
    this.player.jump(targetSystemId);
    this.world.loadSystem(targetSystemId, this.renderer.scene);
    this.markDiscovered(targetSystemId);
    this.audio.play('jump_whoosh');
    const sys = this.world.getSystem(targetSystemId);
    this.ui.showAlert(`Arrived: ${sys?.name ?? targetSystemId}`);
  }

  private markDiscovered(systemId: string): void {
    const sys = this.world.getSystem(systemId);
    if (sys) sys.discovered = true;
  }

  dispose(): void {
    this.player.dispose();
    this.physics.dispose();
    this.economy.dispose();
    this.ui.unmount();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
