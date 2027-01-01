import { rejectMissing } from '../../errors.ts';
import type { createAccessCodesRepository } from './access-codes.repository.ts';

export function createAccessCodesService({
    repository,
}: {
    repository: ReturnType<typeof createAccessCodesRepository>;
}) {
    return {
        list: repository.list,
        create: repository.create,
        remove(userId: number, id: number) {
            return repository.remove(userId, id) ?? rejectMissing('code');
        },
    };
}
