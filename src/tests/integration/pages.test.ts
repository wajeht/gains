import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import db from '../../db/db.ts';
import type { Session, User } from '../../db/tables.ts';
import EmailService from '../../services/email.service.ts';
import { admin as adminConfig } from '../../config/env.ts';
import { as, insert, mockGoogle, signIn, waitForDefaultExercises, type Client } from './helpers.ts';

describe('pages', () => {
  let user: User;
  let admin: Client;
  let session: Session;

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    await signIn();
    [user] = await db('users');
    const [exercise, second] = await waitForDefaultExercises(user.id);
    const { id: admin_id } = await insert('users', {
      email: 'a@example.com',
      username: 'the_admin',
    });
    await db('user_details').insert({ user_id: admin_id, role: 'admin' });
    admin = as(admin_id, 'admin');

    const user_id = user.id;
    const block = await insert('blocks', { user_id, name: 'Hypertrophy' });
    session = await insert('sessions', {
      user_id,
      name: 'Leg day',
      block_id: block.id,
      end_date: '2026-12-31T11:00',
    });
    const refs = { user_id, session_id: session.id };
    const log = await insert('logs', { ...refs, exercise_id: exercise.id, name: 'Squat' });
    const sets = [
      { exercise_id: second.id, reps: 1, weight: 10 },
      { exercise_id: exercise.id, reps: 5, weight: 100, rpe: 8 },
      { exercise_id: exercise.id, reps: 5, weight: 110, rpe: 9 },
      { exercise_id: exercise.id, reps: 5, weight: 500, deleted: true },
    ];
    await db('sets').insert(
      sets.map((set) => ({ rpe: null, deleted: false, ...set, ...refs, log_id: log.id })),
    );
    await db('videos').insert({ ...refs, log_id: log.id });
  });

  afterAll(() => vi.unstubAllGlobals());

  it('should summarize a block', async () => {
    const [block] = await db('blocks');
    const { body } = await as(user.id).get(`/api/v1/blocks/${block.id}`);

    expect(body.data[0]).toMatchObject({ name: 'Hypertrophy', sessions: [{ name: 'Leg day' }] });
    expect(body.data[0].exercises).toEqual([
      expect.objectContaining({ sets: 2, reps: 10, volume: 1050, e1rm: 127 }),
      expect.objectContaining({ sets: 1, reps: 1, volume: 10, e1rm: 10 }),
    ]);
  });

  it('should list every session and video to admins only', async () => {
    for (const [resource, row] of [
      ['sessions', { name: 'Leg day', logs: 1, videos: 1 }],
      ['videos', { name: 'Squat', session_id: session.id }],
    ] as const) {
      const url = `/api/admin/${resource}`;
      expect((await as(user.id).get(url)).status).toBe(403);

      const { body } = await admin.get(url).query({ search: user.username, perPage: 5 });
      expect(body.data).toEqual([expect.objectContaining({ ...row, username: user.username })]);
      expect(body.pagination).toMatchObject({ total: 1, perPage: 5, currentPage: 1 });
      expect((await admin.get(url).query({ search: 'nothing' })).body.data).toEqual([]);
    }
  });

  it('should return page numbers as numbers', async () => {
    const { body } = await admin.get('/api/v1/users').query({ perPage: 1, currentPage: 2 });

    expect(body.pagination).toMatchObject({ perPage: 1, currentPage: 2 });

    // The sessions page needs the last page to know whether it can load more.
    const sessions = await as(user.id)
      .get('/api/v1/sessions')
      .query({ user_id: user.id, perPage: 1, currentPage: 2 });
    expect(sessions.body.pagination).toMatchObject({ currentPage: 2, lastPage: 1 });
  });

  it('should let admins add a user who starts with the default exercises', async () => {
    const response = await admin
      .post('/api/v1/users')
      .send({ username: 'brandnew', email: 'new@example.com' });

    expect(response.status).toBe(201);
    const [{ id }] = await db('users').where({ username: 'brandnew' });
    expect(response.body.data[0].id).toBe(id);
    expect((await as(id).get('/api/v1/exercises')).body.data.length).toBeGreaterThan(0);
  });

  it('should stop a deleted API key from working', async () => {
    const created = await as(user.id).post('/api/v1/api-keys').send({ user_id: user.id });
    const [{ id, key }] = created.body.data;
    const call = async () =>
      (await as(user.id).get('/api/v1/blocks').unset('Authorization').set('x-api-key', key)).status;

    expect(await call()).toBe(200);
    expect((await admin.delete(`/api/v1/api-keys/${id}`)).status).toBe(400);
    expect((await as(user.id).delete(`/api/v1/api-keys/${id}`)).status).toBe(201);
    expect(await call()).toBe(401);
  });

  it('should end all access when an account is deleted', async () => {
    const send = vi.spyOn(EmailService, 'send').mockResolvedValue(undefined);
    adminConfig.email = 'boss@example.com';
    const response = await as(user.id)
      .delete(`/api/v1/users/${user.id}`)
      .send({ reason: 'other reasons', feedback: 'Bye' });

    expect(response.status).toBe(200);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'boss@example.com',
        data: { reason: 'other reasons', feedback: 'Bye' },
      }),
    );
    expect((await as(user.id).get('/api/v1/blocks')).status).toBe(401);
    expect(await db('sessions').where({ id: session.id }).first()).toMatchObject({ deleted: 1 });

    const [other] = await db('users').where({ username: 'brandnew' });
    const found = await as(other.id).get('/api/v1/users').query({ search: user.username });
    expect(found.body.data).toEqual([]);

    mockGoogle();
    expect((await signIn()).response.headers.location).toContain('/login?error=account_deleted');

    adminConfig.email = user.email;
    expect((await signIn()).response.headers.location).toContain('/oauth/callback');
    expect(await db('users').where({ id: user.id }).first()).toMatchObject({ deleted: 0 });
  });
});
