import { and, count, desc, eq, isNull, max, or, sql } from 'drizzle-orm';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { Database } from '../../db/index.ts';
import { messages, users } from '../../db/schema.ts';
import { publicUser } from '../users/users.repository.ts';

export function createMessagesRepository(db: Database) {
    const between = (userId: number, otherId: number) =>
        or(
            and(eq(messages.senderId, userId), eq(messages.recipientId, otherId)),
            and(eq(messages.senderId, otherId), eq(messages.recipientId, userId)),
        );
    return {
        /** The latest message with each person, the newest first. */
        conversations(userId: number) {
            const other = sql<number>`case when ${messages.senderId} = ${userId} then ${messages.recipientId} else ${messages.senderId} end`;
            const latest = db
                .select({
                    otherId: other.as('other_id'),
                    lastId: max(messages.id).as('last_id'),
                    unread: sql<number>`sum(${messages.recipientId} = ${userId} and ${messages.readAt} is null)`.as(
                        'unread',
                    ),
                })
                .from(messages)
                .where(or(eq(messages.senderId, userId), eq(messages.recipientId, userId)))
                .groupBy(other)
                .as('latest');
            return db
                .select({
                    user: publicUser,
                    unread: latest.unread,
                    body: messages.body,
                    senderId: messages.senderId,
                    createdAt: messages.createdAt,
                })
                .from(latest)
                .innerJoin(messages, eq(messages.id, latest.lastId))
                .innerJoin(users, eq(users.id, latest.otherId))
                .orderBy(desc(messages.id))
                .all();
        },
        list(userId: number, otherId: number, page: number) {
            const rows = db
                .select({
                    id: messages.id,
                    senderId: messages.senderId,
                    body: messages.body,
                    readAt: messages.readAt,
                    createdAt: messages.createdAt,
                })
                .from(messages)
                .where(between(userId, otherId))
                .orderBy(desc(messages.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db
                .select({ total: count() })
                .from(messages)
                .where(between(userId, otherId))
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        countUnread: (userId: number) =>
            db
                .select({ unread: count() })
                .from(messages)
                .where(and(eq(messages.recipientId, userId), isNull(messages.readAt)))
                .get()?.unread ?? 0,
        create: (value: typeof messages.$inferInsert) =>
            db.insert(messages).values(value).returning({ id: messages.id }).get(),
        markRead: (userId: number, senderId: number) =>
            db
                .update(messages)
                .set({ readAt: Date.now() })
                .where(
                    and(
                        eq(messages.recipientId, userId),
                        eq(messages.senderId, senderId),
                        isNull(messages.readAt),
                    ),
                )
                .run(),
    };
}
