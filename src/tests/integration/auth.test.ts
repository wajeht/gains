import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app.ts';
import db from '../../db/db.ts';
import { GOOGLE_USER, mockGoogle, signIn, waitForDefaultExercises } from './helpers.ts';

const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
const CHECK_AUTHENTICATION = '/api/v1/users/check-authentication';

type SignedIn = Awaited<ReturnType<typeof signIn>>['agent'];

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
    // Google warns users about apps that ask for more than this.
    expect(url.searchParams.get('scope')).toBe(
      'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
    );
  });

  it('should create a user and sign them in', async () => {
    mockGoogle();
    const { agent, response } = await signIn();
    const url = new URL(response.headers.location, 'http://localhost');

    expect(response.status).toBe(302);
    expect(url.pathname).toBe('/oauth/callback');
    expect(JSON.parse(url.searchParams.get('user')!)).toMatchObject({
      email: GOOGLE_USER.email,
      first_name: 'Test',
      role: 'user',
    });

    const [user] = await db('users').where({ email: GOOGLE_USER.email });
    const [details] = await db('user_details').where({ user_id: user.id });
    expect(details).toMatchObject({ google_access_token: null, google_refresh_token: null });
    expect(await waitForDefaultExercises(user.id)).toHaveLength(17);

    expect((await agent.get(CHECK_AUTHENTICATION)).status).toBe(200);
  });

  it('should reuse the account and keep YouTube connected on the next sign-in', async () => {
    mockGoogle();
    await signIn();
    const [user] = await db('users');
    await waitForDefaultExercises(user.id);
    await db('user_details').update({ google_refresh_token: 'youtube-token' });

    const { agent } = await signIn();

    expect(await db('users')).toHaveLength(1);
    const [details] = await db('user_details').where({ user_id: user.id });
    expect(details.google_refresh_token).toBe('youtube-token');
    const check = await agent.get(CHECK_AUTHENTICATION);
    expect(check.body.data).toEqual([{ youtube_connected: true }]);
  });

  describe('connecting YouTube', () => {
    const connect = async (agent: SignedIn, tokens: object) => {
      const start = await agent.get('/api/auth/google/youtube');
      const url = new URL(start.headers.location);
      mockGoogle({ tokens });
      const response = await agent
        .get('/api/auth/google/redirect')
        .query({ code: 'code', state: url.searchParams.get('state') });
      return { url, response };
    };

    it('should save the access for the signed-in user', async () => {
      mockGoogle();
      const { agent } = await signIn();
      await waitForDefaultExercises((await db('users').first())!.id);
      expect((await agent.get(CHECK_AUTHENTICATION)).body.data).toEqual([
        { youtube_connected: false },
      ]);

      const { url, response } = await connect(agent, { scope: YOUTUBE_SCOPE });

      expect(url.searchParams.get('scope')).toBe(YOUTUBE_SCOPE);
      expect(url.searchParams.get('access_type')).toBe('offline');
      expect(response.headers.location).toBe('/oauth/callback?youtube=connected');
      expect(await db('users')).toHaveLength(1);
      expect(await db('user_details').first()).toMatchObject({
        google_access_token: 'access-token',
        google_refresh_token: 'refresh-token',
      });
      expect((await agent.get(CHECK_AUTHENTICATION)).body.data).toEqual([
        { youtube_connected: true },
      ]);
    });

    it('should not save anything when the user leaves YouTube unticked', async () => {
      mockGoogle();
      const { agent } = await signIn();
      await waitForDefaultExercises((await db('users').first())!.id);

      const { response } = await connect(agent, { scope: 'openid' });

      expect(response.headers.location).toBe('/oauth/callback?youtube=failed');
      expect(await db('user_details').first()).toMatchObject({ google_refresh_token: null });
    });

    it('should ask signed-out users to sign in', async () => {
      const response = await request(app).get('/api/auth/google/youtube');

      expect(response.headers.location).toBe('/dashboard/login');
    });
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
