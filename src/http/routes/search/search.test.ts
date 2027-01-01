import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

test('finds the user’s own data and other people by name', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id } = await logSession(ana, { name: 'Heavy 100% day' });
    await logSession(ben, { name: 'Heavy day of Ben' });
    const search = (q: string) => ana.get('search?q=' + encodeURIComponent(q));

    expect(await search('HEAVY')).toEqual({
        sessions: [{ id, name: 'Heavy 100% day' }],
        exercises: [],
        blocks: [],
        users: [],
    });
    expect((await search('100%')).sessions).toHaveLength(1);
    expect((await search('1%0')).sessions).toHaveLength(0);
    expect((await search('larsen')).exercises).toHaveLength(1);
    expect((await search("zzz' or 1=1")).users).toEqual([]);

    const { users } = await search('ben');
    expect(users).toMatchObject([{ id: ben.user.id, firstName: 'ben' }]);
    expect(JSON.stringify(users)).not.toContain('example.com');
    expect((await search('example.com')).users).toEqual([]);
    expect(await ana.status('search?q=%20')).toBe(400);
});
