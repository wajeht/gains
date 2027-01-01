import type { WorkoutSet } from '../../../contracts/training.ts';
import { rejectMissing } from '../../errors.ts';
import type { LogsRepository } from '../logs/logs.repository.ts';
import type { createSetsRepository } from './sets.repository.ts';

export function createSetsService({
    repository,
    logs,
}: {
    repository: ReturnType<typeof createSetsRepository>;
    logs: LogsRepository;
}) {
    return {
        create(userId: number, logId: number, value: WorkoutSet) {
            if (!logs.find(userId, logId)) rejectMissing('exercise');
            return repository.create(logId, value);
        },
        update(userId: number, id: number, value: WorkoutSet) {
            if (!repository.isOwn(userId, id)) rejectMissing('set');
            repository.update(id, value);
            return { id };
        },
        remove(userId: number, id: number) {
            if (!repository.isOwn(userId, id)) rejectMissing('set');
            repository.remove(id);
            return { id };
        },
    };
}
