import type { LogChange } from '../../../contracts/training.ts';
import { rejectMissing } from '../../errors.ts';
import type { SessionsRepository } from '../sessions/sessions.repository.ts';
import type { LogsRepository } from './logs.repository.ts';

export function createLogsService({
    repository,
    sessions,
}: {
    repository: LogsRepository;
    sessions: SessionsRepository;
}) {
    function checkOwner(userId: number, id: number) {
        if (!repository.find(userId, id)) rejectMissing('exercise');
    }
    return {
        create(userId: number, sessionId: number, exerciseIds: readonly number[]) {
            if (sessions.get(sessionId)?.userId !== userId) rejectMissing('session');
            const ids = Array.from(new Set(exerciseIds));
            if (!repository.ownsExercises(userId, ids)) rejectMissing('exercise');
            return repository.create(sessionId, ids);
        },
        update(userId: number, id: number, value: LogChange) {
            checkOwner(userId, id);
            repository.update(id, value);
            return { id };
        },
        remove(userId: number, id: number) {
            checkOwner(userId, id);
            repository.remove(id);
            return { id };
        },
    };
}
