import { expect, onTestFinished, spyOn, test } from 'bun:test';
import { createGoogle } from './google.ts';

const google = createGoogle({
    clientId: 'id',
    clientSecret: 'secret',
    redirectUrl: 'http://localhost/api/auth/google/redirect',
});

function answer(...bodies: unknown[]) {
    const spy = spyOn(globalThis, 'fetch');
    onTestFinished(() => spy.mockRestore());
    for (const body of bodies) spy.mockResolvedValueOnce(Response.json(body));
    return spy;
}

test('signing in asks for the profile only, and YouTube is separate', () => {
    const scope = (url: string) => new URL(url).searchParams.get('scope');
    expect(scope(google.signInUrl('x'))).toBe('openid email profile');
    expect(scope(google.youtubeUrl('x'))).toBe('https://www.googleapis.com/auth/youtube.upload');
    expect(new URL(google.youtubeUrl('x')).searchParams.get('access_type')).toBe('offline');
});

test('reads the profile with the access token', async () => {
    const fetch = answer(
        { access_token: 'access' },
        { email: 'Ana@Example.com', email_verified: true },
    );
    expect(await google.readProfile('code')).toEqual({
        email: 'ana@example.com',
        email_verified: true,
        given_name: '',
        family_name: '',
        picture: null,
    });
    expect(fetch.mock.calls[1]?.[1]?.headers).toEqual({ Authorization: 'Bearer access' });
});

test('only keeps the YouTube token when uploads are allowed', async () => {
    const token = { access_token: 'access', refresh_token: 'refresh' };
    answer({ ...token, scope: 'https://www.googleapis.com/auth/youtube.upload' });
    expect(await google.readYouTubeToken('code')).toBe('refresh');
    answer({ ...token, scope: 'openid' });
    expect(await google.readYouTubeToken('code')).toBeUndefined();
});
