import { and, asc, count, desc, eq, max } from 'drizzle-orm';
import type { Exercise } from '../../../contracts/library.ts';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { Database } from '../../db/index.ts';
import { categories, exercises, logs, sessions, sets } from '../../db/schema.ts';

export function createExercisesRepository(db: Database) {
    const own = (userId: number, id: number) =>
        and(eq(exercises.id, id), eq(exercises.userId, userId));
    return {
        list: (userId: number) =>
            db
                .select({
                    id: exercises.id,
                    name: exercises.name,
                    categoryId: categories.id,
                    category: categories.name,
                    lastUsedAt: max(sessions.startedAt),
                })
                .from(exercises)
                .innerJoin(categories, eq(categories.id, exercises.categoryId))
                .leftJoin(logs, eq(logs.exerciseId, exercises.id))
                .leftJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(eq(exercises.userId, userId))
                .groupBy(exercises.id)
                .orderBy(asc(categories.name), asc(exercises.name))
                .all(),
        get: (userId: number, id: number) =>
            db
                .select({
                    id: exercises.id,
                    name: exercises.name,
                    categoryId: categories.id,
                    category: categories.name,
                })
                .from(exercises)
                .innerJoin(categories, eq(categories.id, exercises.categoryId))
                .where(own(userId, id))
                .get(),
        /** Every set of an exercise in the order it was done. */
        sets: (id: number) =>
            db
                .select({
                    sessionId: sessions.id,
                    startedAt: sessions.startedAt,
                    reps: sets.reps,
                    weight: sets.weight,
                    rpe: sets.rpe,
                })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(eq(logs.exerciseId, id))
                .orderBy(asc(sessions.startedAt), asc(sessions.id))
                .all(),
        /** A page of the sets, the newest first. */
        history(exerciseId: number, page: number) {
            const rows = db
                .select({
                    id: sets.id,
                    sessionId: sessions.id,
                    session: sessions.name,
                    startedAt: sessions.startedAt,
                    reps: sets.reps,
                    weight: sets.weight,
                    rpe: sets.rpe,
                    notes: sets.notes,
                })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(eq(logs.exerciseId, exerciseId))
                .orderBy(desc(sessions.startedAt), desc(sets.id))
                .limit(pageSize)
                .offset(pageOffset(page))
                .all();
            const total = db
                .select({ total: count() })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .where(eq(logs.exerciseId, exerciseId))
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        find: (categoryId: number, name: string) =>
            db
                .select({ id: exercises.id })
                .from(exercises)
                .where(and(eq(exercises.categoryId, categoryId), eq(exercises.name, name)))
                .get(),
        create: (userId: number, value: Exercise) =>
            db
                .insert(exercises)
                .values({ ...value, userId })
                .returning()
                .get(),
        update: (userId: number, id: number, value: Exercise) =>
            db.update(exercises).set(value).where(own(userId, id)).returning().get(),
        remove: (userId: number, id: number) =>
            db.delete(exercises).where(own(userId, id)).returning({ id: exercises.id }).get(),
        isUsed: (id: number) =>
            !!db.select({ id: logs.id }).from(logs).where(eq(logs.exerciseId, id)).get(),
    };
}

export type ExercisesRepository = ReturnType<typeof createExercisesRepository>;
