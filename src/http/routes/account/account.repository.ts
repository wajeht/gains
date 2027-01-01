import { asc, eq } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import {
    accessCodes,
    blocks,
    categories,
    checkIns,
    comments,
    exercises,
    logs,
    sessions,
    sets,
    videos,
} from '../../db/schema.ts';

export function createAccountRepository(db: Database) {
    return {
        /** Everything but the account, its exercises and its people. */
        removeData: (userId: number) =>
            db.transaction((tx) => {
                for (const table of [sessions, blocks, checkIns, comments, accessCodes]) {
                    tx.delete(table).where(eq(table.userId, userId)).run();
                }
            }),
        sessions: (userId: number) =>
            db
                .select({
                    id: sessions.id,
                    name: sessions.name,
                    block: blocks.name,
                    startedAt: sessions.startedAt,
                    endedAt: sessions.endedAt,
                    rpe: sessions.rpe,
                    notes: sessions.notes,
                })
                .from(sessions)
                .leftJoin(blocks, eq(blocks.id, sessions.blockId))
                .where(eq(sessions.userId, userId))
                .orderBy(asc(sessions.startedAt))
                .all(),
        logs: (userId: number) =>
            db
                .select({
                    id: logs.id,
                    sessionId: logs.sessionId,
                    exercise: exercises.name,
                    private: logs.private,
                    notes: logs.notes,
                })
                .from(logs)
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .where(eq(sessions.userId, userId))
                .orderBy(asc(logs.id))
                .all(),
        sets: (userId: number) =>
            db
                .select({
                    id: sets.id,
                    logId: sets.logId,
                    exercise: exercises.name,
                    startedAt: sessions.startedAt,
                    reps: sets.reps,
                    weight: sets.weight,
                    rpe: sets.rpe,
                    notes: sets.notes,
                })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .where(eq(sessions.userId, userId))
                .orderBy(asc(sets.id))
                .all(),
        videos: (userId: number) =>
            db
                .select({ id: videos.id, logId: videos.logId, youtubeId: videos.youtubeId })
                .from(videos)
                .innerJoin(logs, eq(logs.id, videos.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .where(eq(sessions.userId, userId))
                .all(),
        exercises: (userId: number) =>
            db
                .select({ id: exercises.id, name: exercises.name, category: categories.name })
                .from(exercises)
                .innerJoin(categories, eq(categories.id, exercises.categoryId))
                .where(eq(exercises.userId, userId))
                .all(),
        blocks: (userId: number) =>
            db
                .select({
                    id: blocks.id,
                    name: blocks.name,
                    description: blocks.description,
                    startsOn: blocks.startsOn,
                    endsOn: blocks.endsOn,
                })
                .from(blocks)
                .where(eq(blocks.userId, userId))
                .all(),
        checkIns: (userId: number) =>
            db
                .select({
                    recordedAt: checkIns.recordedAt,
                    sessionId: checkIns.sessionId,
                    bodyWeight: checkIns.bodyWeight,
                    sleepHours: checkIns.sleepHours,
                    stress: checkIns.stress,
                    caffeine: checkIns.caffeine,
                    calories: checkIns.calories,
                    preWorkoutCalories: checkIns.preWorkoutCalories,
                })
                .from(checkIns)
                .where(eq(checkIns.userId, userId))
                .orderBy(asc(checkIns.recordedAt))
                .all(),
        comments: (userId: number) =>
            db
                .select({
                    sessionId: comments.sessionId,
                    createdAt: comments.createdAt,
                    body: comments.body,
                })
                .from(comments)
                .where(eq(comments.userId, userId))
                .all(),
        accessCodes: (userId: number) =>
            db
                .select({ name: accessCodes.name, code: accessCodes.code })
                .from(accessCodes)
                .where(eq(accessCodes.userId, userId))
                .all(),
    };
}
