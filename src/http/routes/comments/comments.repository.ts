import { asc, eq } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { comments, sessions, users } from '../../db/schema.ts';
import { publicUser } from '../users/users.repository.ts';

export function createCommentsRepository(db: Database) {
    return {
        list: (sessionId: number) =>
            db
                .select({
                    id: comments.id,
                    body: comments.body,
                    createdAt: comments.createdAt,
                    user: publicUser,
                })
                .from(comments)
                .innerJoin(users, eq(users.id, comments.userId))
                .where(eq(comments.sessionId, sessionId))
                .orderBy(asc(comments.id))
                .all(),
        /** The two people who may delete a comment. */
        owners: (id: number) =>
            db
                .select({ authorId: comments.userId, sessionUserId: sessions.userId })
                .from(comments)
                .innerJoin(sessions, eq(sessions.id, comments.sessionId))
                .where(eq(comments.id, id))
                .get(),
        create: (value: typeof comments.$inferInsert) =>
            db.insert(comments).values(value).returning({ id: comments.id }).get(),
        remove: (id: number) => db.delete(comments).where(eq(comments.id, id)).run(),
    };
}
