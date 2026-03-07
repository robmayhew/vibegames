import type { IPlayerState } from '@space/core';

export function cargoTotal(state: IPlayerState): number {
  return state.cargo.reduce((sum, item) => sum + item.quantity, 0);
}
