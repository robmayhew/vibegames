import * as THREE from 'three';
import type { IRenderer } from '@space/core';
import { FixedTimestepLoop } from './loop';

export class Renderer implements IRenderer {
  readonly scene: THREE.Scene = new THREE.Scene();
  private webgl!: THREE.WebGLRenderer;
  private _camera!: THREE.PerspectiveCamera;
  private loop?: FixedTimestepLoop;
  private onFixedUpdate?: (dt: number) => void;

  get camera(): THREE.PerspectiveCamera {
    return this._camera;
  }

  init(canvas: HTMLCanvasElement): void {
    this.webgl = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.webgl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.webgl.setSize(canvas.clientWidth, canvas.clientHeight, false);
    this.webgl.shadowMap.enabled = true;
    this.webgl.shadowMap.type = THREE.PCFSoftShadowMap;

    this._camera = new THREE.PerspectiveCamera(70, canvas.clientWidth / canvas.clientHeight, 0.1, 50000);
    this._camera.position.set(0, 8, 25);

    this.scene.background = new THREE.Color(0x010108);
    this.scene.fog = new THREE.FogExp2(0x010108, 0.000015);

    const ambient = new THREE.AmbientLight(0x112244, 1.5);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.5);
    sun.position.set(500, 300, 200);
    sun.castShadow = true;
    this.scene.add(ambient, sun);

    this.addStarfield();

    this.loop = new FixedTimestepLoop(
      (dt) => this.onFixedUpdate?.(dt),
      () => this.render(),
    );
    this.loop.start();

    window.addEventListener('resize', this.handleResize);
  }

  setUpdateCallback(fn: (dt: number) => void): void {
    this.onFixedUpdate = fn;
  }

  render(): void {
    if (this.webgl && this._camera) {
      this.webgl.render(this.scene, this._camera);
    }
  }

  dispose(): void {
    this.loop?.stop();
    window.removeEventListener('resize', this.handleResize);
    this.webgl?.dispose();
  }

  private addStarfield(): void {
    const count = 10000;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 20000 + Math.random() * 10000;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false });
    this.scene.add(new THREE.Points(geo, mat));
  }

  private handleResize = (): void => {
    const canvas = this.webgl.domElement;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    this._camera.aspect = w / h;
    this._camera.updateProjectionMatrix();
    this.webgl.setSize(w, h, false);
  };
}
