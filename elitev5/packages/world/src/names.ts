const PREFIXES = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta',
  'Tau', 'Omicron', 'Sigma', 'Proxima', 'Vega', 'Rigel',
  'Cygni', 'Eridani', 'Lyrae', 'Crucis',
];

const STATION_NAMES = [
  'Ironhold', 'Dustport', 'Goldspire', 'The Crucible',
  'New Meridian', 'Farpoint', 'The Smelter', 'Vantage',
  'Asteroid Base 7', 'Orbital Platform Keats', 'Haven Station',
  'The Boneyard', 'Forge Outpost', 'Deep Anchor',
];

export function makeSystemName(idx: number, pick: <T>(arr: T[]) => T): string {
  return `${pick(PREFIXES)} ${idx + 1}`;
}

export function makeStationName(pick: <T>(arr: T[]) => T): string {
  return pick(STATION_NAMES);
}
