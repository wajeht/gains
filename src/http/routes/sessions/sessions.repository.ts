import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { CheckInValues } from '../../../contracts/training.ts';
import type { Database } from '../../db/index.ts';
import { checkIns, comments, logs, sessions, sets, tags, videos } from '../../db/schema.ts';
import { publicColumns } from '../users/users.repository.ts';

export type Session = typeof sessions.$inferSelect;

/** A session with everything in it. Other people don't get to see private logs. */
const details = (seesPrivate: boolean) =>
    ({
        columns: { createdAt: false, updatedAt: false, blockId: false, userId: false },
        with: {
            user: { columns: publicColumns },
            block: { columns: { id: true, name: true } },
            logs: {
                columns: { id: true, notes: true, private: true },
                where: seesPrivate ? undefined : eq(logs.private, false),
                orderBy: asc(logs.id),
                with: {
                    exercise: { columns: { id: true, name: true } },
                    sets: {
                        columns: { id: true, reps: true, weight: true, rpe: true, notes: true },
                        orderBy: asc(sets.id),
                    },
                    tags: { columns: { id: true, name: true }, orderBy: asc(tags.id) },
                    videos: { columns: { id: true, youtubeId: true }, orderBy: asc(videos.id) },
                },
            },
        },
        extras: {
            comments:
                sql<number>`(select count(*) from ${comments} where comments.session_id = ${sessions.id})`.as(
                    'comment_count',
                ),
        },
    }) as const;

export function createSessionsRepository(db: Database) {
    const own = (userId: number, id: number) =>
        and(eq(sessions.id, id), eq(sessions.userId, userId));

    function saveCheckIn(tx: Pick<Database, 'insert'>, session: Session, value: CheckInValues) {
        const row = { ...value, recordedAt: session.startedAt };
        tx.insert(checkIns)
            .values({ ...row, userId: session.userId, sessionId: session.id })
            .onConflictDoUpdate({ target: checkIns.sessionId, set: row })
            .run();
    }

    return {
        list(userId: number, page: number) {
            const rows = db.query.sessions
                .findMany({
                    columns: { id: true, name: true, startedAt: true, endedAt: true, rpe: true },
                    where: eq(sessions.userId, userId),
                    orderBy: [desc(sessions.startedAt), desc(sessions.id)],
                    limit: pageSize,
                    offset: pageOffset(page),
                    with: {
                        block: { columns: { id: true, name: true } },
                        logs: {
                            columns: { id: true },
                            orderBy: asc(logs.id),
                            with: { exercise: { columns: { name: true } } },
                        },
                    },
                })
                .sync();
            const total = db
                .select({ total: count() })
                .from(sessions)
                .where(eq(sessions.userId, userId))
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        get: (id: number) => db.select().from(sessions).where(eq(sessions.id, id)).get(),
        details: (id: number, seesPrivate: boolean) =>
            db.query.sessions
                .findFirst({ ...details(seesPrivate), where: eq(sessions.id, id) })
                .sync(),
        checkIn: (sessionId: number) =>
            db
                .select({
                    bodyWeight: checkIns.bodyWeight,
                    sleepHours: checkIns.sleepHours,
                    stress: checkIns.stress,
                    caffeine: checkIns.caffeine,
                    calories: checkIns.calories,
                    preWorkoutCalories: checkIns.preWorkoutCalories,
                })
                .from(checkIns)
                .where(eq(checkIns.sessionId, sessionId))
                .get(),
        create: (value: typeof sessions.$inferInsert, checkIn: CheckInValues) =>
            db.transaction((tx) => {
                const session = tx.insert(sessions).values(value).returning().get();
                saveCheckIn(tx, session, checkIn);
                return session;
            }),
        update: (session: Session, checkIn: CheckInValues = {}) =>
            db.transaction((tx) => {
                const { id, createdAt: _, updatedAt: __, ...value } = session;
                tx.update(sessions).set(value).where(eq(sessions.id, id)).run();
                saveCheckIn(tx, session, checkIn);
            }),
        remove: (userId: number, id: number) =>
            db.delete(sessions).where(own(userId, id)).returning({ id: sessions.id }).get(),
    };
}

export type SessionsRepository = ReturnType<typeof createSessionsRepository>;
