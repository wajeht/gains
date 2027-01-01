import type { NewSession, SessionChange } from '../../../contracts/training.ts';
import { rejectInvalid, rejectMissing } from '../../errors.ts';
import type { BlocksRepository } from '../blocks/blocks.repository.ts';
import type { SessionsRepository } from './sessions.repository.ts';

export function createSessionsService({
    repository,
    blocks,
}: {
    repository: SessionsRepository;
    blocks: BlocksRepository;
}) {
    function checkBlock(userId: number, blockId: number | null | undefined) {
        if (blockId && !blocks.get(userId, blockId)) rejectMissing('block');
    }
    function getOwn(userId: number, id: number) {
        const session = repository.get(id);
        return session?.userId === userId ? session : rejectMissing('session');
    }
    return {
        list: repository.list,
        feed: (viewerId: number, people: 'everyone' | 'following', page: number) =>
            repository.feed(people === 'following' ? { followerId: viewerId } : {}, page),
        /** Other people only see what the user shares, and never the check-in. */
        get(viewerId: number, id: number) {
            const isOwner = repository.get(id)?.userId === viewerId;
            if (!isOwner && !repository.isShared(id)) rejectMissing('session');
            const details = repository.details(id, isOwner) ?? rejectMissing('session');
            return {
                ...details,
                isOwner,
                checkIn: isOwner ? (repository.checkIn(id) ?? null) : null,
            };
        },
        create(userId: number, { checkIn, ...value }: NewSession) {
            checkBlock(userId, value.blockId);
            const { id } = repository.create({ ...value, userId }, checkIn);
            return { id };
        },
        update(userId: number, id: number, { checkIn, ...change }: SessionChange) {
            const session = { ...getOwn(userId, id), ...change };
            checkBlock(userId, change.blockId);
            if (session.endedAt && session.endedAt < session.startedAt) {
                rejectInvalid('A session can’t end before it starts.');
            }
            repository.update(session, checkIn);
            return { id };
        },
        remove(userId: number, id: number) {
            return repository.remove(userId, id) ?? rejectMissing('session');
        },
    };
}
