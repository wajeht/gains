import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import db from '../../db/db.ts';
import type { User } from '../../db/tables.ts';
import { as, insert, mockGoogle, signIn, waitForDefaultExercises, type Client } from './helpers.ts';

/** Gives a user one of everything they can own. */
async function createWorkout(user_id: number) {
  const category = await insert('exercise_categories', { user_id, name: 'Chest' });
  const block = await insert('blocks', { user_id, name: 'Block' });
  const exercise = await insert('exercises', {
    user_id,
    name: 'Bench',
    exercise_category_id: category.id,
  });
  const session = await insert('sessions', {
    user_id,
    name: 'Session',
    block_id: block.id,
    end_date: '2026-12-31T11:00',
  });
  const variable = await insert('variables', {
    user_id,
    session_id: session.id,
    body_weight: 180,
  });
  const log = await insert('logs', {
    user_id,
    session_id: session.id,
    exercise_id: exercise.id,
    name: 'Bench',
  });
  const set = await insert('sets', {
    user_id,
    session_id: session.id,
    exercise_id: exercise.id,
    log_id: log.id,
    reps: 5,
  });
  const video = await insert('videos', { user_id, session_id: session.id, log_id: log.id });
  return { category, block, exercise, session, variable, log, set, video };
}

type Workout = Awaited<ReturnType<typeof createWorkout>>;

describe('ownership', () => {
  let victim: User;
  let other: User;
  let theirs: Workout;
  let own: Workout;
  let attacker: Client;

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    await signIn();
    [victim] = await db('users');
    await waitForDefaultExercises(victim.id);
    other = await insert('users', { email: 'other@example.com', username: 'other_lifter' });
    // A details id that differs from the user id, as they aren't guaranteed to match.
    await db('user_details').insert({ id: 50, user_id: other.id, first_name: 'Other' });
    attacker = as(other.id);
  });

  beforeEach(async () => {
    theirs = await createWorkout(victim.id);
    own = await createWorkout(other.id);
  });

  afterAll(() => vi.unstubAllGlobals());

  it('should not let a request name another user', async () => {
    const responses = await Promise.all([
      attacker.get('/api/v1/messages').query({ user_id: victim.id }),
      attacker.get(`/api/v1/messages/${other.id}`).query({ user_id: victim.id }),
      attacker.get('/api/v1/sessions').query({ user_id: victim.id }),
      attacker.get('/api/v1/exercises').query({ user_id: victim.id }),
      attacker.get('/api/v1/blocks').query({ user_id: victim.id }),
      attacker.get(`/api/v1/variables/bodyweight/${victim.id}`),
      attacker.get(`/api/v1/variables/recent-prs/${victim.id}`),
      attacker.post('/api/v1/messages').send({
        sender_id: victim.id,
        recipient_id: other.id,
        content: 'hi',
      }),
      attacker.post('/api/v1/comments').send({
        user_id: victim.id,
        session_id: theirs.session.id,
        comment: 'hi',
      }),
      attacker.post('/api/v1/blocks').send({ user_id: victim.id, name: 'Hacked' }),
      attacker.delete(`/api/v1/sessions/${theirs.session.id}`).send({ user_id: victim.id }),
      attacker.post('/api/v1/users').send({ username: 'brandnew', email: 'new@example.com' }),
    ]);

    expect(responses.map(({ status }) => status)).toEqual(Array(responses.length).fill(403));
  });

  it("should not let a user change someone else's rows", async () => {
    const user_id = other.id;
    const { session, log, exercise, set, variable, category, block } = theirs;
    const refs = { session_id: session.id, log_id: log.id, exercise_id: exercise.id };
    const ownRefs = {
      session_id: own.session.id,
      log_id: own.log.id,
      exercise_id: own.exercise.id,
    };
    const tables = ['sets', 'logs', 'sessions', 'variables', 'exercises', 'tags'];
    const rows = () => Promise.all(tables.map((table) => db(table).select('*')));
    const before = await rows();

    const responses = await Promise.all([
      attacker.patch(`/api/v1/sets/${set.id}`).send({ user_id, reps: 99 }),
      attacker.delete(`/api/v1/sets/${set.id}`).send({ user_id }),
      attacker.post('/api/v1/sets').send({ user_id, ...ownRefs, log_id: log.id, reps: 1 }),
      attacker.patch(`/api/v1/sets/${own.set.id}`).send({ user_id, log_id: log.id }),
      attacker.patch(`/api/v1/sessions/${session.id}`).send({ user_id, name: 'Hacked' }),
      attacker.delete(`/api/v1/sessions/${session.id}`).send({ user_id }),
      attacker.delete(`/api/v1/variables/${variable.id}`).query({ user_id }),
      attacker
        .post('/api/v1/logs')
        .send({ user_id, ...ownRefs, session_id: session.id, name: 'x' }),
      attacker.patch(`/api/v1/logs/${log.id}/update-private-state`).send({ private: false }),
      attacker.delete(`/api/v1/logs/${log.id}`),
      attacker
        .post('/api/v1/logs/multiple')
        .send({ user_id, session_id: session.id, logs: [{ ...refs, name: 'x' }] }),
      attacker
        .post('/api/v1/logs/multiple')
        .send({ user_id, session_id: own.session.id, logs: [{ ...refs, name: 'x' }] }),
      attacker.post('/api/v1/tags').send({ user_id, log_id: log.id, name: 'x' }),
      attacker
        .patch(
          `/api/v1/exercises/${exercise.id}/sessions/${session.id}/update-exercise-note/${log.id}`,
        )
        .send({ user_id, notes: 'x' }),
      attacker.get(`/api/v1/blocks/${block.id}`),
      attacker.get(`/api/v1/exercises/${exercise.id}`),
      attacker.get(`/api/v1/exercises/${exercise.id}/history`).query({ user_id }),
      attacker.get('/api/v1/exercises').query({ user_id, exercise_category_id: category.id }),
    ]);

    // Never a 403: the web app would sign the user out.
    for (const { status, request: req } of responses) {
      expect([400, 404], `${req.method} ${req.url}`).toContain(status);
    }
    expect(await rows()).toEqual(before);
  });

  it("should not attach a video to someone else's log", async () => {
    const response = await attacker
      .post(`/api/v1/logs/${theirs.log.id}/upload-a-video`)
      .field({ user_id: other.id, session_id: theirs.session.id })
      .attach('video', Buffer.from('video'), { filename: 'a.mp4', contentType: 'video/mp4' });

    expect(response.status).toBe(404);
    expect(await db('videos').where({ log_id: theirs.log.id })).toHaveLength(1);
  });

  it('should save several logs to the signed-in user and session', async () => {
    const session_id = own.session.id;
    const response = await attacker.post('/api/v1/logs/multiple').send({
      user_id: other.id,
      session_id,
      logs: [
        {
          user_id: victim.id,
          session_id: theirs.session.id,
          exercise_id: own.exercise.id,
          name: 'Bench',
          collapsed: false,
        },
      ],
    });

    expect(response.status).toBe(201);
    expect(response.body.data[0]).toMatchObject({ user_id: other.id, session_id, name: 'Bench' });
  });

  it('should only list what belongs to the user', async () => {
    for (const resource of ['blocks', 'exercises', 'exercise-categories']) {
      const { body } = await attacker.get(`/api/v1/${resource}`);
      expect(body.data.length, resource).toBeGreaterThan(0);
      expect(new Set(body.data.map((row: { user_id: number }) => row.user_id)), resource).toEqual(
        new Set([other.id]),
      );
    }
  });

  it('should keep private logs and unfinished sessions to their owner', async () => {
    const { session, log, video } = theirs;
    const see = async (user: Client) => {
      const [details, list, file, comments] = await Promise.all([
        user.get(`/api/v1/sessions/${session.id}`),
        user.get(`/api/v1/sessions/sessions-with-videos/${victim.id}`),
        user.get(`/api/v1/videos/${video.id}`),
        user.get(`/api/v1/comments/sessions/${session.id}`),
      ]);
      const listed = list.body.data.find((row: { id: number }) => row.id === session.id);
      return {
        logs: details.body.data?.[0]?.logs.length,
        videos: listed?.videos.length,
        video: file.status,
        comments: comments.status,
      };
    };
    const everything = { logs: 1, videos: 1, video: 200, comments: 200 };
    const nothing = { logs: undefined, videos: undefined, video: 400, comments: 400 };

    expect(await see(as(victim.id))).toEqual(everything);
    expect(await see(attacker)).toEqual({ ...nothing, logs: 0, comments: 200 });

    await db('logs').where({ id: log.id }).update({ private: false });
    expect(await see(attacker)).toEqual(everything);

    await db('sessions').where({ id: session.id }).update({ end_date: null });
    expect(await see(as(victim.id))).toEqual(everything);
    expect(await see(attacker)).toEqual(nothing);
  });

  it("should not show other people's personal details", async () => {
    await db('follows')
      .insert({ follower_id: other.id, following_id: victim.id })
      .onConflict()
      .ignore();
    await as(victim.id)
      .post('/api/v1/comments')
      .send({ user_id: victim.id, session_id: own.session.id, comment: 'Nice' });
    const urls = [
      '/api/v1/users',
      `/api/v1/users/${victim.id}`,
      `/api/v1/users/${victim.id}/followers`,
      `/api/v1/users/${other.id}/followers`,
      `/api/v1/comments/sessions/${own.session.id}`,
    ];

    for (const url of urls) {
      const response = await attacker.get(url);
      expect(response.status, url).toBe(200);
      expect(response.text, url).not.toContain(victim.email);
    }
    const search = (user: Client, text: string) =>
      user.get('/api/v1/users').query({ search: text });
    expect((await search(attacker, victim.email)).body.data).toEqual([]);
    expect((await search(as(other.id, 'admin'), victim.email)).body.data[0].email).toBe(
      victim.email,
    );

    const [self] = (await attacker.get(`/api/v1/users/${other.id}`)).body.data;
    expect(self).toMatchObject({ id: other.id, email: 'other@example.com' });
  });

  it('should date comments by when they were written', async () => {
    await db('comments').insert({
      user_id: victim.id,
      session_id: own.session.id,
      comment: 'Nice',
      created_at: '2020-01-02 03:04:05',
    });
    const { body } = await attacker.get(`/api/v1/comments/sessions/${own.session.id}`);

    expect(body.data[0]).toMatchObject({
      comment: 'Nice',
      created_at: '2020-01-02 03:04:05',
      username: victim.username,
    });
  });

  it('should let users follow, unfollow and remove followers, but only for themselves', async () => {
    await db('follows').del();
    const third = await insert('users', { email: 'third@example.com', username: 'third_lifter' });
    await db('user_details').insert({ user_id: third.id });
    const follow = (user: Client, follower_id: number, following_id: number) =>
      user.post(`/api/v1/users/${following_id}/follow`).send({ follower_id });

    expect((await follow(attacker, other.id, other.id)).status).toBe(400);
    expect((await follow(attacker, victim.id, third.id)).status).toBe(403);
    expect((await follow(attacker, victim.id, other.id)).status).toBe(404);
    expect(await db('follows')).toHaveLength(0);

    expect((await follow(attacker, other.id, victim.id)).body.data.following).toBe(true);
    expect((await follow(as(victim.id), other.id, victim.id)).body.data.following).toBe(false);
    expect(await db('follows')).toHaveLength(0);
  });

  it('should sign users out when they delete their account', async () => {
    const { headers } = await attacker.delete(`/api/v1/users/${other.id}`);
    await db('users').where({ id: other.id }).update({ deleted: false });

    expect(headers['set-cookie']?.[0]).toMatch(/^token=;/);
  });

  it('should let admins give a user a new email', async () => {
    const response = await as(victim.id, 'admin')
      .patch(`/api/v1/users/${other.id}`)
      .send({ email: 'changed@example.com' });
    await db('users').where({ id: other.id }).update({ email: 'other@example.com' });

    expect(response.status).toBe(200);
  });

  it('should sign in with the user id, not the id of their details', async () => {
    mockGoogle({
      user: { email: 'other@example.com', verified_email: true, given_name: 'Other' },
    });
    const { response } = await signIn();
    const user = new URL(response.headers.location, 'http://localhost').searchParams.get('user');

    expect(JSON.parse(user!).id).toBe(other.id);
  });
});
