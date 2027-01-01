import { z } from 'zod';

const youtubeScope = 'https://www.googleapis.com/auth/youtube.upload';

const tokens = z.object({
    access_token: z.string(),
    refresh_token: z.string().optional(),
    scope: z.string().default(''),
});
const profile = z.object({
    email: z.email().toLowerCase(),
    email_verified: z.boolean(),
    given_name: z.string().default(''),
    family_name: z.string().default(''),
    picture: z.url().nullable().default(null),
});
export type GoogleProfile = z.infer<typeof profile>;

interface Options {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUrl: string;
}

async function readJson<T>(response: Response, schema: z.ZodType<T>) {
    if (!response.ok) throw new Error(`Google answered with ${response.status}`);
    return schema.parse(await response.json());
}

export function createGoogle({ clientId, clientSecret, redirectUrl }: Options) {
    function consentUrl(options: Record<string, string>) {
        const query = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUrl,
            response_type: 'code',
            ...options,
        });
        return 'https://accounts.google.com/o/oauth2/v2/auth?' + query;
    }

    async function exchangeCode(code: string) {
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUrl,
                grant_type: 'authorization_code',
            }),
        });
        return readJson(response, tokens);
    }

    return {
        /** Only asks who the user is, as Google warns about apps that ask for more. */
        signInUrl: (state: string) =>
            consentUrl({ state, scope: 'openid email profile', prompt: 'select_account' }),
        /** Google only hands out a refresh token when the user agrees to offline access. */
        youtubeUrl: (state: string) =>
            consentUrl({ state, scope: youtubeScope, access_type: 'offline', prompt: 'consent' }),
        async readProfile(code: string) {
            const { access_token } = await exchangeCode(code);
            const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
                headers: { Authorization: 'Bearer ' + access_token },
            });
            return readJson(response, profile);
        },
        /** Returns nothing when the user left the box for YouTube unticked. */
        async readYouTubeToken(code: string) {
            const { refresh_token, scope } = await exchangeCode(code);
            return scope.split(' ').includes(youtubeScope) ? refresh_token : undefined;
        },
    };
}

export type Google = ReturnType<typeof createGoogle>;
