import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

test('only admins get in', async () => {
    const ana = await setupApp().signIn('ana');
    for (const path of ['stats', 'users', 'sessions', 'videos']) {
        expect(await ana.status('admin/' + path)).toBe(403);
    }
    expect(await ana.status('admin/users/1', 'DELETE')).toBe(403);
});

test('admins see everyone’s sessions and videos', async () => {
    const { signIn } = setupApp();
    const admin = await signIn('admin');
    const ana = await signIn('ana');
    await ana.visitGoogle('youtube');
    const { id, logId } = await logSession(ana, { shared: false });
    await ana.upload(`logs/${logId}/videos`, new Blob(['video'], { type: 'video/mp4' }));
    await ana.upload(`logs/${logId}/videos`, new Blob(['video'], { type: 'video/mp4' }));
    const { username } = ana.user;

    expect(await admin.get('admin/stats')).toEqual({ users: 2, sessions: 1, sets: 1, videos: 2 });
    expect(await admin.get('admin/sessions?q=bench')).toMatchObject({
        total: 1,
        rows: [{ id, username, logs: 1, videos: 2 }],
    });
    expect(await admin.get('admin/videos?q=' + username)).toMatchObject({
        total: 2,
        rows: [{ username, private: true }, {}],
    });
    expect((await admin.get('admin/videos?q=nothing')).rows).toEqual([]);
});

test('admins add, change and delete users', async () => {
    const { signIn } = setupApp();
    const admin = await signIn('admin');
    const { id } = await admin.post('admin/users', {
        email: 'Ben@Example.com',
        username: 'ben',
        firstName: 'Ben',
        lastName: '',
    });
    expect((await admin.get('admin/users?q=ben@example')).rows).toMatchObject([
        { id, email: 'ben@example.com', role: 'user', sessions: 0 },
    ]);
    const ben = await signIn('ben');
    expect(ben.user.id).toBe(id);

    const copy = { email: 'x@example.com', username: 'ben', firstName: '', lastName: '' };
    expect(await admin.status('admin/users', 'POST', copy)).toBe(409);
    const own = 'admin/users/' + admin.user.id;
    expect(await admin.status(own, 'PATCH', { email: 'ben@example.com' })).toBe(409);
    expect(await admin.status(own, 'PATCH', { role: 'user' })).toBe(409);
    expect(await admin.status(own, 'DELETE')).toBe(409);

    await admin.patch('admin/users/' + id, { role: 'admin', email: 'benny@example.com' });
    expect((await ben.get('admin/stats')).users).toBe(2);
    await admin.remove('admin/users/' + id);
    expect(await ben.status('account')).toBe(401);
});
