import * as Helpers from '../../utils/helpers.ts';
import { describe, expect, it } from 'vitest';

describe('capitalizeAWord()', () => {
  it('should capitalized a word', () => {
    const capitalizedWord = 'Powerlifting';
    const result = Helpers.capitalizeAWord('powerlifting');
    expect(result).toEqual(capitalizedWord);
  });
});

describe('calculators', () => {
  it('should find the weight for other reps and RPE', () => {
    const e1RM = Helpers.calculateE1RM(100, 8, 5);
    expect(Helpers.calculateWeight(e1RM, 8, 5)).toBeCloseTo(100, 0);
    expect(Helpers.calculateWeight(200, 10, 1)).toBe(200);
    expect(Helpers.calculateWeight(200, 8, 5)).toBeLessThan(Helpers.calculateWeight(200, 9, 5));
  });

  it('should treat an emptied RPE like a missing one', () => {
    expect(Helpers.calculateE1RM(100, '', 5)).toBe(Helpers.calculateE1RM(100, null, 5));
  });

  it('should load the heaviest plates first', () => {
    const lbs = [45, 35, 25, 10, 5, 2.5];
    expect(Helpers.calculatePlates(315, 45, lbs)).toEqual({ plates: [45, 45, 45], remaining: 0 });
    expect(Helpers.calculatePlates(190, 45, lbs)).toEqual({
      plates: [45, 25, 2.5],
      remaining: 0,
    });
    expect(Helpers.calculatePlates(48, 45, lbs)).toEqual({ plates: [], remaining: 3 });
  });

  it('should round attempts to what can be loaded', () => {
    expect(Helpers.calculateAttempts(500, 5)).toEqual([455, 480, 500]);
    expect(Helpers.calculateAttempts(200, 2.5)).toEqual([182.5, 192.5, 200]);
  });
});
