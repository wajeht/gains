import { and, count, desc, eq, isNotNull } from 'drizzle-orm';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { Database } from '../../db/index.ts';
import { exercises, logs, sessions, videos } from '../../db/schema.ts';

export function createVideosRepository(db: Database) {
    return {
        /** Other people only see videos of public logs in finished sessions. */
        list(userId: number, seesPrivate: boolean, page: number) {
            const visible = and(
                eq(sessions.userId, userId),
                seesPrivate ? undefined : eq(logs.private, false),
                seesPrivate ? undefined : isNotNull(sessions.endedAt),
            );
            const rows = db
                .select({
                    id: videos.id,
                    youtubeId: videos.youtubeId,
                    exercise: exercises.name,
                    sessionId: sessions.id,
                    startedAt: sessions.startedAt,
                })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(visible)
                .orderBy(desc(sessions.startedAt), desc(videos.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db
                .select({ total: count() })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(visible)
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        isOwn: (userId: number, id: number) =>
            !!db
                .select({ id: videos.id })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(and(eq(videos.id, id), eq(sessions.userId, userId)))
                .get(),
        create: (logId: number, youtubeId: string) =>
            db
                .insert(videos)
                .values({ logId, youtubeId })
                .returning({ id: videos.id, youtubeId: videos.youtubeId })
                .get(),
        remove: (id: number) => db.delete(videos).where(eq(videos.id, id)).run(),
    };
}
