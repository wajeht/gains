import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../app.js';
import db from '../../db/db.js';
import { jwt_secret } from '../../config/env.js';
import { mockGoogle, signIn, waitForDefaultExercises } from './helpers.js';

const SECRETS = /google_access_token|google_refresh_token|access-token|refresh-token/;

/** Calls the API as the given user. */
function as(user_id, role = 'user') {
  const token = jwt.sign({ user_id, role }, jwt_secret);
  return Object.fromEntries(
    ['get', 'post', 'patch', 'delete'].map((method) => [
      method,
      (url) => request(app)[method](url).set('Authorization', `Bearer ${token}`),
    ]),
  );
}

describe('user accounts', () => {
  let victim;
  let other;
  let exercise;

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    await signIn();
    [victim] = await db('users');
    [exercise] = await waitForDefaultExercises(victim.id);

    [other] = await db('users')
      .insert({ email: 'other@example.com', username: 'other_lifter' })
      .returning('*');
    await db('user_details').insert({ user_id: other.id, first_name: 'Other' });
  });

  beforeEach(async () => {
    await db('users').update({ deleted: false, email: victim.email }).where({ id: victim.id });
    await db('user_details').update({ role: 'user', first_name: 'Test' });
  });

  afterAll(() => vi.unstubAllGlobals());

  const details = (user_id) => db('user_details').where({ user_id }).first();

  it('should never return Google tokens', async () => {
    await db('follows').insert({ follower_id: other.id, following_id: victim.id });
    const self = as(victim.id);
    const responses = await Promise.all([
      as(other.id).get('/api/v1/users'),
      as(other.id).get(`/api/v1/users/${victim.id}`),
      as(other.id).get(`/api/v1/users/${victim.id}/followers`),
      as(other.id).get(`/api/v1/users/${other.id}/followers`),
      self.get(`/api/v1/users/${victim.id}`),
      self.patch(`/api/v1/users/${victim.id}`).send({ first_name: 'New' }),
      self
        .patch(`/api/v1/users/${victim.id}/update-personal-information`)
        .send({ first_name: 'New' }),
    ]);

    for (const { status, text } of responses) {
      expect(status).toBe(200);
      expect(text).not.toMatch(SECRETS);
    }
    expect(await details(victim.id)).toMatchObject({
      google_access_token: 'access-token',
      google_refresh_token: 'refresh-token',
    });
  });

  it('should treat the search as text, not SQL', async () => {
    const search = (value) => as(other.id).get('/api/v1/users').query({ search: value });

    expect((await search('LIFTER')).body.data).toHaveLength(2);
    expect((await search('other@')).body.data).toHaveLength(1);
    expect((await search("zzz' or ud.google_refresh_token like 'refresh%")).body.data).toEqual([]);
    expect((await search("O'Brien")).status).toBe(200);
  });

  it("should not let a user change someone else's account", async () => {
    const attacker = as(other.id);
    const url = `/api/v1/users/${victim.id}`;
    const responses = await Promise.all([
      attacker.patch(url).send({ first_name: 'Hacked' }),
      attacker.patch(`${url}/update-personal-information`).send({ first_name: 'Hacked' }),
      attacker.patch(`${url}/update-account-information`).send({ email: 'taken@example.com' }),
      attacker.get(`${url}/download-user-data`),
      attacker.delete(url),
      attacker.delete(`${url}/data`),
      attacker.post(`${url}/restore-data`),
      attacker.post(`${url}/restore-user`),
    ]);

    expect(responses.map(({ status }) => status)).toEqual(Array(8).fill(403));
    expect(await db('users').where({ id: victim.id }).first()).toMatchObject({
      email: victim.email,
      deleted: 0,
    });
    expect((await details(victim.id)).first_name).toBe('Test');
  });

  it('should not let a user make themselves an admin', async () => {
    const self = as(victim.id);
    const url = `/api/v1/users/${victim.id}`;
    await self.patch(url).send({ first_name: 'New', role: 'admin' });
    await self
      .patch(`${url}/update-personal-information`)
      .send({ first_name: 'New', role: 'admin', google_refresh_token: 'x' });

    expect(await details(victim.id)).toMatchObject({
      first_name: 'New',
      role: 'user',
      google_refresh_token: 'refresh-token',
    });
  });

  it("should not hand out someone else's API keys", async () => {
    const attacker = as(other.id);
    const created = await attacker.post('/api/v1/api-keys').send({ user_id: victim.id });
    const listed = await attacker.get(`/api/v1/api-keys/user/${victim.id}`);

    expect([created.status, listed.status]).toEqual([403, 403]);
    expect(await db('api_keys')).toHaveLength(0);

    const own = await attacker.post('/api/v1/api-keys').send({ user_id: other.id });
    expect(own.status).toBe(201);
    expect((await attacker.get(`/api/v1/api-keys/user/${other.id}`)).body.data).toHaveLength(1);
  });

  it("should not upload to someone else's YouTube channel", async () => {
    const session = await as(other.id)
      .post('/api/v1/sessions')
      .send({ user_id: other.id, name: 'Session', start_date: '2026-12-31T10:00' });
    const session_id = session.body.data[0].id;
    const [log] = await db('logs')
      .insert({ user_id: other.id, session_id, exercise_id: exercise.id, name: exercise.name })
      .returning('*');

    const response = await as(other.id)
      .post(`/api/v1/logs/${log.id}/upload-a-video`)
      .field({ user_id: victim.id, session_id })
      .attach('video', Buffer.from('video'), { filename: 'a.mp4', contentType: 'video/mp4' });

    expect(response.status).toBe(403);
    expect(await db('videos')).toHaveLength(0);
  });

  it('should let an admin change any account', async () => {
    const response = await as(other.id, 'admin')
      .patch(`/api/v1/users/${victim.id}`)
      .send({ first_name: 'Renamed', role: 'admin' });

    expect(response.status).toBe(200);
    expect(await details(victim.id)).toMatchObject({ first_name: 'Renamed', role: 'admin' });
  });
});
