import { and, eq, gt, lte } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { logins, users } from '../../db/schema.ts';

export function createAuthRepository(db: Database) {
    return {
        findUser: (tokenHash: string, now: number) =>
            db
                .select({ user: users })
                .from(logins)
                .innerJoin(users, eq(users.id, logins.userId))
                .where(and(eq(logins.tokenHash, tokenHash), gt(logins.expiresAt, now)))
                .get()?.user,
        create(value: typeof logins.$inferInsert, now: number) {
            db.delete(logins).where(lte(logins.expiresAt, now)).run();
            db.insert(logins).values(value).run();
        },
        remove: (tokenHash: string) =>
            db.delete(logins).where(eq(logins.tokenHash, tokenHash)).run(),
    };
}
