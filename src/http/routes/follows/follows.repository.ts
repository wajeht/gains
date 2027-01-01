import { and, asc, count, eq } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { follows, users } from '../../db/schema.ts';
import { publicUser } from '../users/users.repository.ts';

export function createFollowsRepository(db: Database) {
    const pair = (followerId: number, followingId: number) =>
        and(eq(follows.followerId, followerId), eq(follows.followingId, followingId));
    const size = (column: typeof follows.followerId | typeof follows.followingId, id: number) =>
        db.select({ size: count() }).from(follows).where(eq(column, id)).get()?.size ?? 0;
    return {
        has: (followerId: number, followingId: number) =>
            !!db
                .select({ id: follows.followerId })
                .from(follows)
                .where(pair(followerId, followingId))
                .get(),
        counts: (userId: number) => ({
            followers: size(follows.followingId, userId),
            following: size(follows.followerId, userId),
        }),
        followers: (userId: number) =>
            db
                .select(publicUser)
                .from(follows)
                .innerJoin(users, eq(users.id, follows.followerId))
                .where(eq(follows.followingId, userId))
                .orderBy(asc(users.username))
                .all(),
        following: (userId: number) =>
            db
                .select(publicUser)
                .from(follows)
                .innerJoin(users, eq(users.id, follows.followingId))
                .where(eq(follows.followerId, userId))
                .orderBy(asc(users.username))
                .all(),
        create: (followerId: number, followingId: number) =>
            db.insert(follows).values({ followerId, followingId }).onConflictDoNothing().run(),
        remove: (followerId: number, followingId: number) =>
            db.delete(follows).where(pair(followerId, followingId)).run(),
    };
}

export type FollowsRepository = ReturnType<typeof createFollowsRepository>;
