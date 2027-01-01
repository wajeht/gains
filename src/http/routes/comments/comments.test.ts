import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

test('people comment on sessions they can see', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const { id, logId } = await logSession(ana, { shared: false });
    const path = `sessions/${id}/comments`;
    expect(await ben.status(path)).toBe(404);
    expect(await ben.status(path, 'POST', { body: 'Nice' })).toBe(404);
    await ana.post(path, { body: 'Note to self' });

    await ana.patch('logs/' + logId, { private: false });
    await ben.post(path, { body: 'Nice' });
    expect(await ben.status(path, 'POST', { body: ' ' })).toBe(400);
    const comments = await ben.get(path);
    expect(comments).toMatchObject([
        { body: 'Note to self', user: { firstName: 'ana' } },
        { body: 'Nice', user: { firstName: 'ben' }, createdAt: expect.any(Number) },
    ]);
    expect(JSON.stringify(comments)).not.toContain('example.com');
    expect((await ben.get('sessions/' + id)).comments).toBe(2);
});

test('the author and the owner of the session can delete a comment', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const cleo = await signIn('cleo');
    const { id } = await logSession(ana);
    const path = `sessions/${id}/comments`;
    const first = await ben.post(path, { body: 'First' });
    const second = await ben.post(path, { body: 'Second' });
    expect(await cleo.status('comments/' + first.id, 'DELETE')).toBe(404);
    await ben.remove('comments/' + first.id);
    await ana.remove('comments/' + second.id);
    expect(await ana.get(path)).toEqual([]);
});
