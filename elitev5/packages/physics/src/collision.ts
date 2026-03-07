import type { Vector3Like } from '@space/core';

export interface SphereBody {
  id: string;
  position: Vector3Like;
  velocity: Vector3Like;
  radius: number;
  mass: number;
  onCollide?: (otherId: string) => void;
}

function dist2(a: Vector3Like, b: Vector3Like): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export function detectCollisions(bodies: SphereBody[]): void {
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i];
      const b = bodies[j];
      const minDist = a.radius + b.radius;
      if (dist2(a.position, b.position) < minDist * minDist) {
        resolveCollision(a, b);
        a.onCollide?.(b.id);
        b.onCollide?.(a.id);
      }
    }
  }
}

function resolveCollision(a: SphereBody, b: SphereBody): void {
  const dx = b.position.x - a.position.x;
  const dy = b.position.y - a.position.y;
  const dz = b.position.z - a.position.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;
  const nz = dz / dist;

  const relVx = a.velocity.x - b.velocity.x;
  const relVy = a.velocity.y - b.velocity.y;
  const relVz = a.velocity.z - b.velocity.z;
  const dot = relVx * nx + relVy * ny + relVz * nz;
  if (dot <= 0) return;

  const restitution = 0.3;
  const totalMass = a.mass + b.mass;
  const impulse = (-(1 + restitution) * dot) / totalMass;

  a.velocity.x += impulse * b.mass * nx;
  a.velocity.y += impulse * b.mass * ny;
  a.velocity.z += impulse * b.mass * nz;
  b.velocity.x -= impulse * a.mass * nx;
  b.velocity.y -= impulse * a.mass * ny;
  b.velocity.z -= impulse * a.mass * nz;
}
