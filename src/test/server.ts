import { createApp } from '../http/app.ts';
import { createContext } from '../http/context.ts';
import { adminEmail, createFakeGoogle } from './helpers/app.ts';

const google = createFakeGoogle();
const back = '/api/auth/google/redirect?';
const app = createApp(
    createContext({
        databaseFile: ':memory:',
        // Agrees to everything at once. The code says who signs in.
        google: {
            ...google,
            signInUrl: (state) => back + new URLSearchParams({ state, code: 'ana' }).toString(),
            youtubeUrl: (state) => back + new URLSearchParams({ state, code: 'ana' }).toString(),
            readProfile: async (code) => ({
                ...google.profile,
                email: code + '@example.com',
                given_name: code,
            }),
        },
        mailer: { send: async () => {} },
        adminEmail,
    }),
    './dist/client',
);
Bun.serve({ hostname: '127.0.0.1', port: 4173, fetch: app.fetch });
