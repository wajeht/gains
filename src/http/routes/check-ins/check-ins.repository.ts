import { and, count, desc, eq, isNotNull, or } from 'drizzle-orm';
import type { CheckIn, CheckInKind } from '../../../contracts/check-ins.ts';
import { createPage, pageOffset, pageSize } from '../../../contracts/page.ts';
import type { Database } from '../../db/index.ts';
import { checkIns, sessions } from '../../db/schema.ts';

const filled = {
    weight: isNotNull(checkIns.bodyWeight),
    calories: or(isNotNull(checkIns.calories), isNotNull(checkIns.preWorkoutCalories)),
    recovery: or(isNotNull(checkIns.sleepHours), isNotNull(checkIns.stress)),
} satisfies Record<CheckInKind, unknown>;

export function createCheckInsRepository(db: Database) {
    const matching = (userId: number, kind: CheckInKind) =>
        and(eq(checkIns.userId, userId), filled[kind]);
    const select = (userId: number, kind: CheckInKind) =>
        db
            .select({
                id: checkIns.id,
                sessionId: checkIns.sessionId,
                recordedAt: checkIns.recordedAt,
                bodyWeight: checkIns.bodyWeight,
                sleepHours: checkIns.sleepHours,
                stress: checkIns.stress,
                caffeine: checkIns.caffeine,
                calories: checkIns.calories,
                preWorkoutCalories: checkIns.preWorkoutCalories,
                sessionRpe: sessions.rpe,
            })
            .from(checkIns)
            .leftJoin(sessions, eq(sessions.id, checkIns.sessionId))
            .where(matching(userId, kind))
            .orderBy(desc(checkIns.recordedAt), desc(checkIns.id));
    return {
        list(userId: number, kind: CheckInKind, page: number) {
            const rows = select(userId, kind).limit(pageSize).offset(pageOffset(page)).all();
            const total = db
                .select({ total: count() })
                .from(checkIns)
                .where(matching(userId, kind))
                .get();
            return createPage(rows, total?.total ?? 0);
        },
        all: (userId: number, kind: CheckInKind) => select(userId, kind).all(),
        create: (userId: number, value: CheckIn) =>
            db
                .insert(checkIns)
                .values({ ...value, userId })
                .returning({ id: checkIns.id })
                .get(),
        remove: (userId: number, id: number) =>
            db
                .delete(checkIns)
                .where(and(eq(checkIns.id, id), eq(checkIns.userId, userId)))
                .returning({ id: checkIns.id })
                .get(),
    };
}

export type CheckInsRepository = ReturnType<typeof createCheckInsRepository>;
