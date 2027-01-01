import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';

test('two people talk, and nobody else can read it', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const cleo = await signIn('cleo');
    const toBen = 'messages/' + ben.user.username;
    const toAna = 'messages/' + ana.user.username;
    await ana.post(toBen, { body: 'Hi' });
    await ben.post(toAna, { body: 'Hello' });
    await ben.post(toAna, { body: 'Training today?' });
    await cleo.post(toAna, { body: 'Hey' });

    expect(await ana.get('messages')).toMatchObject({
        unread: 3,
        conversations: [
            { user: { firstName: 'cleo' }, unread: 1, body: 'Hey' },
            { user: { firstName: 'ben' }, unread: 2, body: 'Training today?' },
        ],
    });
    expect((await ana.get(toBen)).rows).toMatchObject([
        { body: 'Training today?', senderId: ben.user.id, readAt: null },
        { body: 'Hello' },
        { body: 'Hi', senderId: ana.user.id },
    ]);
    expect((await cleo.get(toBen)).rows).toEqual([]);

    expect(await (await ana.request(toBen + '/read', 'PUT')).json()).toEqual({ unread: 1 });
    expect((await ben.get(toAna)).rows[0].readAt).toEqual(expect.any(Number));
    expect((await ben.get('messages')).unread).toBe(1);
});

test('a message needs text and someone else to read it', async () => {
    const ana = await setupApp().signIn();
    expect(await ana.status('messages/' + ana.user.username, 'POST', { body: 'Hi' })).toBe(400);
    expect(await ana.status('messages/nobody', 'POST', { body: 'Hi' })).toBe(404);
    expect(await ana.status('messages/nobody', 'POST', { body: '' })).toBe(400);
});
