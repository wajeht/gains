import { Hono } from 'hono';
import type { AppContext } from '../context.ts';
import { createAccessCodesRoutes } from './access-codes/index.ts';
import { createApiKeysRoutes } from './api-keys/index.ts';
import { createAuthRoutes } from './auth/index.ts';
import { createHealthRoutes } from './health/index.ts';
import { apiErrorHandler, rejectApiKeys, requestLogger, requireUser } from './middleware.ts';

export function createApi(context: AppContext) {
    return new Hono()
        .use(requestLogger(context.logger))
        .onError(apiErrorHandler(context.logger))
        .route('/health', createHealthRoutes(context))
        .route('/auth', createAuthRoutes(context))
        .use(requireUser(context.auth, context.secureCookies))
        .route('/access-codes', createAccessCodesRoutes(context))
        .use('/api-keys/*', rejectApiKeys)
        .route('/api-keys', createApiKeysRoutes(context));
}
