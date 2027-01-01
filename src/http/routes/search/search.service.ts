import { blocks, exercises, sessions } from '../../db/schema.ts';
import type { createSearchRepository } from './search.repository.ts';

export function createSearchService({
    repository,
}: {
    repository: ReturnType<typeof createSearchRepository>;
}) {
    return {
        search: (userId: number, text: string) => ({
            sessions: repository.findOwn(sessions, userId, text),
            exercises: repository.findOwn(exercises, userId, text),
            blocks: repository.findOwn(blocks, userId, text),
            users: repository.findUsers(text),
        }),
    };
}
