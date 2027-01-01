import { Hono } from 'hono';
import type { AppContext } from '../context.ts';
import { createAccessCodesRoutes } from './access-codes/index.ts';
import { createApiKeysRoutes } from './api-keys/index.ts';
import { createAuthRoutes } from './auth/index.ts';
import { createBlocksRoutes } from './blocks/index.ts';
import { createCategoriesRoutes } from './categories/index.ts';
import { createExercisesRoutes } from './exercises/index.ts';
import { createHealthRoutes } from './health/index.ts';
import { createLogsRoutes } from './logs/index.ts';
import { createSessionsRoutes } from './sessions/index.ts';
import { createSetsRoutes } from './sets/index.ts';
import { createUploadRoutes, createVideosRoutes } from './videos/index.ts';
import { createCheckInsRoutes } from './check-ins/index.ts';
import { createReportsRoutes } from './reports/index.ts';
import { createSearchRoutes } from './search/index.ts';
import { createCommentsRoutes, createSessionCommentsRoutes } from './comments/index.ts';
import { createFeedRoutes } from './feed/index.ts';
import { createMessagesRoutes } from './messages/index.ts';
import { createUsersRoutes } from './users/index.ts';
import { createAccountRoutes } from './account/index.ts';
import { createAdminRoutes } from './admin/index.ts';
import { apiErrorHandler, rejectApiKeys, requestLogger, requireUser } from './middleware.ts';

export function createApi(context: AppContext) {
    return new Hono()
        .use(requestLogger(context.logger))
        .onError(apiErrorHandler(context.logger))
        .route('/health', createHealthRoutes(context))
        .route('/auth', createAuthRoutes(context))
        .use(requireUser(context.auth, context.secureCookies))
        .route('/access-codes', createAccessCodesRoutes(context))
        .route('/blocks', createBlocksRoutes(context))
        .route('/categories', createCategoriesRoutes(context))
        .route('/exercises', createExercisesRoutes(context))
        .route('/sessions', createSessionsRoutes(context))
        .route('/logs', createLogsRoutes(context))
        .route('/logs', createUploadRoutes(context))
        .route('/sets', createSetsRoutes(context))
        .route('/check-ins', createCheckInsRoutes(context))
        .route('/reports', createReportsRoutes(context))
        .route('/search', createSearchRoutes(context))
        .route('/sessions', createSessionCommentsRoutes(context))
        .route('/comments', createCommentsRoutes(context))
        .route('/feed', createFeedRoutes(context))
        .route('/messages', createMessagesRoutes(context))
        .route('/users', createUsersRoutes(context))
        .route('/videos', createVideosRoutes(context))
        .use('/account/*', rejectApiKeys)
        .use('/admin/*', rejectApiKeys)
        .use('/api-keys/*', rejectApiKeys)
        .route('/account', createAccountRoutes(context))
        .route('/admin', createAdminRoutes(context))
        .route('/api-keys', createApiKeysRoutes(context));
}
