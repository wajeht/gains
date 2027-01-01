import { createApp } from '../http/app.ts';
import { createContext } from '../http/context.ts';
import { adminEmail, createFakeGoogle } from './helpers/app.ts';

const app = createApp(
    createContext({
        databaseFile: ':memory:',
        google: createFakeGoogle(),
        mailer: { send: async () => {} },
        adminEmail,
    }),
    './dist/client',
);
Bun.serve({ hostname: '127.0.0.1', port: 4173, fetch: app.fetch });
