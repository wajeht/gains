import type { Block } from '../../../contracts/library.ts';
import { liftTotals } from '../../../contracts/strength.ts';
import { rejectMissing } from '../../errors.ts';
import type { BlocksRepository } from './blocks.repository.ts';

export function createBlocksService({ repository }: { repository: BlocksRepository }) {
    return {
        list: repository.list,
        get(userId: number, id: number) {
            const block = repository.get(userId, id) ?? rejectMissing('block');
            return {
                ...block,
                sessions: repository.sessions(id),
                lifts: liftTotals(repository.sets(id)),
            };
        },
        create: repository.create,
        update(userId: number, id: number, value: Block) {
            return repository.update(userId, id, value) ?? rejectMissing('block');
        },
        /** The sessions of a deleted block stay. */
        remove(userId: number, id: number) {
            return repository.remove(userId, id) ?? rejectMissing('block');
        },
    };
}
