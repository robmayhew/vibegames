import * as THREE from 'three';
import type { IWorld, IGalaxy, IEntity, IStarSystemDef } from '@space/core';
import { generateGalaxy } from './generate';

const ORE_COLORS: Record<string, number> = {
  IRON: 0x888888, NICKEL: 0x99997a, GOLD: 0xddaa44,
  PLATINUM: 0xaaaacc, SILICATE: 0xbbaa99,
};

export class World implements IWorld {
  private galaxy!: IGalaxy;
  private entities: IEntity[] = [];
  private meshes: THREE.Object3D[] = [];

  generate(seed: number): IGalaxy {
    this.galaxy = generateGalaxy(seed);
    return this.galaxy;
  }

  getGalaxy(): IGalaxy {
    return this.galaxy;
  }

  getEntities(): IEntity[] {
    return this.entities;
  }

  getSystem(systemId: string): IStarSystemDef | undefined {
    return this.galaxy?.systems.find((s) => s.id === systemId);
  }

  loadSystem(systemId: string, scene: THREE.Scene): void {
    this.unloadCurrent(scene);
    const sys = this.getSystem(systemId);
    if (!sys) return;

    // Central star
    const starGeo = new THREE.SphereGeometry(35, 16, 16);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffdd88 });
    const star = new THREE.Mesh(starGeo, starMat);
    const starLight = new THREE.PointLight(0xfff4e0, 3, 3000);
    scene.add(star, starLight);
    this.meshes.push(star, starLight);

    // Asteroids
    for (const belt of sys.belts) {
      for (const ast of belt.asteroids) {
        const size = Math.cbrt(ast.mass) * 0.7;
        const geo = new THREE.IcosahedronGeometry(size, 0);
        const mat = new THREE.MeshStandardMaterial({
          color: ORE_COLORS[ast.oreType] ?? 0x888888,
          roughness: 0.9, metalness: 0.1,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(ast.transform.position.x, ast.transform.position.y, ast.transform.position.z);
        mesh.castShadow = true;
        mesh.userData['entityId'] = ast.id;
        scene.add(mesh);
        this.meshes.push(mesh);
        this.entities.push(ast);
      }
    }

    // Stations
    for (const station of sys.stations) {
      const group = new THREE.Group();

      const hullMat = new THREE.MeshStandardMaterial({ color: 0x8899bb, metalness: 0.7, roughness: 0.3, emissive: 0x223355, emissiveIntensity: 0.4 });
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x99aacc, metalness: 0.8, roughness: 0.2, emissive: 0x334466, emissiveIntensity: 0.3 });
      const windowMat = new THREE.MeshStandardMaterial({ color: 0xfff0aa, emissive: 0xffcc44, emissiveIntensity: 2.5 });
      const dockLightMat = new THREE.MeshStandardMaterial({ color: 0x44ffcc, emissive: 0x44ffcc, emissiveIntensity: 3 });
      const warnMat = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0xff6600, emissiveIntensity: 3 });

      // Main body
      const body = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 40, 12), hullMat);
      group.add(body);

      // Rotating ring
      const ring = new THREE.Mesh(new THREE.TorusGeometry(20, 3.5, 10, 24), ringMat);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);

      // Top and bottom caps (flat discs)
      const capMat = new THREE.MeshStandardMaterial({ color: 0x667799, metalness: 0.6, roughness: 0.4, emissive: 0x223355, emissiveIntensity: 0.3 });
      const capGeo = new THREE.CylinderGeometry(8, 8, 2, 12);
      const topCap = new THREE.Mesh(capGeo, capMat);
      topCap.position.y = 21;
      const botCap = new THREE.Mesh(capGeo, capMat);
      botCap.position.y = -21;
      group.add(topCap, botCap);

      // Docking bay glow strips (around the equator)
      const stripGeo = new THREE.TorusGeometry(8.5, 0.5, 6, 12);
      for (const y of [8, -8]) {
        const strip = new THREE.Mesh(stripGeo, dockLightMat);
        strip.rotation.x = Math.PI / 2;
        strip.position.y = y;
        group.add(strip);
      }

      // Window rows
      const winGeo = new THREE.SphereGeometry(0.6, 6, 6);
      for (const y of [15, 5, -5, -15]) {
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          const win = new THREE.Mesh(winGeo, windowMat);
          win.position.set(Math.cos(angle) * 8.4, y, Math.sin(angle) * 8.4);
          group.add(win);
        }
      }

      // Warning beacons (top and bottom)
      const beaconGeo = new THREE.SphereGeometry(1.2, 8, 8);
      const topBeacon = new THREE.Mesh(beaconGeo, warnMat);
      topBeacon.position.y = 23;
      const botBeacon = new THREE.Mesh(beaconGeo, warnMat);
      botBeacon.position.y = -23;
      group.add(topBeacon, botBeacon);

      // Bright point light to illuminate the station from within
      const stationLight = new THREE.PointLight(0xfff4cc, 4, 400);
      group.add(stationLight);

      // Softer fill light offset to one side for depth
      const fillLight = new THREE.PointLight(0x88aabb, 2, 300);
      fillLight.position.set(40, 20, 0);
      group.add(fillLight);

      group.position.set(station.position.x, station.position.y, station.position.z);
      scene.add(group);
      this.meshes.push(group);
    }
  }

  update(_dt: number): void {
    for (const entity of this.entities) {
      entity.update(_dt);
    }
  }

  syncMeshes(scene: THREE.Scene): void {
    for (const entity of this.entities) {
      const mesh = scene.getObjectByProperty('userData', { entityId: entity.id });
      if (mesh) {
        mesh.rotation.set(entity.transform.rotation.x, entity.transform.rotation.y, entity.transform.rotation.z);
      }
    }
    // Sync asteroid rotations directly via meshes array
    let entityIdx = 0;
    for (const mesh of this.meshes) {
      if (mesh instanceof THREE.Mesh && mesh.userData['entityId']) {
        const entity = this.entities[entityIdx++];
        if (entity) {
          mesh.rotation.set(entity.transform.rotation.x, entity.transform.rotation.y, entity.transform.rotation.z);
        }
      }
    }
  }

  private unloadCurrent(scene: THREE.Scene): void {
    for (const mesh of this.meshes) {
      scene.remove(mesh);
    }
    this.meshes = [];
    this.entities = [];
  }
}
