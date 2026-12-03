import type { Costume, SaveState } from './state';

/** The seal's costumes, in the shop's order, and what each costume costs in fish. */
export const COSTUMES: Costume[] = ['scarf', 'bow-tie', 'sweatband', 'swim-cap', 'goggles', 'medal'];
export const COSTUME_PRICES: Record<Costume, number> = { scarf: 80, 'bow-tie': 80, sweatband: 120, 'swim-cap': 120, goggles: 160, medal: 200 };

/** Buys a costume with fish, once, and puts it on the seal; without the fish, or when already bought, changes nothing. */
export function buyCostume(state: SaveState, costume: Costume): SaveState {
  const price = COSTUME_PRICES[costume];
  if (state.costumes.includes(costume) || state.fish < price) return state;
  return { ...state, fish: state.fish - price, costumes: [...state.costumes, costume], costume };
}

/** Puts on a costume the player owns, or takes it off (null); any other costume changes nothing. */
export function wearCostume(state: SaveState, costume: Costume | null): SaveState {
  if (costume !== null && !state.costumes.includes(costume)) return state;
  return { ...state, costume };
}
