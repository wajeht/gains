import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';

test('a key signs its owner in until it is deleted', async () => {
    const { app, signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    await ana.request('access-codes', 'POST', { name: 'Gym', code: '1' });
    const created = await ana.request('api-keys', 'POST', { name: 'Script' });
    const { id, key } = await created.json();
    const use = (path: string) =>
        app.request('/api/' + path, { headers: { Authorization: 'Bearer ' + key } });

    expect(await (await use('access-codes')).json()).toMatchObject([{ name: 'Gym' }]);
    expect((await use('api-keys')).status).toBe(403);

    const text = await (await ana.request('api-keys')).text();
    expect(JSON.parse(text)).toMatchObject([
        { id, name: 'Script', ending: key.slice(-4), lastUsedAt: expect.any(Number) },
    ]);
    expect(text).not.toContain(key);
    expect(text).not.toContain('keyHash');

    expect((await ben.request('api-keys/' + id, 'DELETE')).status).toBe(404);
    expect((await ana.request('api-keys/' + id, 'DELETE')).status).toBe(200);
    expect((await use('access-codes')).status).toBe(401);
});
