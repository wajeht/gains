import { expect, test } from 'bun:test';
import { attempts, liftTotals, oneRepMax, plates, workingWeight } from './strength.ts';

test('estimates the one-rep max from reps and RPE', () => {
    expect(oneRepMax({ weight: 100, reps: 1, rpe: 10 })).toBe(100);
    expect(oneRepMax({ weight: 100, reps: 1, rpe: null })).toBe(100);
    expect(oneRepMax({ weight: 315, reps: 5, rpe: 8 })).toBe(372);
    expect(oneRepMax({ weight: 100, reps: 3, rpe: null })).toBe(106);
});

test('finds the weight for a set, the reverse of the max', () => {
    expect(workingWeight(106, 3, 10)).toBeCloseTo(100);
    expect(workingWeight(500, 1, null)).toBe(500);
});

test('loads the bar with the heaviest plates first', () => {
    const available = [2.5, 45, 25, 10];
    expect(plates(315, 45, available)).toEqual({ side: [45, 45, 45], remaining: 0 });
    expect(plates(187, 45, available)).toEqual({ side: [45, 25], remaining: 2 });
    expect(plates(20, 45, available)).toMatchObject({ side: [] });
});

test('picks three attempts', () => {
    expect(attempts(500, 5)).toEqual([455, 480, 500]);
});

test('adds up the sets of each lift', () => {
    const squat = { exerciseId: 1, name: 'Squat', rpe: null };
    const bench = { exerciseId: 2, name: 'Bench', rpe: 9 };
    expect(
        liftTotals([
            { ...bench, reps: 5, weight: 100 },
            { ...squat, reps: 1, weight: 300 },
            { ...squat, reps: 5, weight: 200 },
        ]),
    ).toEqual([
        { exerciseId: 1, name: 'Squat', sets: 2, reps: 6, volume: 1300, max: 300 },
        { exerciseId: 2, name: 'Bench', sets: 1, reps: 5, volume: 500, max: 115 },
    ]);
});
