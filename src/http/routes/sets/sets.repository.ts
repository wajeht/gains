import { and, eq } from 'drizzle-orm';
import type { WorkoutSet } from '../../../contracts/training.ts';
import type { Database } from '../../db/index.ts';
import { logs, sessions, sets } from '../../db/schema.ts';

export function createSetsRepository(db: Database) {
    return {
        isOwn: (userId: number, id: number) =>
            !!db
                .select({ id: sets.id })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(and(eq(sets.id, id), eq(sessions.userId, userId)))
                .get(),
        create: (logId: number, value: WorkoutSet) =>
            db
                .insert(sets)
                .values({ ...value, logId })
                .returning({ id: sets.id })
                .get(),
        update: (id: number, value: WorkoutSet) =>
            db.update(sets).set(value).where(eq(sets.id, id)).run(),
        remove: (id: number) => db.delete(sets).where(eq(sets.id, id)).run(),
    };
}
