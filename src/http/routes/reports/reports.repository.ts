import { and, asc, desc, eq, gt, isNotNull } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { checkIns, exercises, logs, sessions, sets } from '../../db/schema.ts';

export function createReportsRepository(db: Database) {
    return {
        /** Every weighted set the user ever did, the oldest first. */
        sets: (userId: number) =>
            db
                .select({
                    id: sets.id,
                    sessionId: sessions.id,
                    startedAt: sessions.startedAt,
                    exerciseId: exercises.id,
                    name: exercises.name,
                    reps: sets.reps,
                    weight: sets.weight,
                    rpe: sets.rpe,
                })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(and(eq(sessions.userId, userId), gt(sets.weight, 0)))
                .orderBy(asc(sessions.startedAt), asc(sets.id))
                .all(),
        weighIns: (userId: number, limit: number) =>
            db
                .select({
                    id: checkIns.id,
                    recordedAt: checkIns.recordedAt,
                    bodyWeight: checkIns.bodyWeight,
                })
                .from(checkIns)
                .where(and(eq(checkIns.userId, userId), isNotNull(checkIns.bodyWeight)))
                .orderBy(desc(checkIns.recordedAt), desc(checkIns.id))
                .limit(limit)
                .all(),
    };
}
