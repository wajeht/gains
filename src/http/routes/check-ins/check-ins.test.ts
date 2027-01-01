import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

const recordedAt = Date.UTC(2026, 0, 1);

test('each tracker lists its own entries, including those of sessions', async () => {
    const ana = await setupApp().signIn();
    await ana.post('check-ins', { recordedAt, bodyWeight: 181 });
    await ana.post('check-ins', { recordedAt, calories: 2500 });
    await ana.post('check-ins', { recordedAt, sleepHours: 8, stress: 3 });
    const session = await logSession(ana);
    await ana.patch('sessions/' + session.id, { checkIn: { sleepHours: 6 } });
    const list = (kind: string) => ana.get('check-ins?kind=' + kind);

    expect(await list('weight')).toMatchObject({
        total: 2,
        rows: [{ bodyWeight: 180, sessionId: session.id }, { bodyWeight: 181 }],
    });
    expect(await list('calories')).toMatchObject({ total: 1, rows: [{ calories: 2500 }] });
    expect(await list('recovery')).toMatchObject({
        rows: [
            { sleepHours: 6, sessionRpe: 8 },
            { sleepHours: 8, stress: 3, sessionRpe: null },
        ],
    });
    expect(await ana.status('check-ins?kind=mood')).toBe(400);
});

test('entries can be downloaded as CSV', async () => {
    const ana = await setupApp().signIn();
    await ana.post('check-ins', { recordedAt, calories: 2500 });
    const response = await ana.request('check-ins/csv?kind=calories');
    expect(response.headers.get('content-disposition')).toContain('gains-calories.csv');
    expect(await response.text()).toBe(
        'recordedAt,calories,preWorkoutCalories\r\n2026-01-01T00:00:00.000Z,2500,\r\n',
    );
});

test('an entry needs a value and stays with its owner', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const empty = await ana.request('check-ins', 'POST', { recordedAt, calories: null });
    expect(empty.status).toBe(400);
    expect(await empty.json()).toEqual({ error: 'Fill in at least one value.' });

    const { id } = await ana.post('check-ins', { recordedAt, bodyWeight: 181 });
    expect(await ben.status('check-ins/' + id, 'DELETE')).toBe(404);
    expect((await ben.get('check-ins?kind=weight')).rows).toEqual([]);
    await ana.remove('check-ins/' + id);
    expect((await ana.get('check-ins?kind=weight')).total).toBe(0);
});
