import { milestoneBonus } from './milestones';
import type { Reward, SaveState } from './state';

/** The fish the rewards hold: each exercise's, the day's goal and the badge's. */
export const rewardFish = (rewards: Reward[]) =>
  rewards.reduce((sum, r) => sum + r.fish + r.goal + milestoneBonus(r.milestone), 0);

/** Opens the chest: pays the fish of `rewards` (every reward in it by default) and takes them out. */
export function openChest(state: SaveState, rewards = state.chest): SaveState {
  if (rewards.length === 0) return state;
  return { ...state, fish: state.fish + rewardFish(rewards), chest: state.chest.filter((r) => !rewards.includes(r)) };
}

/** Pays on its own what earlier days left in the chest, so the chest only ever holds today's rewards. */
export const settleChest = (state: SaveState, today: string) => openChest(state, state.chest.filter((r) => r.day < today));
