import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';

const block = {
    name: 'Hypertrophy',
    description: 'More reps',
    startsOn: '2026-01-05',
    endsOn: '2026-02-01',
};

test('blocks can be planned, changed and deleted', async () => {
    const ana = await setupApp().signIn();
    const { id } = await ana.post('blocks', block);
    await ana.post('blocks', { ...block, name: 'Peak', startsOn: '2026-02-02', endsOn: null });
    expect(await ana.get('blocks')).toMatchObject([{ name: 'Peak' }, { id, sessions: 0 }]);

    await ana.put('blocks/' + id, { ...block, name: 'Volume' });
    expect(await ana.get('blocks/' + id)).toMatchObject({
        name: 'Volume',
        sessions: [],
        lifts: [],
    });
    await ana.remove('blocks/' + id);
    expect(await ana.status('blocks/' + id)).toBe(404);
});

test('a block has to end after it starts', async () => {
    const ana = await setupApp().signIn();
    const response = await ana.request('blocks', 'POST', { ...block, endsOn: '2026-01-04' });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'A block can’t end before it starts.' });
});

test('people only reach their own blocks', async () => {
    const { signIn } = setupApp();
    const { id } = await (await signIn('ana')).post('blocks', block);
    const ben = await signIn('ben');
    expect(await ben.get('blocks')).toEqual([]);
    expect(await ben.status('blocks/' + id)).toBe(404);
    expect(await ben.status('blocks/' + id, 'PUT', block)).toBe(404);
    expect(await ben.status('blocks/' + id, 'DELETE')).toBe(404);
});
