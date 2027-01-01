import type { Exercise } from '../../../contracts/library.ts';
import { oneRepMax, sessionTotals } from '../../../contracts/strength.ts';
import { rejectConflict, rejectMissing } from '../../errors.ts';
import type { CategoriesRepository } from '../categories/categories.repository.ts';
import type { ExercisesRepository } from './exercises.repository.ts';

export function createExercisesService({
    repository,
    categories,
}: {
    repository: ExercisesRepository;
    categories: CategoriesRepository;
}) {
    function checkExercise(userId: number, { name, categoryId }: Exercise, id?: number) {
        if (!categories.has(userId, categoryId)) rejectMissing('category');
        const existing = repository.find(categoryId, name);
        if (existing && existing.id !== id) {
            rejectConflict('This category already has an exercise with this name.');
        }
    }
    return {
        list: repository.list,
        get(userId: number, id: number) {
            const exercise = repository.get(userId, id) ?? rejectMissing('exercise');
            return { ...exercise, progress: sessionTotals(repository.sets(id)) };
        },
        history(userId: number, id: number, page: number) {
            if (!repository.get(userId, id)) rejectMissing('exercise');
            const { rows, ...rest } = repository.history(id, page);
            return { ...rest, rows: rows.map((set) => ({ ...set, max: oneRepMax(set) })) };
        },
        create(userId: number, value: Exercise) {
            checkExercise(userId, value);
            return repository.create(userId, value);
        },
        update(userId: number, id: number, value: Exercise) {
            checkExercise(userId, value, id);
            return repository.update(userId, id, value) ?? rejectMissing('exercise');
        },
        remove(userId: number, id: number) {
            if (!repository.get(userId, id)) rejectMissing('exercise');
            if (repository.isUsed(id)) {
                rejectConflict('You’ve logged this exercise, so its history has to stay.');
            }
            return repository.remove(userId, id) ?? rejectMissing('exercise');
        },
    };
}
