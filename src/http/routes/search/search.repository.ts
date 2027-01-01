import { and, asc, desc, eq, or } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { contains } from '../../db/like.ts';
import { users, type blocks, type exercises, type sessions } from '../../db/schema.ts';

const limit = 10;

export function createSearchRepository(db: Database) {
    return {
        /** Looks through the user's own data. */
        findOwn: (
            table: typeof blocks | typeof exercises | typeof sessions,
            userId: number,
            text: string,
        ) =>
            db
                .select({ id: table.id, name: table.name })
                .from(table)
                .where(and(eq(table.userId, userId), contains(table.name, text)))
                .orderBy(desc(table.id))
                .limit(limit)
                .all(),
        findUsers: (text: string) =>
            db
                .select({
                    id: users.id,
                    username: users.username,
                    firstName: users.firstName,
                    lastName: users.lastName,
                    pictureUrl: users.pictureUrl,
                })
                .from(users)
                .where(
                    or(
                        contains(users.username, text),
                        contains(users.firstName, text),
                        contains(users.lastName, text),
                    ),
                )
                .orderBy(asc(users.username))
                .limit(limit)
                .all(),
    };
}
