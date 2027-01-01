import { liftTotals, oneRepMax } from '../../../contracts/strength.ts';
import type { createReportsRepository } from './reports.repository.ts';

const recentDays = 30;
const shown = 8;

export function createReportsService({
    repository,
}: {
    repository: ReturnType<typeof createReportsRepository>;
}) {
    function splitSets(userId: number) {
        const since = Date.now() - recentDays * 86_400_000;
        const { recent = [], earlier = [] } = Object.groupBy(repository.sets(userId), (set) =>
            set.startedAt >= since ? 'recent' : 'earlier',
        );
        return { recent, earlier };
    }
    return {
        /** The average weight of a lift as a share of its best estimated max. */
        intensity: (userId: number) =>
            liftTotals(splitSets(userId).recent).map(({ exerciseId, name, sets, ...lift }) => {
                const average = lift.volume / lift.reps;
                return {
                    exerciseId,
                    name,
                    sets,
                    max: lift.max,
                    averageWeight: Math.round(average),
                    intensity: Math.round((average / lift.max) * 100),
                };
            }),
        /** Lifts whose estimated max went up compared with everything before. */
        progress(userId: number) {
            const { recent, earlier } = splitSets(userId);
            const before = new Map(
                liftTotals(earlier).map(({ exerciseId, max }) => [exerciseId, max]),
            );
            return liftTotals(recent)
                .flatMap(({ exerciseId, name, max }) => {
                    const previous = before.get(exerciseId);
                    if (!previous || previous >= max) return [];
                    return { exerciseId, name, previous, max, gain: max - previous };
                })
                .sort((a, b) => b.gain - a.gain);
        },
        hardSets: (userId: number) =>
            splitSets(userId)
                .recent.filter(({ rpe }) => rpe !== null && rpe >= 8)
                .map((set) => ({ ...set, max: oneRepMax(set) }))
                .reverse(),
        /** The set behind the best estimated max of each lift, the newest first. */
        records(userId: number) {
            type Best = ReturnType<typeof repository.sets>[number] & { max: number };
            const best = new Map<number, Best>();
            for (const set of repository.sets(userId)) {
                const max = oneRepMax(set);
                if (max > (best.get(set.exerciseId)?.max ?? 0)) {
                    best.set(set.exerciseId, { ...set, max });
                }
            }
            return Array.from(best.values())
                .sort((a, b) => b.startedAt - a.startedAt || b.id - a.id)
                .slice(0, shown);
        },
        /** The latest weigh-ins with the change since the one before. */
        weighIns(userId: number) {
            const rows = repository.weighIns(userId, shown + 1);
            return rows.slice(0, shown).map(({ id, recordedAt, bodyWeight }, i) => {
                const weight = bodyWeight ?? 0;
                const change = weight - (rows[i + 1]?.bodyWeight ?? weight);
                return { id, recordedAt, weight, change: Number(change.toFixed(1)) };
            });
        },
    };
}
