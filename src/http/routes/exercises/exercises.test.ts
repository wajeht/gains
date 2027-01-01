import { expect, test } from 'bun:test';
import { setupApp } from '../../../test/helpers/app.ts';
import { day, logSession } from '../../../test/helpers/training.ts';

test('a new account starts with exercises in categories', async () => {
    const ana = await setupApp().signIn();
    expect(await ana.get('categories')).toMatchObject([
        { name: 'Bench', exercises: 5 },
        { name: 'Deadlift', exercises: 6 },
        { name: 'Squat', exercises: 6 },
    ]);
    const exercises = await ana.get('exercises');
    expect(exercises).toHaveLength(17);
    expect(exercises[0]).toMatchObject({ category: 'Bench', lastUsedAt: null });
});

test('exercises can be added, moved, renamed and deleted', async () => {
    const ana = await setupApp().signIn();
    const category = await ana.post('categories', { name: 'Back' });
    const [bench] = await ana.get('categories');
    const row = { name: 'Barbell row', categoryId: bench.id };
    const { id } = await ana.post('exercises', row);
    await ana.put('exercises/' + id, { name: 'Pendlay row', categoryId: category.id });
    expect(await ana.get('exercises/' + id)).toEqual({
        id,
        name: 'Pendlay row',
        categoryId: category.id,
        category: 'Back',
        progress: [],
    });
    expect(await ana.get(`exercises/${id}/history`)).toEqual({ rows: [], total: 0, pages: 1 });

    expect(await ana.status('categories/' + category.id, 'DELETE')).toBe(409);
    await ana.remove('exercises/' + id);
    await ana.remove('categories/' + category.id);
    expect(await ana.status('exercises/' + id)).toBe(404);
});

test('names are unique where they would be confusing', async () => {
    const ana = await setupApp().signIn();
    const [bench, deadlift] = await ana.get('categories');
    const response = await ana.request('categories', 'POST', { name: bench.name });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
        error: 'You already have a category with this name.',
    });
    await ana.put('categories/' + bench.id, { name: bench.name });
    expect(await ana.status('categories/' + deadlift.id, 'PUT', { name: bench.name })).toBe(409);

    const row = { name: 'Dips', categoryId: bench.id };
    await ana.post('exercises', row);
    expect(await ana.status('exercises', 'POST', row)).toBe(409);
    await ana.post('exercises', { ...row, categoryId: deadlift.id });
});

test('people only reach their own categories and exercises', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    const [category] = await ana.get('categories');
    const [exercise] = await ana.get('exercises');
    const value = { name: 'Mine now', categoryId: category.id };

    expect(await ben.status('exercises', 'POST', value)).toBe(404);
    expect(await ben.status('exercises/' + exercise.id)).toBe(404);
    expect(await ben.status(`exercises/${exercise.id}/history`)).toBe(404);
    expect(await ben.status('exercises/' + exercise.id, 'PUT', value)).toBe(404);
    expect(await ben.status('exercises/' + exercise.id, 'DELETE')).toBe(404);
    expect(await ben.status('categories/' + category.id, 'PUT', { name: 'x' })).toBe(404);
    expect(await ben.status('categories/' + category.id, 'DELETE')).toBe(404);
    expect((await ana.get('exercises')).length).toBe(17);
    expect((await ben.get('exercises')).length).toBe(17);
});

test('shows how an exercise progressed from session to session', async () => {
    const ana = await setupApp().signIn();
    const startedAt = Date.UTC(2026, 0, 5, 10);
    const later = await logSession(ana, { startedAt: startedAt + day, sets: [[1, 110, 10]] });
    const first = await logSession(ana, {
        startedAt,
        sets: [
            [5, 90, 10],
            [1, 100, 10],
        ],
    });
    const exercise = (await ana.get('sessions/' + first.id)).logs[0].exercise;
    expect((await ana.get('exercises/' + exercise.id)).progress).toEqual([
        { sessionId: first.id, startedAt, max: 101, volume: 550 },
        { sessionId: later.id, startedAt: startedAt + day, max: 110, volume: 110 },
    ]);
});
