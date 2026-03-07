import type { IPlayer, IPlayerState, IAsteroid, Transform, Vector3Like } from '@space/core';
import { ComponentType } from '@space/core';
import { InputHandler } from './input';
import { findMinableAsteroid, mineAsteroid } from './mining';
import { makeInitialPlayerState, getEffectiveSpeed } from './ship';

const PITCH_SPEED = 1.2;
const YAW_SPEED = 1.0;
const ROLL_SPEED = 0.8;
const BOOST_MULT = 2.2;
const FUEL_BURN = 2;
const JUMP_FUEL_COST = 20;

export class Player implements IPlayer {
  readonly id = 'player';
  transform: Transform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
  state: IPlayerState;
  readonly input = new InputHandler();

  // Euler angles for ship orientation
  private yaw = 0;
  private pitch = 0;

  constructor(startingSystemId: string) {
    this.state = makeInitialPlayerState(startingSystemId);
  }

  init(startPos: Vector3Like): void {
    this.transform.position = { ...startPos };
    this.input.init();
  }

  dispose(): void {
    this.input.dispose();
  }

  update(dt: number): void {
    this.input.update();
    this.applyRotation(dt);
    this.applyThrust(dt);
  }

  mine(asteroid: IAsteroid, dt: number): void {
    mineAsteroid(this.state, asteroid, dt);
  }

  jump(targetSystemId: string): void {
    const jumpHealth = this.state.components.find((c) => c.component === ComponentType.JUMP_DRIVE)?.health ?? 0;
    if (jumpHealth < 20) return;
    if (this.state.fuel < JUMP_FUEL_COST) return;

    this.state.fuel -= JUMP_FUEL_COST;
    this.state.currentSystemId = targetSystemId;
    this.state.currentStationId = null;

    // Jump damages components slightly
    const hull = this.state.components.find((c) => c.component === ComponentType.HULL);
    if (hull) hull.health = Math.max(0, hull.health - 2);
    const drive = this.state.components.find((c) => c.component === ComponentType.JUMP_DRIVE);
    if (drive) drive.health = Math.max(0, drive.health - 1);

    // Reset position after jump
    this.transform.position = { x: 0, y: 0, z: 0 };
  }

  getNearbyAsteroid(asteroids: IAsteroid[]): IAsteroid | null {
    return findMinableAsteroid(this.transform.position, asteroids);
  }

  private applyRotation(dt: number): void {
    const { pitchUp, pitchDown, yawLeft, yawRight } = this.input.state;
    if (pitchUp) this.pitch -= PITCH_SPEED * dt;
    if (pitchDown) this.pitch += PITCH_SPEED * dt;
    if (yawLeft) this.yaw += YAW_SPEED * dt;
    if (yawRight) this.yaw -= YAW_SPEED * dt;
    this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
    this.transform.rotation.x = this.pitch;
    this.transform.rotation.y = this.yaw;
  }

  private applyThrust(dt: number): void {
    const { thrust, boost } = this.input.state;
    if (!thrust || this.state.fuel <= 0) return;

    const speed = getEffectiveSpeed(this.state) * (boost ? BOOST_MULT : 1);
    const fuelCost = FUEL_BURN * (boost ? BOOST_MULT : 1) * dt;
    this.state.fuel = Math.max(0, this.state.fuel - fuelCost);

    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const fwd = { x: -sy * cp, y: sp, z: -cy * cp };

    this.transform.position.x -= fwd.x * speed * dt;
    this.transform.position.y -= fwd.y * speed * dt;
    this.transform.position.z -= fwd.z * speed * dt;
  }
}
