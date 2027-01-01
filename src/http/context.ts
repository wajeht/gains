import { openDatabase } from './db/index.ts';
import type { Google } from './google.ts';
import { createLogger, type Logger } from './logger.ts';
import {
    createAccessCodesRepository,
    createAccessCodesService,
} from './routes/access-codes/index.ts';
import { createApiKeysRepository, createApiKeysService } from './routes/api-keys/index.ts';
import { createAuthRepository, createAuthService } from './routes/auth/index.ts';
import { createHealthRepository, createHealthService } from './routes/health/index.ts';
import { createUsersRepository } from './routes/users/index.ts';
import { createKeyCipher, loadServerSecret } from './secret.ts';

interface ContextOptions {
    readonly databaseFile: string;
    readonly google: Google;
    readonly logger?: Logger;
    readonly adminEmail?: string;
    readonly secureCookies?: boolean;
}

export function createContext({
    databaseFile,
    google,
    logger = createLogger(),
    adminEmail = '',
    secureCookies = false,
}: ContextOptions) {
    const db = openDatabase(databaseFile);
    try {
        const cipher = createKeyCipher(loadServerSecret(databaseFile));
        const users = createUsersRepository(db);
        return {
            logger,
            secureCookies,
            health: createHealthService({ repository: createHealthRepository(db), logger }),
            auth: createAuthService({
                repository: createAuthRepository(db),
                users,
                google,
                cipher,
                adminEmail,
            }),
            accessCodes: createAccessCodesService({
                repository: createAccessCodesRepository(db),
            }),
            apiKeys: createApiKeysService({ repository: createApiKeysRepository(db) }),
            close: () => db.$client.close(),
        };
    } catch (error) {
        db.$client.close();
        throw error;
    }
}

export type AppContext = ReturnType<typeof createContext>;
