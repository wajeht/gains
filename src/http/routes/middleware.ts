import type { ErrorHandler, MiddlewareHandler } from 'hono';
import { getCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import { matchedRoutes, routePath } from 'hono/route';
import type { Logger } from '../logger.ts';
import { cookiePrefix, loginCookie } from './auth/cookies.ts';
import type { AuthService } from './auth/auth.service.ts';
import type { User } from './users/users.repository.ts';

/** What signed-in routes can read from the request. */
export interface UserEnv {
    Variables: { user: User; usesApiKey: boolean };
}

export function requestLogger(logger: Logger): MiddlewareHandler {
    return async (c, next) => {
        c.header('Cache-Control', 'no-store');
        const id = crypto.randomUUID();
        c.header('X-Request-ID', id);
        if (!logger.request) return next();
        await logger.request(id, async () => {
            const start = performance.now();
            await next();
            const elapsedMs = Math.round(performance.now() - start);
            if (c.res.status >= 400 || elapsedMs >= 1000) {
                logger.info('api.request.finished', {
                    method: c.req.method,
                    route:
                        matchedRoutes(c).find((route) => !route.path.includes('*'))?.path ??
                        '/api/*',
                    status: c.res.status,
                    elapsedMs,
                });
            }
        });
    };
}

export function apiErrorHandler(logger: Logger): ErrorHandler {
    return (error, c) => {
        if (error instanceof HTTPException && error.status < 500) {
            return c.json({ error: error.message }, error.status);
        }
        logger.error('api.request.failed', {
            method: c.req.method,
            route: routePath(c),
            type: error.name,
        });
        return c.json({ error: 'Something went wrong. Please try again.' }, 500);
    };
}

export function requireUser(auth: AuthService, secureCookies: boolean): MiddlewareHandler<UserEnv> {
    return async (c, next) => {
        const key = /^Bearer (.+)$/.exec(c.req.header('Authorization') ?? '')?.[1];
        const token = getCookie(c, loginCookie, cookiePrefix(secureCookies));
        const user = key ? auth.findKeyOwner(key) : token && auth.findUser(token);
        if (!user) return c.json({ error: 'Sign in to continue.' }, 401);
        c.set('user', user);
        c.set('usesApiKey', !!key);
        await next();
    };
}

/** Keeps a leaked key away from the account itself. */
export const rejectApiKeys: MiddlewareHandler<UserEnv> = async (c, next) => {
    if (c.var.usesApiKey) return c.json({ error: 'API keys can’t do this. Sign in instead.' }, 403);
    await next();
};

export const requireAdmin: MiddlewareHandler<UserEnv> = async (c, next) => {
    if (c.var.user.role !== 'admin') return c.json({ error: 'Only admins can do this.' }, 403);
    await next();
};
