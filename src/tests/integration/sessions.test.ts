import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app.ts';
import db from '../../db/db.ts';
import type { Exercise } from '../../db/tables.ts';
import { mockGoogle, signIn, waitForDefaultExercises } from './helpers.ts';

describe('logging a session', () => {
  let agent: Awaited<ReturnType<typeof signIn>>['agent'];
  let user_id: number;
  let exercise: Exercise;

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    ({ agent } = await signIn());
    const [user] = await db('users');
    user_id = user.id;
    [exercise] = await waitForDefaultExercises(user_id);
  });

  afterAll(() => vi.unstubAllGlobals());

  it('should save a session with its log and set', async () => {
    const session = await agent.post('/api/v1/sessions').send({
      user_id,
      name: 'Squat day',
      start_date: '2026-12-31T10:00',
      body_weight: 180,
      hours_of_sleep: 8,
    });
    expect(session.status).toBe(201);
    const session_id = session.body.data[0].id;

    const log = await agent
      .post('/api/v1/logs')
      .send({ user_id, session_id, exercise_id: exercise.id, name: exercise.name });
    expect(log.status).toBe(201);
    const log_id = log.body.data[0].id;

    const set = await agent.post('/api/v1/sets').send({
      user_id,
      session_id,
      log_id,
      exercise_id: exercise.id,
      reps: 5,
      weight: 315,
      rpe: 8,
    });
    expect(set.status).toBe(201);

    const ended = await agent
      .patch(`/api/v1/sessions/${session_id}`)
      .send({ user_id, end_date: '2026-12-31T11:00', session_rpe: 9 });
    expect(ended.status).toBe(200);

    const saved = await agent.get(`/api/v1/sessions/${session_id}`);
    expect(saved.status).toBe(200);
    expect(saved.body.data[0]).toMatchObject({
      session_id,
      name: 'Squat day',
      session_rpe: 9,
      body_weight: 180,
      hours_of_sleep: 8,
      start_date: new Date('2026-12-31T10:00').getTime(),
      end_date: new Date('2026-12-31T11:00').getTime(),
      logs: [{ log_id, name: exercise.name, sets: [{ reps: 5, weight: 315, rpe: 8 }] }],
    });

    const list = await agent
      .get('/api/v1/sessions')
      .query({ user_id, perPage: 10, currentPage: 1 });
    expect(list.status).toBe(200);
    expect(list.body.data.map((item: { id: number }) => item.id)).toEqual([session_id]);
  });

  it('should reject a session without a name', async () => {
    const response = await agent
      .post('/api/v1/sessions')
      .send({ user_id, start_date: '2026-12-31T10:00' });

    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: 'name' })]),
    );
  });

  it('should reject a session from someone who is not signed in', async () => {
    const response = await request(app)
      .post('/api/v1/sessions')
      .send({ user_id, name: 'Squat day', start_date: '2026-12-31T10:00' });

    expect(response.status).toBe(403);
  });
});
