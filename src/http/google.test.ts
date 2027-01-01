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

test('refreshing tells a revoked connection from a broken request', async () => {
    const fetch = spyOn(globalThis, 'fetch');
    onTestFinished(() => fetch.mockRestore());
    fetch.mockResolvedValueOnce(Response.json({ access_token: 'access' }));
    expect(await google.createAccessToken('refresh')).toBe('access');
    fetch.mockResolvedValueOnce(Response.json({ error: 'invalid_grant' }, { status: 400 }));
    expect(await google.createAccessToken('refresh')).toBeUndefined();
    fetch.mockResolvedValueOnce(Response.json({ error: 'invalid_client' }, { status: 400 }));
    expect(google.createAccessToken('refresh')).rejects.toThrow('invalid_client');
});

test('a video streams through to YouTube with its size', async () => {
    const received: { path: string; headers: Headers; body: string }[] = [];
    const youtube = Bun.serve({
        port: 0,
        async fetch(request) {
            const { pathname } = new URL(request.url);
            received.push({
                path: pathname,
                headers: request.headers,
                body: await request.text(),
            });
            if (pathname === '/session') return Response.json({ id: 'youtube-id' });
            return new Response(null, {
                headers: { Location: request.url.replace('start', 'session') },
            });
        },
    });
    const realFetch = globalThis.fetch;
    const fetch = spyOn(globalThis, 'fetch');
    onTestFinished(async () => {
        fetch.mockRestore();
        await youtube.stop(true);
    });
    fetch.mockImplementationOnce(((_url: string, init?: RequestInit) =>
        realFetch(youtube.url + 'start', init)) as typeof globalThis.fetch);

    const chunks = ['first ', 'second'];
    const body = new ReadableStream<Uint8Array>({
        async pull(controller) {
            const chunk = chunks.shift();
            if (!chunk) return controller.close();
            await Bun.sleep(5);
            controller.enqueue(new TextEncoder().encode(chunk));
        },
    });
    const video = { title: 'Squat - Workout', type: 'video/mp4', size: 12, body };
    expect(await google.uploadVideo('access', video)).toBe('youtube-id');

    const [start, session] = received;
    expect(start?.headers.get('authorization')).toBe('Bearer access');
    expect(start?.headers.get('x-upload-content-length')).toBe('12');
    expect(JSON.parse(start?.body ?? '')).toMatchObject({
        snippet: { title: 'Squat - Workout' },
        status: { privacyStatus: 'unlisted' },
    });
    expect(session?.body).toBe('first second');
    expect(session?.headers.get('content-length')).toBe('12');
    expect(session?.headers.get('content-type')).toBe('video/mp4');
});
