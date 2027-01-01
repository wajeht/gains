import { onTestFinished, vi } from 'bun:test';
import { createApp } from '../../http/app.ts';
import { createContext } from '../../http/context.ts';
import type { Google, GoogleProfile } from '../../http/google.ts';

export const adminEmail = 'admin@example.com';

export function createFakeGoogle() {
    const profile: GoogleProfile = {
        email: 'ana@example.com',
        email_verified: true,
        given_name: 'Ana',
        family_name: 'Lift',
        picture: null,
    };
    return {
        profile,
        signInUrl: (state: string) => 'https://google.test/sign-in?state=' + state,
        youtubeUrl: (state: string) => 'https://google.test/youtube?state=' + state,
        readProfile: vi.fn(async () => profile),
        readYouTubeToken: vi.fn(async (): Promise<string | undefined> => 'refresh-token'),
    } satisfies Google & { profile: GoogleProfile };
}

export type TestClient = ReturnType<typeof createClient>;

/** A browser that keeps its cookies. */
function createClient(app: ReturnType<typeof createApp>) {
    const cookies = new Map<string, string>();
    async function request(path: string, method = 'GET', body?: unknown) {
        const headers = new Headers({
            Cookie: Array.from(cookies, ([name, value]) => `${name}=${value}`).join('; '),
        });
        if (body !== undefined) headers.set('Content-Type', 'application/json');
        const response = await app.request('/api/' + path, {
            method,
            headers,
            body: JSON.stringify(body),
        });
        for (const cookie of response.headers.getSetCookie()) {
            const [name = '', value = ''] = (cookie.split(';')[0] ?? '').split('=');
            if (value) cookies.set(name, value);
            else cookies.delete(name);
        }
        return response;
    }
    async function send(path: string, method?: string, body?: unknown) {
        const response = await request(path, method, body);
        if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
        return response.json();
    }
    return {
        request,
        /** Requests that have to work. */
        get: (path: string) => send(path),
        post: (path: string, body: unknown) => send(path, 'POST', body),
        patch: (path: string, body: unknown) => send(path, 'PATCH', body),
        put: (path: string, body: unknown) => send(path, 'PUT', body),
        remove: (path: string) => send(path, 'DELETE'),
        async status(path: string, method?: string, body?: unknown) {
            return (await request(path, method, body)).status;
        },
        /** Goes to Google and back, like a person who agrees to everything. */
        async visitGoogle(path: string, query = 'code=code') {
            const start = await request('auth/' + path);
            const { searchParams } = new URL(start.headers.get('location') ?? '');
            const back = await request(
                `auth/google/redirect?state=${searchParams.get('state')}&${query}`,
            );
            return back.headers.get('location');
        },
    };
}

export function setupApp() {
    const google = createFakeGoogle();
    const logger = { info: vi.fn(), error: vi.fn() };
    const context = createContext({ databaseFile: ':memory:', google, logger, adminEmail });
    onTestFinished(() => context.close());
    const app = createApp(context);

    async function signIn(name = 'ana') {
        google.profile.email = name + '@example.com';
        google.profile.given_name = name;
        const client = createClient(app);
        await client.visitGoogle('google');
        const { user } = await (await client.request('auth/me')).json();
        return { ...client, user };
    }
    return { app, context, google, logger, signIn, createClient: () => createClient(app) };
}
