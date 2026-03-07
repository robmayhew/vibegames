import { App } from './App';
import type { GameConfig } from '@space/core';

const config: GameConfig = {
  seed: 42,
  playerStartPosition: { x: 0, y: 0, z: 300 },
  renderDistance: 5000,
  audioEnabled: true,
  startingSystemId: 'sys-0',
};

const app = new App();
app.init(config);

// Expose for debugging
(window as unknown as Record<string, unknown>)['voidTrader'] = app;
