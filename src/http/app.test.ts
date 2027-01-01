import { expect, onTestFinished, test, vi } from 'bun:test';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createApp } from './app.ts';
import { createFakeGoogle, setupApp } from '../test/helpers/app.ts';
import { createContext } from './context.ts';

const google = createFakeGoogle();
const mailer = { send: vi.fn() };

const context = createContext({
    databaseFile: ':memory:',
    google,
    mailer,
    logger: { info: vi.fn(), error: vi.fn() },
});

test.each(['/healthz', '/api/health'])('%s reports a healthy server', async (path) => {
    const response = await createApp(context).request(path);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ status: 'ok' });
});

test('an unavailable database returns 503 without exposing the error', async () => {
    const error = vi.fn();
    const closed = createContext({
        databaseFile: ':memory:',
        google,
        mailer,
        logger: { info: vi.fn(), error },
    });
    closed.close();
    const response = await createApp(closed).request('/healthz');
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: 'unavailable' });
    expect(error).toHaveBeenCalledWith('health.database.failed');
});

test('unknown API paths answer with JSON', async () => {
    const { signIn } = setupApp();
    const response = await (await signIn()).request('nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
});

test('pages get the app, and only hashed assets are cached', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'gains-'));
    onTestFinished(() => rmSync(directory, { recursive: true }));
    await Bun.write(join(directory, 'index.html'), '<title>Gains</title>');
    await Bun.write(join(directory, 'assets/app-123.js'), 'gains()');
    const app = createApp(context, directory);
    const open = (path: string) => app.request(path, { headers: { Accept: 'text/html' } });

    for (const path of ['/', '/sessions/1', '/people/ana.lift']) {
        const response = await open(path);
        expect(await response.text()).toContain('Gains');
        expect(response.headers.get('cache-control')).toBe('no-cache');
    }
    expect((await open('/assets/app-123.js')).headers.get('cache-control')).toContain('immutable');
    expect((await open('/assets/missing.js')).status).toBe(404);
});
