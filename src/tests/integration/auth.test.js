import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app.js';
import db from '../../db/db.js';
import { GOOGLE_USER, mockGoogle, signIn, waitForDefaultExercises } from './helpers.js';

const CHECK_AUTHENTICATION = '/api/v1/users/check-authentication';

describe('sign-in', () => {
  beforeAll(() => db.migrate.latest());
  beforeEach(() => db('users').del());
  afterEach(() => vi.unstubAllGlobals());

  it('should send the user to Google with a state', async () => {
    const response = await request(app).get('/api/auth/google');
    const url = new URL(response.headers.location);

    expect(response.status).toBe(302);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('client_id')).toBe('test-client-id');
    expect(url.searchParams.get('state')).toBeTruthy();
  });

  it('should create a user and sign them in', async () => {
    mockGoogle();
    const { agent, response } = await signIn();
    const url = new URL(response.headers.location, 'http://localhost');

    expect(response.status).toBe(302);
    expect(url.pathname).toBe('/oauth/callback');
    expect(JSON.parse(url.searchParams.get('user'))).toMatchObject({
      email: GOOGLE_USER.email,
      first_name: 'Test',
      role: 'user',
    });

    const [user] = await db('users').where({ email: GOOGLE_USER.email });
    const [details] = await db('user_details').where({ user_id: user.id });
    expect(details).toMatchObject({
      google_access_token: 'access-token',
      google_refresh_token: 'refresh-token',
    });
    expect(await waitForDefaultExercises(user.id)).toHaveLength(17);

    expect((await agent.get(CHECK_AUTHENTICATION)).status).toBe(200);
  });

  it('should reuse the account and keep the refresh token on the next sign-in', async () => {
    mockGoogle();
    await signIn();
    const [user] = await db('users');
    await waitForDefaultExercises(user.id);

    mockGoogle({ tokens: { access_token: 'new-access-token', refresh_token: undefined } });
    const { agent } = await signIn();

    expect(await db('users')).toHaveLength(1);
    const [details] = await db('user_details').where({ user_id: user.id });
    expect(details.google_access_token).toBe('new-access-token');
    expect(details.google_refresh_token).toBe('refresh-token');
    expect((await agent.get(CHECK_AUTHENTICATION)).status).toBe(200);
  });

  it('should make the configured email an admin', async () => {
    mockGoogle({ user: { ...GOOGLE_USER, email: 'admin@example.com' } });
    await signIn();

    const [user] = await db('users');
    await waitForDefaultExercises(user.id);
    const [details] = await db('user_details').where({ user_id: user.id });
    expect(details.role).toBe('admin');
  });

  it('should reject a state that does not match', async () => {
    const fetchMock = mockGoogle();
    const agent = request.agent(app);
    await agent.get('/api/auth/google');
    const response = await agent
      .get('/api/auth/google/redirect')
      .query({ code: 'code', state: crypto.randomUUID() });

    expect(response.headers.location).toBe('/login?error=invalid_state');
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await agent.get(CHECK_AUTHENTICATION)).status).toBe(403);
  });

  it('should reject an unverified email', async () => {
    mockGoogle({ user: { ...GOOGLE_USER, verified_email: false } });
    const { agent, response } = await signIn();

    expect(response.headers.location).toBe('/login?error=unverified_email');
    expect(await db('users')).toHaveLength(0);
    expect((await agent.get(CHECK_AUTHENTICATION)).status).toBe(403);
  });

  it('should fail when Google refuses the code', async () => {
    mockGoogle({ tokenStatus: 400 });
    const { response } = await signIn();

    expect(response.headers.location).toBe('/login?error=oauth_failed');
    expect(await db('users')).toHaveLength(0);
  });

  it('should reject a forged token', async () => {
    const response = await request(app)
      .get(CHECK_AUTHENTICATION)
      .set('Authorization', 'Bearer not-a-real-token');

    expect(response.status).toBe(401);
  });
});
