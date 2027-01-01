import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';

test('access codes stay with their owner', async () => {
    const { signIn, createClient } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const list = async (client: typeof ana) => (await client.request('access-codes')).json();

    const created = await ana.request('access-codes', 'POST', { name: 'Gym', code: '1234#' });
    expect(created.status).toBe(201);
    const { id } = await created.json();
    expect(await list(ana)).toMatchObject([{ id, name: 'Gym', code: '1234#' }]);
    expect(await list(ben)).toEqual([]);

    expect((await ben.request('access-codes/' + id, 'DELETE')).status).toBe(404);
    expect((await ana.request('access-codes/' + id, 'DELETE')).status).toBe(200);
    expect(await list(ana)).toEqual([]);
    expect((await createClient().request('access-codes')).status).toBe(401);
});

test('a code needs a name and a code', async () => {
    const ana = await setupApp().signIn();
    const response = await ana.request('access-codes', 'POST', { name: 'Gym' });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Check the code.' });
});
