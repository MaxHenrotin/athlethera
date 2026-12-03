import { describe, expect, it } from 'vitest';
import { stateWith } from '../test/fixtures';
import { buyCostume, COSTUME_PRICES, COSTUMES, wearCostume } from './costumes';

describe('buyCostume', () => {
  it('trades fish for a costume, which the seal wears at once', () => {
    const price = COSTUME_PRICES.scarf;
    expect(buyCostume(stateWith({ fish: price + 5 }), 'scarf')).toMatchObject({ fish: 5, costumes: ['scarf'], costume: 'scarf' });
  });
  it('needs the fish', () => {
    const poor = stateWith({ fish: COSTUME_PRICES.medal - 1 });
    expect(buyCostume(poor, 'medal')).toBe(poor);
  });
  it('buys each costume once', () => {
    const owner = stateWith({ fish: 1000, costumes: ['scarf'], costume: null });
    expect(buyCostume(owner, 'scarf')).toBe(owner);
  });
  it('sells six costumes, the cheapest within a couple of days of exercise', () => {
    expect(COSTUMES).toEqual(['scarf', 'bow-tie', 'sweatband', 'swim-cap', 'goggles', 'medal']);
    expect(Math.min(...Object.values(COSTUME_PRICES))).toBeLessThanOrEqual(100);
  });
});

describe('wearCostume', () => {
  it('puts on a costume the player owns, or takes it off', () => {
    const owner = stateWith({ costumes: ['scarf', 'medal'], costume: 'scarf' });
    expect(wearCostume(owner, 'medal').costume).toBe('medal');
    expect(wearCostume(owner, null).costume).toBeNull();
  });
  it('never puts on a costume the player does not own', () => {
    const owner = stateWith({ costumes: ['scarf'], costume: null });
    expect(wearCostume(owner, 'goggles')).toBe(owner);
  });
});
