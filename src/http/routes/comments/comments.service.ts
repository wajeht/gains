import { rejectMissing } from '../../errors.ts';
import type { SessionsRepository } from '../sessions/sessions.repository.ts';
import type { createCommentsRepository } from './comments.repository.ts';

export function createCommentsService({
    repository,
    sessions,
}: {
    repository: ReturnType<typeof createCommentsRepository>;
    sessions: SessionsRepository;
}) {
    function checkVisible(viewerId: number, sessionId: number) {
        const isOwner = sessions.get(sessionId)?.userId === viewerId;
        if (!isOwner && !sessions.isShared(sessionId)) rejectMissing('session');
    }
    return {
        list(viewerId: number, sessionId: number) {
            checkVisible(viewerId, sessionId);
            return repository.list(sessionId);
        },
        create(userId: number, sessionId: number, body: string) {
            checkVisible(userId, sessionId);
            return repository.create({ userId, sessionId, body });
        },
        remove(userId: number, id: number) {
            const owners = repository.owners(id);
            if (owners?.authorId !== userId && owners?.sessionUserId !== userId) {
                rejectMissing('comment');
            }
            repository.remove(id);
            return { id };
        },
    };
}
