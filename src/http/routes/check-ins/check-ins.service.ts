import type { CheckInKind } from '../../../contracts/check-ins.ts';
import { csv, isoTime } from '../../csv.ts';
import { rejectMissing } from '../../errors.ts';
import type { CheckInsRepository } from './check-ins.repository.ts';

type Row = ReturnType<CheckInsRepository['all']>[number];

const columns = {
    weight: ({ bodyWeight }: Row) => ({ bodyWeight }),
    calories: ({ calories, preWorkoutCalories }: Row) => ({ calories, preWorkoutCalories }),
    recovery: ({ sleepHours, stress, sessionRpe }: Row) => ({ sleepHours, stress, sessionRpe }),
};

export function createCheckInsService({ repository }: { repository: CheckInsRepository }) {
    return {
        list: repository.list,
        csv: (userId: number, kind: CheckInKind) =>
            csv(
                repository.all(userId, kind).map((row) => ({
                    recordedAt: isoTime(row.recordedAt),
                    ...columns[kind](row),
                })),
            ),
        create: repository.create,
        remove(userId: number, id: number) {
            return repository.remove(userId, id) ?? rejectMissing('entry');
        },
    };
}
