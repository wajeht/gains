import type { TestClient } from './app.ts';

type Requests = Pick<TestClient, 'get' | 'post' | 'patch'>;

interface Options {
    readonly name?: string;
    readonly startedAt?: number;
    readonly finished?: boolean;
    readonly shared?: boolean;
    readonly exercise?: string;
    readonly blockId?: number | null;
    /** Reps, weight and RPE. */
    readonly sets?: readonly (readonly [number, number, number | null])[];
}

export const hour = 3_600_000;
export const day = 24 * hour;

/** Logs a session with one exercise, the way the app does. */
export async function logSession(
    client: Requests,
    {
        name = 'Bench day',
        startedAt = Date.now() - hour,
        finished = true,
        shared = true,
        exercise = 'Medium grip bench press',
        blockId = null,
        sets = [[5, 225, 8]],
    }: Options = {},
) {
    const exercises: { id: number; name: string }[] = await client.get('exercises');
    const exerciseId = exercises.find((row) => row.name === exercise)?.id;
    const session = { name, blockId, startedAt, checkIn: { bodyWeight: 180 } };
    const { id } = await client.post('sessions', session);
    const [log] = await client.post(`sessions/${id}/logs`, { exerciseIds: [exerciseId] });
    const setIds: number[] = [];
    for (const [reps, weight, rpe] of sets) {
        const value = { reps, weight, rpe, notes: '' };
        setIds.push((await client.post(`logs/${log.id}/sets`, value)).id);
    }
    if (shared) await client.patch('logs/' + log.id, { private: false });
    if (finished) await client.patch('sessions/' + id, { endedAt: startedAt + hour, rpe: 8 });
    return { id: id as number, logId: log.id as number, setIds, exerciseId };
}
