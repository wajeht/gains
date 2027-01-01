import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { AppContext } from '../../context.ts';
import type { User } from '../users/users.repository.ts';
import { loginDays } from './auth.service.ts';
import { cookiePrefix, loginCookie } from './cookies.ts';

const attempt = z.object({
    state: z.uuid(),
    purpose: z.enum(['signIn', 'youtube']),
    // Only a path within Gains, so a link can't send people elsewhere.
    next: z
        .string()
        .regex(/^\/(?![/\\])/)
        .catch('/'),
});

function account(user: User) {
    const { id, username, email, role, firstName, lastName, pictureUrl, youtubeToken } = user;
    return {
        id,
        username,
        email,
        role,
        firstName,
        lastName,
        pictureUrl,
        youtubeConnected: !!youtubeToken,
    };
}

export function createAuthRoutes({ auth, logger, secureCookies }: AppContext) {
    const prefix = cookiePrefix(secureCookies);
    const cookie = {
        httpOnly: true,
        secure: secureCookies,
        sameSite: 'Lax' as const,
        path: '/',
        prefix,
    };

    function startAttempt(c: Context, purpose: 'signIn' | 'youtube') {
        const state = crypto.randomUUID();
        const value = attempt.parse({ state, purpose, next: c.req.query('next') });
        setCookie(c, 'attempt', new URLSearchParams(value).toString(), { ...cookie, maxAge: 600 });
        return state;
    }

    function readAttempt(c: Context) {
        const value = getCookie(c, 'attempt', prefix);
        deleteCookie(c, 'attempt', cookie);
        if (!value) return;
        const parsed = attempt.safeParse(Object.fromEntries(new URLSearchParams(value)));
        return parsed.data?.state === c.req.query('state') ? parsed.data : undefined;
    }

    function readUser(c: Context) {
        const token = getCookie(c, loginCookie, prefix);
        return token ? auth.findUser(token) : undefined;
    }

    return new Hono()
        .get('/me', (c) => {
            const user = readUser(c);
            return c.json({ user: user ? account(user) : null });
        })
        .get('/google', (c) => c.redirect(auth.signInUrl(startAttempt(c, 'signIn'))))
        .get('/youtube', (c) => {
            if (!readUser(c)) return c.redirect('/login');
            return c.redirect(auth.youtubeUrl(startAttempt(c, 'youtube')));
        })
        .get('/google/redirect', async (c) => {
            const saved = readAttempt(c);
            const code = c.req.query('code');
            if (saved?.purpose === 'youtube') {
                const back = new URL(saved.next, 'http://gains');
                const user = readUser(c);
                let connected = false;
                try {
                    connected = !!user && !!code && (await auth.connectYouTube(user.id, code));
                } catch (error) {
                    logger.error('auth.youtube.failed', { reason: String(error) });
                }
                back.searchParams.set('youtube', connected ? 'connected' : 'failed');
                return c.redirect(back.pathname + back.search);
            }
            if (!saved) return c.redirect('/login?error=expired');
            if (!code) return c.redirect('/login?error=cancelled');
            try {
                const token = await auth.signIn(code);
                if (!token) return c.redirect('/login?error=unverified');
                setCookie(c, loginCookie, token, { ...cookie, maxAge: loginDays * 86_400 });
                return c.redirect(saved.next);
            } catch (error) {
                logger.error('auth.google.failed', { reason: String(error) });
                return c.redirect('/login?error=failed');
            }
        })
        .post('/logout', (c) => {
            const token = getCookie(c, loginCookie, prefix);
            if (token) auth.signOut(token);
            deleteCookie(c, loginCookie, cookie);
            return c.json({ user: null });
        });
}
