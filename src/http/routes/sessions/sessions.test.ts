import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { day, hour, logSession } from '../../../test/helpers/training.ts';

test('a session keeps its exercises, sets, tags and check-in', async () => {
    const ana = await setupApp().signIn();
    const block = await ana.post('blocks', {
        name: 'Peak',
        description: '',
        startsOn: '2026-01-01',
        endsOn: null,
    });
    const startedAt = Date.UTC(2026, 0, 5, 10);
    const { id, logId, setIds } = await logSession(ana, {
        startedAt,
        blockId: block.id,
        sets: [
            [5, 225, 8],
            [3, 245, 9],
        ],
    });
    await ana.patch('logs/' + logId, { notes: 'Felt fast', tags: ['Paused', 'paused', 'belt'] });
    await ana.put('sets/' + setIds[1], { reps: 2, weight: 250, rpe: null, notes: 'Grindy' });
    await ana.patch('sessions/' + id, { notes: 'Good day', checkIn: { sleepHours: 7.5 } });

    expect(await ana.get('sessions/' + id)).toEqual({
        id,
        name: 'Bench day',
        notes: 'Good day',
        startedAt,
        endedAt: startedAt + hour,
        rpe: 8,
        isOwner: true,
        comments: 0,
        user: {
            id: ana.user.id,
            username: ana.user.username,
            firstName: 'ana',
            lastName: 'Lift',
            pictureUrl: null,
        },
        block: { id: block.id, name: 'Peak' },
        checkIn: {
            bodyWeight: 180,
            sleepHours: 7.5,
            stress: null,
            caffeine: null,
            calories: null,
            preWorkoutCalories: null,
        },
        logs: [
            {
                id: logId,
                notes: 'Felt fast',
                private: false,
                exercise: { id: expect.any(Number), name: 'Medium grip bench press' },
                sets: [
                    { id: setIds[0], reps: 5, weight: 225, rpe: 8, notes: '' },
                    { id: setIds[1], reps: 2, weight: 250, rpe: null, notes: 'Grindy' },
                ],
                tags: [
                    { id: expect.any(Number), name: 'paused' },
                    { id: expect.any(Number), name: 'belt' },
                ],
                videos: [],
            },
        ],
    });
    expect(await ana.get('blocks/' + block.id)).toMatchObject({
        sessions: [{ id, rpe: 8 }],
        lifts: [{ name: 'Medium grip bench press', sets: 2, reps: 7, volume: 1625, max: 266 }],
    });
});

test('the list shows the newest session first, a page at a time', async () => {
    const ana = await setupApp().signIn();
    const now = Date.now();
    for (let i = 21; i > 0; i--) {
        await ana.post('sessions', {
            name: 'Day ' + i,
            blockId: null,
            startedAt: now - i * day,
            checkIn: {},
        });
    }
    const first = await ana.get('sessions');
    expect(first).toMatchObject({ total: 21, pages: 2 });
    expect(first.rows).toHaveLength(20);
    expect(first.rows[0]).toMatchObject({ name: 'Day 1', endedAt: null, logs: [] });
    expect((await ana.get('sessions?page=2')).rows).toMatchObject([{ name: 'Day 21' }]);
    expect(await ana.status('sessions?page=0')).toBe(400);
});

test('others see finished sessions without private logs and the check-in', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id, logId } = await logSession(ana, { finished: false, shared: false });
    const startedAt = (await ana.get('sessions/' + id)).startedAt;
    expect(await ben.status('sessions/' + id)).toBe(404);

    await ana.patch('logs/' + logId, { private: false });
    expect(await ben.status('sessions/' + id)).toBe(404);

    await ana.patch('sessions/' + id, { endedAt: startedAt + hour });
    const [squat] = (await ana.get('exercises')).slice(-1);
    await ana.post(`sessions/${id}/logs`, { exerciseIds: [squat.id] });
    expect(await ben.get('sessions/' + id)).toMatchObject({
        isOwner: false,
        checkIn: null,
        logs: [{ id: logId, sets: [{ weight: 225 }] }],
    });
    expect((await ana.get('sessions/' + id)).logs).toHaveLength(2);

    await ana.patch('logs/' + logId, { private: true });
    expect(await ben.status('sessions/' + id)).toBe(404);
    expect((await ben.get('sessions')).rows).toEqual([]);
});

test('people only change their own sessions', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id, logId, setIds, exerciseId } = await logSession(ana);
    const own = await logSession(ben);
    const block = await ana.post('blocks', {
        name: 'Peak',
        description: '',
        startsOn: '2026-01-01',
        endsOn: null,
    });
    const before = await ana.get('sessions/' + id);
    const set = { reps: 1, weight: 1, rpe: null, notes: '' };

    for (const [path, method, body] of [
        ['sessions/' + id, 'PATCH', { name: 'Hacked' }],
        ['sessions/' + id, 'DELETE'],
        [`sessions/${id}/logs`, 'POST', { exerciseIds: [own.exerciseId] }],
        [`sessions/${own.id}/logs`, 'POST', { exerciseIds: [own.exerciseId, exerciseId] }],
        ['sessions/' + own.id, 'PATCH', { blockId: block.id }],
        ['logs/' + logId, 'PATCH', { private: true }],
        ['logs/' + logId, 'DELETE'],
        [`logs/${logId}/sets`, 'POST', set],
        ['sets/' + setIds[0], 'PUT', set],
        ['sets/' + setIds[0], 'DELETE'],
    ] as const) {
        expect(await ben.status(path, method, body), `${method} ${path}`).toBe(404);
    }
    expect(await ana.get('sessions/' + id)).toEqual(before);
});

test('deleting a set, an exercise and a session', async () => {
    const ana = await setupApp().signIn();
    const { id, logId, setIds, exerciseId } = await logSession(ana);
    expect(await ana.status('exercises/' + exerciseId, 'DELETE')).toBe(409);
    await ana.remove('sets/' + setIds[0]);
    expect((await ana.get('sessions/' + id)).logs).toMatchObject([{ sets: [] }]);
    await ana.remove('logs/' + logId);
    expect((await ana.get('sessions/' + id)).logs).toEqual([]);
    await ana.remove('sessions/' + id);
    expect(await ana.status('sessions/' + id)).toBe(404);
    await ana.remove('exercises/' + exerciseId);
});

test('a session can’t end before it starts, and can be resumed', async () => {
    const ana = await setupApp().signIn();
    const { id } = await logSession(ana);
    const { startedAt } = await ana.get('sessions/' + id);
    expect(await ana.status('sessions/' + id, 'PATCH', { endedAt: startedAt - 1 })).toBe(400);
    expect(await ana.status('sessions/' + id, 'PATCH', {})).toBe(400);
    await ana.patch('sessions/' + id, { endedAt: null });
    expect(await ana.get('sessions/' + id)).toMatchObject({ endedAt: null, rpe: 8 });
});

test('the history of an exercise has every set with its max', async () => {
    const ana = await setupApp().signIn();
    const first = await logSession(ana, { startedAt: Date.now() - 3 * day, sets: [[1, 300, 10]] });
    const second = await logSession(ana, { sets: [[5, 315, 8]] });
    const history = await ana.get(`exercises/${first.exerciseId}/history`);
    expect(history).toMatchObject({
        total: 2,
        rows: [
            { sessionId: second.id, weight: 315, max: 372 },
            { sessionId: first.id, weight: 300, max: 300 },
        ],
    });
});
