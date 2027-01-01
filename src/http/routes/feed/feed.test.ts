import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { day, hour, logSession } from '../../../test/helpers/training.ts';

test('the feed shows finished sessions with something shared, the newest first', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const older = await logSession(ana, { startedAt: Date.now() - 2 * day });
    const newer = await logSession(ben);
    await logSession(ana, { shared: false });
    await logSession(ana, { finished: false });

    const feed = await ben.get('feed');
    expect(feed).toMatchObject({
        total: 2,
        rows: [
            { id: newer.id, user: { firstName: 'ben' } },
            {
                id: older.id,
                user: { firstName: 'ana' },
                comments: 0,
                logs: [{ sets: [{ reps: 5, weight: 225 }] }],
            },
        ],
    });
    const text = JSON.stringify(feed);
    for (const secret of ['example.com', 'bodyWeight', 'youtubeToken']) {
        expect(text).not.toContain(secret);
    }
});

test('the feed can be limited to the people someone follows', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id } = await logSession(ana);
    await logSession(ben);
    expect((await ben.get('feed?people=following')).rows).toEqual([]);
    await ben.request(`users/${ana.user.username}/follow`, 'PUT');
    expect((await ben.get('feed?people=following')).rows).toMatchObject([{ id }]);
});

test('a page of the feed has the sessions that ended last', async () => {
    const ana = await setupApp().signIn();
    const now = Date.now();
    for (let i = 1; i <= 21; i++) {
        await logSession(ana, { name: 'Day ' + i, startedAt: now - 30 * day + i * hour });
    }
    expect((await ana.get('feed')).rows[0].name).toBe('Day 21');
    expect((await ana.get('feed?page=2')).rows).toMatchObject([{ name: 'Day 1' }]);
});
