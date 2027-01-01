import { and, eq, inArray } from 'drizzle-orm';
import type { LogChange } from '../../../contracts/training.ts';
import type { Database } from '../../db/index.ts';
import { exercises, logs, sessions, tags } from '../../db/schema.ts';

export function createLogsRepository(db: Database) {
    return {
        /** A log, as long as the user trained it. */
        find: (userId: number, id: number) =>
            db
                .select({ id: logs.id, sessionId: logs.sessionId, exercise: exercises.name })
                .from(logs)
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .where(and(eq(logs.id, id), eq(sessions.userId, userId)))
                .get(),
        ownsExercises: (userId: number, ids: number[]) =>
            db
                .select({ id: exercises.id })
                .from(exercises)
                .where(and(eq(exercises.userId, userId), inArray(exercises.id, ids)))
                .all().length === ids.length,
        create: (sessionId: number, exerciseIds: readonly number[]) =>
            db
                .insert(logs)
                .values(exerciseIds.map((exerciseId) => ({ sessionId, exerciseId })))
                .returning({ id: logs.id })
                .all(),
        update: (id: number, { tags: names, ...value }: LogChange) =>
            db.transaction((tx) => {
                if (Object.keys(value).length) {
                    tx.update(logs).set(value).where(eq(logs.id, id)).run();
                }
                if (!names) return;
                tx.delete(tags).where(eq(tags.logId, id)).run();
                const rows = Array.from(new Set(names), (name) => ({ logId: id, name }));
                if (rows.length) tx.insert(tags).values(rows).run();
            }),
        remove: (id: number) => db.delete(logs).where(eq(logs.id, id)).run(),
    };
}

export type LogsRepository = ReturnType<typeof createLogsRepository>;
