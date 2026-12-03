import { describe, expect, it } from 'vitest';
import { sealMood, sealUnlocks } from './seal';

describe('sealMood', () => {
  it('sleeps until the day\'s first exercise is done', () => {
    expect(sealMood(0, 3)).toEqual({ awake: false, moves: [] });
    expect(sealMood(0, 0)).toEqual({ awake: false, moves: [] });
  });
  it('wakes up at the first exercise, then learns the ball, the dive and the swim at the 2nd, 3rd and 4th', () => {
    expect(sealMood(1, 4)).toEqual({ awake: true, moves: [] });
    expect(sealMood(2, 4)).toEqual({ awake: true, moves: ['ball'] });
    expect(sealMood(3, 4)).toEqual({ awake: true, moves: ['ball', 'dive'] });
    expect(sealMood(4, 4)).toEqual({ awake: true, moves: ['ball', 'dive', 'swim'] });
  });
  it('gives what is left at the day\'s last exercise on a shorter day', () => {
    expect(sealMood(2, 3).moves).toEqual(['ball']);
    expect(sealMood(3, 3).moves).toEqual(['ball', 'dive', 'swim']);
    expect(sealMood(1, 2).moves).toEqual([]);
    expect(sealMood(2, 2).moves).toEqual(['ball', 'dive', 'swim']);
    expect(sealMood(1, 1).moves).toEqual(['ball', 'dive', 'swim']);
  });
  it('has nothing more to learn past the 4th exercise of a long day', () => {
    expect(sealMood(4, 6).moves).toEqual(['ball', 'dive', 'swim']);
    expect(sealMood(3, 2).moves).toEqual(['ball', 'dive', 'swim']);
  });
});

describe('sealUnlocks', () => {
  it('lists what doing more exercises unlocked: the seal waking up, then each new move', () => {
    expect(sealUnlocks(sealMood(0, 3), sealMood(1, 3))).toEqual(['awake']);
    expect(sealUnlocks(sealMood(1, 3), sealMood(3, 3))).toEqual(['ball', 'dive', 'swim']);
    expect(sealUnlocks(sealMood(1, 4), sealMood(1, 4))).toEqual([]);
  });
});
