import { rejectMissing } from '../../errors.ts';
import { randomBytes } from 'crypto';
import { tokenHash } from '../auth/auth.service.ts';
import type { createApiKeysRepository } from './api-keys.repository.ts';

export function createApiKeysService({
    repository,
}: {
    repository: ReturnType<typeof createApiKeysRepository>;
}) {
    return {
        list: repository.list,
        /** The key itself is only ever shown here. */
        create(userId: number, name: string) {
            const key = 'gains_' + randomBytes(24).toString('base64url');
            const row = repository.create({
                userId,
                name,
                keyHash: tokenHash(key),
                ending: key.slice(-4),
            });
            return { ...row, key };
        },
        remove(userId: number, id: number) {
            return repository.remove(userId, id) ?? rejectMissing('key');
        },
    };
}
