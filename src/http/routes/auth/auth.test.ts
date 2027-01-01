import { expect, test } from 'bun:test';
import { adminEmail, setupApp } from '../../../test/helpers/app.ts';

test('signing in creates an account once', async () => {
    const { signIn } = setupApp();
    const { user } = await signIn();
    expect(user).toMatchObject({
        email: 'ana@example.com',
        firstName: 'ana',
        role: 'user',
        youtubeConnected: false,
    });
    expect(user.username).toMatch(/^ana_[0-9a-f]{6}$/);
    expect((await signIn()).user.id).toBe(user.id);
    expect((await signIn('ben')).user.id).not.toBe(user.id);
});

test('the admin email gets the admin role', async () => {
    const { signIn } = setupApp();
    expect((await signIn(adminEmail.split('@')[0])).user.role).toBe('admin');
});

test('people return to the page they came from, but only within Gains', async () => {
    const { createClient } = setupApp();
    const visit = (next: string) =>
        createClient().visitGoogle('google?next=' + encodeURIComponent(next));
    expect(await visit('/sessions/1')).toBe('/sessions/1');
    for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', '']) {
        expect(await visit(next)).toBe('/');
    }
});

test('a failed sign-in explains why', async () => {
    const { createClient, google, logger } = setupApp();
    const client = createClient();
    expect(await client.visitGoogle('google', 'error=access_denied')).toBe(
        '/login?error=cancelled',
    );
    google.profile.email_verified = false;
    expect(await client.visitGoogle('google')).toBe('/login?error=unverified');
    google.readProfile.mockRejectedValue(new Error('Google answered with 400'));
    expect(await client.visitGoogle('google')).toBe('/login?error=failed');
    expect(logger.error).toHaveBeenCalledWith('auth.google.failed', {
        reason: 'Error: Google answered with 400',
    });
    expect(await (await client.request('auth/me')).json()).toEqual({ user: null });
});

test('an answer from Google that this browser did not ask for is ignored', async () => {
    const { createClient, google } = setupApp();
    const client = createClient();
    await client.request('auth/google');
    const response = await client.request('auth/google/redirect?state=other&code=code');
    expect(response.headers.get('location')).toBe('/login?error=expired');
    expect(google.readProfile).not.toHaveBeenCalled();
});

test('signing out ends the login on the server', async () => {
    const { signIn, app } = setupApp();
    const client = await signIn();
    const start = await client.visitGoogle('google');
    expect(start).toBe('/');
    expect((await client.request('auth/logout', 'POST')).status).toBe(200);
    expect(await (await client.request('auth/me')).json()).toEqual({ user: null });
    const stolen = await app.request('/api/auth/me', { headers: { Cookie: 'login=guess' } });
    expect(await stolen.json()).toEqual({ user: null });
});

test('connecting YouTube is for signed-in users who grant it', async () => {
    const { signIn, createClient, google } = setupApp();
    const visitor = await createClient().request('auth/youtube');
    expect(visitor.headers.get('location')).toBe('/login');

    const client = await signIn();
    const connected = async () =>
        (await (await client.request('auth/me')).json()).user.youtubeConnected;
    google.readYouTubeToken.mockResolvedValueOnce(undefined);
    expect(await client.visitGoogle('youtube?next=/settings')).toBe('/settings?youtube=failed');
    expect(await connected()).toBe(false);
    expect(await client.visitGoogle('youtube?next=/settings')).toBe('/settings?youtube=connected');
    expect(await connected()).toBe(true);
});
