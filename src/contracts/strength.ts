interface Lift {
    readonly reps: number;
    readonly weight: number;
    readonly rpe: number | null;
}

/** Each rep, done or left in reserve, is worth 3% of the max. */
function factor(reps: number, rpe: number | null) {
    return 1 + 0.03 * (reps - 1 + 10 - (rpe ?? 10));
}

/** The estimated one-rep max, rounded up. Without an RPE the set counts as all out. */
export function oneRepMax({ reps, weight, rpe }: Lift) {
    // Rounding first keeps 102.00000000000001 from becoming 103.
    return Math.ceil(Number((weight * factor(reps, rpe)).toFixed(6)));
}

/** The weight for a number of reps at an RPE. */
export function workingWeight(max: number, reps: number, rpe: number | null) {
    return max / factor(reps, rpe);
}

export function roundToStep(weight: number, step: number) {
    return Math.round(weight / step) * step;
}

/** The plates for one side of the bar, heaviest first, and the weight that can't be loaded. */
export function plates(weight: number, bar: number, available: readonly number[]) {
    let left = (weight - bar) / 2;
    const side: number[] = [];
    for (const plate of available.toSorted((a, b) => b - a)) {
        while (left >= plate) {
            side.push(plate);
            left -= plate;
        }
    }
    return { side, remaining: left * 2 };
}

/** Opener, second and third attempt for the lift someone wants to finish with. */
export function attempts(goal: number, step: number) {
    return [0.91, 0.96, 1].map((share) => roundToStep(goal * share, step));
}

interface NamedSet extends Lift {
    readonly exerciseId: number;
    readonly name: string;
}

export interface LiftTotals {
    exerciseId: number;
    name: string;
    sets: number;
    reps: number;
    volume: number;
    max: number;
}

/** Totals per exercise, the one with the most volume first. */
export function liftTotals(sets: readonly NamedSet[]) {
    const lifts = new Map<number, LiftTotals>();
    for (const set of sets) {
        const { exerciseId, name, reps, weight } = set;
        const total = lifts.get(exerciseId) ?? {
            exerciseId,
            name,
            sets: 0,
            reps: 0,
            volume: 0,
            max: 0,
        };
        total.sets += 1;
        total.reps += reps;
        total.volume += reps * weight;
        total.max = Math.max(total.max, oneRepMax(set));
        lifts.set(exerciseId, total);
    }
    return Array.from(lifts.values()).sort((a, b) => b.volume - a.volume);
}

interface SessionSet extends Lift {
    readonly sessionId: number;
    readonly startedAt: number;
}

export interface SessionTotals {
    sessionId: number;
    startedAt: number;
    max: number;
    volume: number;
}

/** The best set and the volume of each session, in the order of the sets. */
export function sessionTotals(sets: readonly SessionSet[]) {
    const totals = new Map<number, SessionTotals>();
    for (const set of sets) {
        const { sessionId, startedAt, reps, weight } = set;
        const total = totals.get(sessionId) ?? { sessionId, startedAt, max: 0, volume: 0 };
        total.max = Math.max(total.max, oneRepMax(set));
        total.volume += reps * weight;
        totals.set(sessionId, total);
    }
    return Array.from(totals.values());
}
