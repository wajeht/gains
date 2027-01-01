import { expect, test } from 'bun:test';
import { strFromU8, unzipSync } from 'fflate';
import { adminEmail, setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

test('people change their own profile, but not their email or role', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    await ana.patch('account', {
        username: 'Ana.Lifts',
        bio: 'Squats',
        weight: 132.5,
        birthDate: '1990-12-31',
    });
    const account = await ana.get('account');
    expect(account).toMatchObject({
        email: 'ana@example.com',
        username: 'ana.lifts',
        firstName: 'ana',
        bio: 'Squats',
        weight: 132.5,
        birthDate: '1990-12-31',
        youtubeConnected: false,
    });
    expect(account).not.toHaveProperty('youtubeToken');

    expect(await ben.status('account', 'PATCH', { username: 'ana.lifts' })).toBe(409);
    await ana.patch('account', { username: 'ana.lifts' });
    const short = await ana.request('account', 'PATCH', { username: 'x y' });
    expect((await short.json()).error).toContain('3 to 30');
    expect(await ana.status('account', 'PATCH', { role: 'admin' })).toBe(400);
    expect(await ana.status('account', 'PATCH', { email: 'x@example.com' })).toBe(400);
});

test('the export has a CSV of each kind of data', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    await logSession(await signIn('ben'), { name: 'Session of Ben' });
    const { id } = await logSession(ana);
    await ana.post(`sessions/${id}/comments`, { body: 'Felt good' });
    const response = await ana.request('account/export');
    expect(response.headers.get('content-type')).toBe('application/zip');
    const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
    expect(Object.keys(files)).toEqual([
        'sessions.csv',
        'logs.csv',
        'sets.csv',
        'videos.csv',
        'exercises.csv',
        'blocks.csv',
        'check-ins.csv',
        'comments.csv',
        'access-codes.csv',
    ]);
    const read = (name: string) => strFromU8(files[name] ?? new Uint8Array());
    expect(read('sessions.csv')).toContain('Bench day');
    expect(read('sessions.csv')).not.toContain('Session of Ben');
    expect(read('sets.csv')).toContain('Medium grip bench press');
    expect(read('comments.csv')).toContain('Felt good');
});

test('deleting the data keeps the account and its exercises', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const own = await logSession(ana);
    const other = await logSession(ben);
    await ana.post(`sessions/${other.id}/comments`, { body: 'Nice' });
    await ana.post('access-codes', { name: 'Gym', code: '1' });
    await ana.remove('account/data');
    expect(await ana.status('sessions/' + own.id)).toBe(404);
    expect(await ana.get('access-codes')).toEqual([]);
    expect((await ana.get('check-ins?kind=weight')).total).toBe(0);
    expect(await ana.get('exercises')).toHaveLength(17);
    expect(await ben.get('sessions/' + other.id)).toMatchObject({ comments: 0 });
});

test('deleting an account signs out and tells the admin why', async () => {
    const { signIn, mailer } = setupApp();
    const ana = await signIn('ana');
    const before = ana.user.id;
    await ana.request('account', 'DELETE', { reason: 'Other', feedback: 'Bye' });
    expect(await ana.status('account')).toBe(401);
    expect(mailer.send).toHaveBeenCalledWith({
        to: adminEmail,
        subject: 'Someone deleted their account',
        text: 'Reason: Other\nFeedback: Bye',
    });
    expect((await signIn('ana')).user.id).not.toBe(before);
});

test('an API key can’t touch the account', async () => {
    const { app, signIn } = setupApp();
    const ana = await signIn();
    const { key } = await ana.post('api-keys', { name: 'Script' });
    const response = await app.request('/api/account', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + key },
    });
    expect(response.status).toBe(403);
});
