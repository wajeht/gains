import { rejectConflict, rejectMissing } from '../../errors.ts';
import type { CategoriesRepository } from './categories.repository.ts';

export function createCategoriesService({ repository }: { repository: CategoriesRepository }) {
    function rejectDuplicate(userId: number, name: string, id?: number) {
        const existing = repository.find(userId, name);
        if (existing && existing.id !== id) {
            rejectConflict('You already have a category with this name.');
        }
    }
    return {
        list: repository.list,
        create(userId: number, name: string) {
            rejectDuplicate(userId, name);
            return repository.create(userId, name);
        },
        rename(userId: number, id: number, name: string) {
            rejectDuplicate(userId, name, id);
            return repository.update(userId, id, name) ?? rejectMissing('category');
        },
        remove(userId: number, id: number) {
            if (!repository.has(userId, id)) rejectMissing('category');
            if (repository.isUsed(id)) {
                rejectConflict('Move or delete the exercises in this category first.');
            }
            return repository.remove(userId, id) ?? rejectMissing('category');
        },
    };
}
