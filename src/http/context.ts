import { openDatabase } from './db/index.ts';
import type { Google } from './google.ts';
import { createLogger, type Logger } from './logger.ts';
import {
    createAccessCodesRepository,
    createAccessCodesService,
} from './routes/access-codes/index.ts';
import { createApiKeysRepository, createApiKeysService } from './routes/api-keys/index.ts';
import { createAuthRepository, createAuthService } from './routes/auth/index.ts';
import { createBlocksRepository, createBlocksService } from './routes/blocks/index.ts';
import { createCategoriesRepository, createCategoriesService } from './routes/categories/index.ts';
import { createExercisesRepository, createExercisesService } from './routes/exercises/index.ts';
import { createHealthRepository, createHealthService } from './routes/health/index.ts';
import { createLogsRepository, createLogsService } from './routes/logs/index.ts';
import { createSessionsRepository, createSessionsService } from './routes/sessions/index.ts';
import { createSetsRepository, createSetsService } from './routes/sets/index.ts';
import { createCommentsRepository, createCommentsService } from './routes/comments/index.ts';
import { createFollowsRepository } from './routes/follows/index.ts';
import { createMessagesRepository, createMessagesService } from './routes/messages/index.ts';
import { createUsersRepository, createUsersService } from './routes/users/index.ts';
import { createVideosRepository, createVideosService } from './routes/videos/index.ts';
import { createCheckInsRepository, createCheckInsService } from './routes/check-ins/index.ts';
import { createReportsRepository, createReportsService } from './routes/reports/index.ts';
import { createSearchRepository, createSearchService } from './routes/search/index.ts';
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
        const categories = createCategoriesRepository(db);
        const blocks = createBlocksRepository(db);
        const sessions = createSessionsRepository(db);
        const logs = createLogsRepository(db);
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
            blocks: createBlocksService({ repository: blocks }),
            categories: createCategoriesService({ repository: categories }),
            exercises: createExercisesService({
                repository: createExercisesRepository(db),
                categories,
            }),
            sessions: createSessionsService({ repository: sessions, blocks }),
            logs: createLogsService({ repository: logs, sessions }),
            sets: createSetsService({ repository: createSetsRepository(db), logs }),
            videos: createVideosService({
                repository: createVideosRepository(db),
                logs,
                users,
                google,
                cipher,
            }),
            checkIns: createCheckInsService({ repository: createCheckInsRepository(db) }),
            reports: createReportsService({ repository: createReportsRepository(db) }),
            search: createSearchService({ repository: createSearchRepository(db) }),
            comments: createCommentsService({
                repository: createCommentsRepository(db),
                sessions,
            }),
            messages: createMessagesService({
                repository: createMessagesRepository(db),
                users,
            }),
            users: createUsersService({
                repository: users,
                follows: createFollowsRepository(db),
                sessions,
            }),
            close: () => db.$client.close(),
        };
    } catch (error) {
        db.$client.close();
        throw error;
    }
}

export type AppContext = ReturnType<typeof createContext>;
