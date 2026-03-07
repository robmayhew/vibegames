// ============================================================
// Primitives
// ============================================================

export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export interface Transform {
  position: Vector3Like;
  rotation: Vector3Like;
  scale: Vector3Like;
}

export interface BoundingBox {
  min: Vector3Like;
  max: Vector3Like;
}

// ============================================================
// Base Contracts
// ============================================================

export interface IEntity {
  id: string;
  transform: Transform;
  update(dt: number): void;
}

export interface ISystem {
  name: string;
  init(): void;
  update(dt: number): void;
  dispose(): void;
}

export interface IRenderer {
  init(canvas: HTMLCanvasElement): void;
  render(): void;
  dispose(): void;
}

export interface IPhysicsBody {
  mass: number;
  velocity: Vector3Like;
  applyForce(v: Vector3Like): void;
}

export interface IUILayer {
  mount(root: HTMLElement): void;
  unmount(): void;
}

export interface IAudioManager {
  play(id: string, position?: Vector3Like): void;
  setListener(t: Transform): void;
}

// ============================================================
// Enums
// ============================================================

export enum GameState {
  LOADING = 'LOADING',
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  DOCKED = 'DOCKED',
  GAMEOVER = 'GAMEOVER',
}

export enum OreType {
  IRON = 'IRON',
  NICKEL = 'NICKEL',
  GOLD = 'GOLD',
  PLATINUM = 'PLATINUM',
  SILICATE = 'SILICATE',
}

export enum ShipType {
  KESTREL = 'KESTREL',
  HAULER_MK1 = 'HAULER_MK1',
  DEEP_MINER = 'DEEP_MINER',
  FREIGHTER = 'FREIGHTER',
}

export enum UpgradeType {
  CARGO_HOLD = 'CARGO_HOLD',
  MINING_LASER = 'MINING_LASER',
  FUEL_TANK = 'FUEL_TANK',
  JUMP_DRIVE = 'JUMP_DRIVE',
  ENGINE_TUNING = 'ENGINE_TUNING',
  HULL_PLATING = 'HULL_PLATING',
  AUTO_REPAIR = 'AUTO_REPAIR',
}

export enum ComponentType {
  JUMP_DRIVE = 'JUMP_DRIVE',
  MINING_LASER = 'MINING_LASER',
  ENGINE = 'ENGINE',
  HULL = 'HULL',
  FUEL_SYSTEM = 'FUEL_SYSTEM',
}

// ============================================================
// Economy
// ============================================================

export interface ICargoItem {
  ore: OreType;
  quantity: number;
}

export interface ICommodityPrice {
  ore: OreType;
  buyPrice: number;
  sellPrice: number;
}

export interface IMarket {
  stationId: string;
  prices: ICommodityPrice[];
  lastUpdated: number;
}

// ============================================================
// World
// ============================================================

export interface IAsteroid extends IEntity {
  oreType: OreType;
  mass: number;
  depleted: boolean;
}

export interface IAsteroidBelt {
  id: string;
  systemId: string;
  asteroids: IAsteroid[];
}

export interface IStationDef {
  id: string;
  systemId: string;
  name: string;
  position: Vector3Like;
  market: IMarket;
}

export interface IStarSystemDef {
  id: string;
  name: string;
  position: Vector3Like;
  stations: IStationDef[];
  belts: IAsteroidBelt[];
  discovered: boolean;
}

export interface IGalaxy {
  systems: IStarSystemDef[];
  seed: number;
}

export interface IWorld {
  generate(seed: number): IGalaxy;
  getEntities(): IEntity[];
}

// ============================================================
// Player / Ship
// ============================================================

export interface IShipStats {
  type: ShipType;
  cargoCapacity: number;
  fuelCapacity: number;
  jumpRange: number;
  speed: number;
}

export interface IComponentHealth {
  component: ComponentType;
  health: number;
}

export interface IPlayerState {
  shipStats: IShipStats;
  upgrades: UpgradeType[];
  components: IComponentHealth[];
  cargo: ICargoItem[];
  credits: number;
  fuel: number;
  currentSystemId: string;
  currentStationId: string | null;
}

export interface IPlayer extends IEntity {
  state: IPlayerState;
  mine(asteroid: IAsteroid, dt: number): void;
  jump(targetSystemId: string): void;
}

// ============================================================
// Config / Save
// ============================================================

export interface GameConfig {
  seed: number;
  playerStartPosition: Vector3Like;
  renderDistance: number;
  audioEnabled: boolean;
  startingSystemId: string;
}

export interface SaveData {
  playerState: IPlayerState;
  galaxy: IGalaxy;
  timestamp: number;
}
