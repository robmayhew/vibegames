import * as THREE from 'three';
import type { Transform } from '@space/core';

const CAMERA_DISTANCE = 30;
const CAMERA_HEIGHT = 8;
const CAMERA_LERP = 0.08;

// Rumble: layered low-frequency oscillators simulating engine vibration.
// Each axis gets a different phase and frequency so motion feels organic.
const RUMBLE = [
  // [xFreq, yFreq, zFreq, xPhase, yPhase, zPhase, amplitude]
  [2.3, 1.7, 3.1, 0.0,  1.2, 2.4, 0.18],
  [1.1, 2.9, 1.5, 0.7,  2.1, 0.3, 0.12],
  [3.7, 1.3, 2.7, 1.4,  0.5, 1.8, 0.08],
];

// Smoothly blend shake intensity so it fades in/out rather than snapping.
let shakeIntensity = 0;

export function updateChaseCamera(
  camera: THREE.PerspectiveCamera,
  playerTransform: Transform,
  thrust: boolean,
  t: number,
): void {
  const { position, rotation } = playerTransform;
  const yaw = rotation.y;
  const pitch = rotation.x;

  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fwd = { x: -sy * cp, y: sp, z: -cy * cp };

  const targetPos = new THREE.Vector3(
    position.x + fwd.x * CAMERA_DISTANCE,
    position.y + fwd.y * CAMERA_DISTANCE + CAMERA_HEIGHT,
    position.z + fwd.z * CAMERA_DISTANCE,
  );

  camera.position.lerp(targetPos, CAMERA_LERP);

  const lookAt = new THREE.Vector3(
    position.x - fwd.x * 20,
    position.y - fwd.y * 20,
    position.z - fwd.z * 20,
  );

  // Fade intensity toward target (0 or 1) for smooth onset/decay
  const targetIntensity = thrust ? 1.0 : 0.0;
  shakeIntensity += (targetIntensity - shakeIntensity) * 0.06;

  if (shakeIntensity > 0.001) {
    let ox = 0, oy = 0, oz = 0;
    for (const [xf, yf, zf, xp, yp, zp, amp] of RUMBLE) {
      ox += Math.sin(t * xf + xp) * (amp as number);
      oy += Math.sin(t * yf + yp) * (amp as number) * 0.5; // less vertical
      oz += Math.sin(t * zf + zp) * (amp as number) * 0.3;
    }
    camera.position.x += ox * shakeIntensity;
    camera.position.y += oy * shakeIntensity;
    camera.position.z += oz * shakeIntensity;
  }

  camera.lookAt(lookAt);
}
