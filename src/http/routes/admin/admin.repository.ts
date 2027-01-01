import { count, desc, eq, or, sql } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { Database } from '../../db/index.ts';
import { contains } from '../../db/like.ts';
import { exercises, logs, sessions, sets, users, videos } from '../../db/schema.ts';

export function createAdminRepository(db: Database) {
    const size = (table: SQLiteTable) => db.select({ size: count() }).from(table).get()?.size ?? 0;
    return {
        stats: () => ({
            users: size(users),
            sessions: size(sessions),
            sets: size(sets),
            videos: size(videos),
        }),
        users(text: string, page: number) {
            const matching = or(
                contains(users.email, text),
                contains(users.username, text),
                contains(users.firstName, text),
                contains(users.lastName, text),
            );
            const rows = db
                .select({
                    id: users.id,
                    email: users.email,
                    username: users.username,
                    firstName: users.firstName,
                    lastName: users.lastName,
                    pictureUrl: users.pictureUrl,
                    role: users.role,
                    createdAt: users.createdAt,
                    sessions: count(sessions.id),
                })
                .from(users)
                .leftJoin(sessions, eq(sessions.userId, users.id))
                .where(matching)
                .groupBy(users.id)
                .orderBy(desc(users.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db.select({ total: count() }).from(users).where(matching).get();
            return createPage(rows, total?.total ?? 0);
        },
        sessions(text: string, page: number) {
            const matching = or(contains(sessions.name, text), contains(users.username, text));
            const rows = db
                .select({
                    id: sessions.id,
                    name: sessions.name,
                    username: users.username,
                    startedAt: sessions.startedAt,
                    endedAt: sessions.endedAt,
                    logs: sql<number>`count(distinct ${logs.id})`,
                    videos: count(videos.id),
                })
                .from(sessions)
                .innerJoin(users, eq(users.id, sessions.userId))
                .leftJoin(logs, eq(logs.sessionId, sessions.id))
                .leftJoin(videos, eq(videos.logId, logs.id))
                .where(matching)
                .groupBy(sessions.id)
                .orderBy(desc(sessions.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db
                .select({ total: count() })
                .from(sessions)
                .innerJoin(users, eq(users.id, sessions.userId))
                .where(matching)
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        videos(text: string, page: number) {
            const matching = or(contains(exercises.name, text), contains(users.username, text));
            const rows = db
                .select({
                    id: videos.id,
                    youtubeId: videos.youtubeId,
                    exercise: exercises.name,
                    private: logs.private,
                    sessionId: sessions.id,
                    username: users.username,
                    createdAt: videos.createdAt,
                })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(users, eq(users.id, sessions.userId))
                .where(matching)
                .orderBy(desc(videos.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db
                .select({ total: count() })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(users, eq(users.id, sessions.userId))
                .where(matching)
                .get();
            return createPage(rows, total?.total ?? 0);
        },
    };
}
