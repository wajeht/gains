import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { day, logSession } from '../../../test/helpers/training.ts';

const bench = 'Medium grip bench press';
const squat = 'Low bar squat';

async function setupReports() {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const now = Date.now();
    await logSession(ana, { exercise: bench, startedAt: now - 60 * day, sets: [[1, 100, 10]] });
    await logSession(ana, { exercise: squat, startedAt: now - 60 * day, sets: [[1, 200, 10]] });
    await logSession(ana, {
        exercise: bench,
        startedAt: now - 2 * day,
        sets: [
            [1, 120, 10],
            [1, 60, 5],
        ],
    });
    await logSession(ana, { exercise: squat, startedAt: now - day, sets: [[1, 190, 10]] });
    return { ana, signIn };
}

test('reports the average intensity of recent lifts', async () => {
    const { ana } = await setupReports();
    expect(await ana.get('reports/intensity')).toMatchObject([
        { name: squat, sets: 1, averageWeight: 190, max: 190, intensity: 100 },
        { name: bench, sets: 2, averageWeight: 90, max: 120, intensity: 75 },
    ]);
});

test('reports lifts that improved', async () => {
    const { ana } = await setupReports();
    expect(await ana.get('reports/progress')).toMatchObject([
        { name: bench, previous: 100, max: 120, gain: 20 },
    ]);
});

test('reports recent hard sets and the records, the newest first', async () => {
    const { ana } = await setupReports();
    expect(await ana.get('reports/hard-sets')).toMatchObject([{ weight: 190 }, { weight: 120 }]);
    expect(await ana.get('reports/records')).toMatchObject([
        { name: bench, weight: 120, max: 120 },
        { name: squat, weight: 200, max: 200 },
    ]);
});

test('reports only cover the signed-in user', async () => {
    const { signIn } = await setupReports();
    const ben = await signIn('ben');
    for (const name of ['intensity', 'progress', 'hard-sets', 'records', 'weigh-ins']) {
        expect(await ben.get('reports/' + name)).toEqual([]);
    }
});

test('weigh-ins show the change since the last one', async () => {
    const ana = await setupApp().signIn();
    for (const [i, bodyWeight] of [180, 181.5, 179].entries()) {
        await ana.post('check-ins', { recordedAt: Date.UTC(2026, 0, 1 + i), bodyWeight });
    }
    expect(await ana.get('reports/weigh-ins')).toMatchObject([
        { weight: 179, change: -2.5 },
        { weight: 181.5, change: 1.5 },
        { weight: 180, change: 0 },
    ]);
});
