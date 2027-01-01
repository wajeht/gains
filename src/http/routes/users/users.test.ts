import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

test('a profile never shows personal details', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { username } = ana.user;
    expect(await ben.get('users/' + username)).toEqual({
        id: ana.user.id,
        username,
        firstName: 'ana',
        lastName: 'Lift',
        pictureUrl: null,
        bio: '',
        weight: null,
        joinedAt: expect.any(Number),
        followers: 0,
        following: 0,
        isSelf: false,
        isFollowing: false,
        followsYou: false,
    });
    expect((await ana.get('users/' + username.toUpperCase())).isSelf).toBe(true);
    expect(await ben.status('users/nobody')).toBe(404);
});

test('a profile lists the sessions someone shares', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id } = await logSession(ana);
    await logSession(ana, { shared: false });
    await logSession(ben);
    const sessions = await ben.get(`users/${ana.user.username}/sessions`);
    expect(sessions).toMatchObject({ total: 1, rows: [{ id }] });
});

test('people follow, unfollow and remove followers for themselves', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const path = `users/${ana.user.username}`;
    expect(await ana.status(path + '/follow', 'PUT')).toBe(400);

    await ben.request(path + '/follow', 'PUT');
    await ben.request(path + '/follow', 'PUT');
    expect(await ben.get(path)).toMatchObject({ followers: 1, isFollowing: true });
    expect(await ana.get(path + '/followers')).toMatchObject([{ id: ben.user.id }]);
    expect(await ana.get(`users/${ben.user.username}/following`)).toMatchObject([
        { id: ana.user.id },
    ]);
    expect(await ana.get('users/' + ben.user.username)).toMatchObject({ followsYou: true });

    await ben.remove(path + '/follow');
    expect(await ben.get(path)).toMatchObject({ followers: 0, isFollowing: false });
    await ben.request(path + '/follow', 'PUT');
    await ana.remove(`users/${ben.user.username}/follower`);
    expect(await ben.get(path)).toMatchObject({ followers: 0, isFollowing: false });
});
