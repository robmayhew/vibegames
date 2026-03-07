import type { ISystem } from '@space/core';
import type { SphereBody } from './collision';
import { detectCollisions } from './collision';

export class PhysicsSystem implements ISystem {
  readonly name = 'physics';
  private bodies: SphereBody[] = [];
  private drag = 0.98;

  init(): void {}

  addBody(body: SphereBody): void {
    this.bodies.push(body);
  }

  removeBody(id: string): void {
    this.bodies = this.bodies.filter((b) => b.id !== id);
  }

  getBody(id: string): SphereBody | undefined {
    return this.bodies.find((b) => b.id === id);
  }

  update(dt: number): void {
    for (const body of this.bodies) {
      body.position.x += body.velocity.x * dt;
      body.position.y += body.velocity.y * dt;
      body.position.z += body.velocity.z * dt;

      // Apply drag
      body.velocity.x *= this.drag;
      body.velocity.y *= this.drag;
      body.velocity.z *= this.drag;
    }
    detectCollisions(this.bodies);
  }

  dispose(): void {
    this.bodies = [];
  }
}
