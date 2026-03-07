import { GameState } from '@space/core';

type Listener = (next: GameState, prev: GameState) => void;

const VALID_TRANSITIONS: Partial<Record<GameState, GameState[]>> = {
  [GameState.LOADING]: [GameState.MENU],
  [GameState.MENU]: [GameState.PLAYING],
  [GameState.PLAYING]: [GameState.PAUSED, GameState.DOCKED, GameState.GAMEOVER],
  [GameState.PAUSED]: [GameState.PLAYING, GameState.MENU],
  [GameState.DOCKED]: [GameState.PLAYING],
  [GameState.GAMEOVER]: [GameState.MENU],
};

export class StateMachine {
  private current: GameState = GameState.LOADING;
  private listeners: Listener[] = [];

  get state(): GameState {
    return this.current;
  }

  is(state: GameState): boolean {
    return this.current === state;
  }

  transition(next: GameState): boolean {
    const allowed = VALID_TRANSITIONS[this.current] ?? [];
    if (!allowed.includes(next)) return false;
    const prev = this.current;
    this.current = next;
    this.listeners.forEach((fn) => fn(next, prev));
    return true;
  }

  force(next: GameState): void {
    const prev = this.current;
    this.current = next;
    this.listeners.forEach((fn) => fn(next, prev));
  }

  on(fn: Listener): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((l) => l !== fn); };
  }
}
