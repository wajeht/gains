import { createHash, randomBytes } from 'crypto';
import type { Google, GoogleProfile } from '../../google.ts';
import type { createKeyCipher } from '../../secret.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import type { createAuthRepository } from './auth.repository.ts';

export const loginDays = 30;

export function tokenHash(token: string) {
    return createHash('sha256').update(token).digest('hex');
}

function username({ given_name }: GoogleProfile) {
    const name = given_name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'lifter';
    return `${name.slice(0, 20)}_${randomBytes(3).toString('hex')}`;
}

export function createAuthService({
    repository,
    users,
    google,
    cipher,
    adminEmail,
}: {
    repository: ReturnType<typeof createAuthRepository>;
    users: UsersRepository;
    google: Google;
    cipher: ReturnType<typeof createKeyCipher>;
    adminEmail: string;
}) {
    function saveUser(profile: GoogleProfile) {
        const role = profile.email === adminEmail ? 'admin' : undefined;
        const existing = users.findByEmail(profile.email);
        if (!existing) {
            return users.create({
                email: profile.email,
                username: username(profile),
                role,
                firstName: profile.given_name,
                lastName: profile.family_name,
                pictureUrl: profile.picture,
            });
        }
        return users.update(existing.id, { role, pictureUrl: profile.picture }) ?? existing;
    }

    return {
        signInUrl: google.signInUrl,
        youtubeUrl: google.youtubeUrl,
        /** Returns the token for the cookie, or nothing when Google hasn't verified the email. */
        async signIn(code: string) {
            const profile = await google.readProfile(code);
            if (!profile.email_verified) return;
            const user = saveUser(profile);
            const token = randomBytes(32).toString('base64url');
            const now = Date.now();
            repository.create(
                {
                    tokenHash: tokenHash(token),
                    userId: user.id,
                    expiresAt: now + loginDays * 86_400_000,
                },
                now,
            );
            return token;
        },
        async connectYouTube(userId: number, code: string) {
            const token = await google.readYouTubeToken(code);
            if (!token) return false;
            users.update(userId, { youtubeToken: cipher.encrypt(token) });
            return true;
        },
        findUser: (token: string) => repository.findUser(tokenHash(token), Date.now()),
        findKeyOwner: (key: string) => repository.findKeyOwner(tokenHash(key), Date.now()),
        signOut: (token: string) => repository.remove(tokenHash(token)),
    };
}

export type AuthService = ReturnType<typeof createAuthService>;
