import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import db from '../../db/db.ts';
import type { Exercise, User } from '../../db/tables.ts';
import { as, insert, mockGoogle, signIn, waitForDefaultExercises } from './helpers.ts';

describe('tools', () => {
  let user: User;
  let other: User;
  let bench: Exercise;
  let squat: Exercise;

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    await signIn();
    [user] = await db('users');
    [bench, squat] = await waitForDefaultExercises(user.id);
    other = await insert('users', { email: 'other@example.com', username: 'other_lifter' });

    const user_id = user.id;
    const { id: session_id } = await insert('sessions', { user_id, name: 'Session' });
    const ago = (days: number) => db.raw(`datetime('now', ?)`, [`-${days} days`]);
    for (const [exercise, sets] of [
      [
        bench,
        [
          { reps: 1, weight: 100, rpe: 10, created_at: ago(60) },
          { reps: 1, weight: 120, rpe: 10, created_at: ago(2) },
          { reps: 1, weight: 60, rpe: 5, created_at: ago(1) },
          { reps: 1, weight: 999, rpe: 10, created_at: ago(1), deleted: true },
        ],
      ],
      [
        squat,
        [
          { reps: 1, weight: 200, rpe: 10, created_at: ago(60) },
          { reps: 1, weight: 190, rpe: 10, created_at: ago(1) },
        ],
      ],
    ] as const) {
      const refs = { user_id, session_id, exercise_id: exercise.id };
      const { id: log_id } = await insert('logs', { ...refs, name: exercise.name });
      for (const set of sets) await insert('sets', { ...refs, log_id, ...set });
    }
  });

  afterAll(() => vi.unstubAllGlobals());

  const report = async (name: string) =>
    (await as(user.id).get(`/api/v1/reports/${name}/${user.id}`)).body.data;

  it('should report the average intensity of recent sets', async () => {
    expect(await report('average-intensity')).toEqual([
      expect.objectContaining({ name: squat.name, sets: 1, intensity: 100 }),
      expect.objectContaining({ name: bench.name, sets: 2, average_weight: 90, intensity: 75 }),
    ]);
  });

  it('should report lifts that improved', async () => {
    expect(await report('maxes-over-time')).toEqual([
      { exercise_id: bench.id, name: bench.name, previous: 100, current: 120, gain: 20 },
    ]);
  });

  it('should report recent sets with a high RPE, the newest first', async () => {
    expect(
      (await report('high-rpe')).map((set: { weight: number; e1rm: number }) => [
        set.weight,
        set.e1rm,
      ]),
    ).toEqual([
      [190, 190],
      [120, 120],
    ]);
  });

  it("should not show someone else's reports", async () => {
    for (const name of ['average-intensity', 'maxes-over-time', 'high-rpe']) {
      const { status } = await as(other.id).get(`/api/v1/reports/${name}/${user.id}`);
      expect(status).toBe(403);
    }
  });

  it("should search the user's own data and all users", async () => {
    await db('user_details').insert({ user_id: other.id, first_name: 'Other' });
    await db('sessions').insert({ user_id: other.id, name: 'Session of someone else' });
    const search = (q: string) => as(user.id).get('/api/v1/search').query({ q });
    const [found] = (await search('SESS')).body.data;

    expect(found.sessions.map((session: { name: string }) => session.name)).toEqual(['Session']);
    expect((await search(bench.name)).body.data[0].exercises).toContainEqual({
      id: bench.id,
      name: bench.name,
    });
    expect((await search('other')).body.data[0].users).toMatchObject([
      { username: 'other_lifter' },
    ]);
    expect((await search('example.com')).body.data[0].users).toEqual([]);
    expect((await search(' ')).status).toBe(400);
  });

  it('should keep access codes to their owner', async () => {
    const url = '/api/v1/access-codes';
    const created = await as(user.id).post(url).send({ name: 'Gym', code: '1234#' });
    const [{ id }] = created.body.data;
    const list = async (user_id: number) =>
      (await as(user_id).get(url)).body.data.map((row: { code: string }) => row.code);

    expect(created.status).toBe(201);
    expect((await as(user.id).post(url).send({ name: 'Gym' })).status).toBe(400);
    expect(await list(user.id)).toEqual(['1234#']);
    expect(await list(other.id)).toEqual([]);
    expect((await as(other.id).delete(`${url}/${id}`)).status).toBe(404);
    expect((await as(user.id).delete(`${url}/${id}`)).status).toBe(200);
    expect(await list(user.id)).toEqual([]);
  });
});
