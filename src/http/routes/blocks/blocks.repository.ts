import { and, count, desc, eq } from 'drizzle-orm';
import type { Block } from '../../../contracts/library.ts';
import type { Database } from '../../db/index.ts';
import { blocks, exercises, logs, sessions, sets } from '../../db/schema.ts';

export function createBlocksRepository(db: Database) {
    const own = (userId: number, id: number) => and(eq(blocks.id, id), eq(blocks.userId, userId));
    return {
        list: (userId: number) =>
            db
                .select({
                    id: blocks.id,
                    name: blocks.name,
                    description: blocks.description,
                    startsOn: blocks.startsOn,
                    endsOn: blocks.endsOn,
                    sessions: count(sessions.id),
                })
                .from(blocks)
                .leftJoin(sessions, eq(sessions.blockId, blocks.id))
                .where(eq(blocks.userId, userId))
                .groupBy(blocks.id)
                .orderBy(desc(blocks.startsOn), desc(blocks.id))
                .all(),
        get: (userId: number, id: number) => db.select().from(blocks).where(own(userId, id)).get(),
        sessions: (id: number) =>
            db
                .select({
                    id: sessions.id,
                    name: sessions.name,
                    startedAt: sessions.startedAt,
                    endedAt: sessions.endedAt,
                    rpe: sessions.rpe,
                })
                .from(sessions)
                .where(eq(sessions.blockId, id))
                .orderBy(desc(sessions.startedAt))
                .all(),
        sets: (id: number) =>
            db
                .select({
                    exerciseId: exercises.id,
                    name: exercises.name,
                    reps: sets.reps,
                    weight: sets.weight,
                    rpe: sets.rpe,
                })
                .from(sets)
                .innerJoin(logs, eq(logs.id, sets.logId))
                .innerJoin(sessions, eq(sessions.id, logs.sessionId))
                .innerJoin(exercises, eq(exercises.id, logs.exerciseId))
                .where(eq(sessions.blockId, id))
                .all(),
        create: (userId: number, value: Block) =>
            db
                .insert(blocks)
                .values({ ...value, userId })
                .returning()
                .get(),
        update: (userId: number, id: number, value: Block) =>
            db.update(blocks).set(value).where(own(userId, id)).returning().get(),
        remove: (userId: number, id: number) =>
            db.delete(blocks).where(own(userId, id)).returning({ id: blocks.id }).get(),
    };
}

export type BlocksRepository = ReturnType<typeof createBlocksRepository>;
