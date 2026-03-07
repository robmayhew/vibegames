export type SoundId =
  | 'mining_laser'
  | 'jump_whoosh'
  | 'dock_clunk'
  | 'market_alert'
  | 'ambient_drone'
  | 'engine_hum'
  | 'asteroid_hit';

export interface SoundDef {
  id: SoundId;
  loop: boolean;
  baseFreq: number;
  type: OscillatorType;
  duration: number;
}

export const SOUND_DEFS: SoundDef[] = [
  { id: 'mining_laser', loop: true, baseFreq: 880, type: 'sawtooth', duration: 0 },
  { id: 'jump_whoosh', loop: false, baseFreq: 220, type: 'sine', duration: 1.5 },
  { id: 'dock_clunk', loop: false, baseFreq: 80, type: 'square', duration: 0.4 },
  { id: 'market_alert', loop: false, baseFreq: 660, type: 'sine', duration: 0.3 },
  { id: 'ambient_drone', loop: true, baseFreq: 55, type: 'sine', duration: 0 },
  { id: 'engine_hum', loop: true, baseFreq: 140, type: 'sawtooth', duration: 0 },
  { id: 'asteroid_hit', loop: false, baseFreq: 120, type: 'square', duration: 0.2 },
];
