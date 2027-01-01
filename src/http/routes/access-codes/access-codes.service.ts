import type { createAccessCodesRepository } from './access-codes.repository.ts';

export function createAccessCodesService({
    repository,
}: {
    repository: ReturnType<typeof createAccessCodesRepository>;
}) {
    return { list: repository.list, create: repository.create, remove: repository.remove };
}
