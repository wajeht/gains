import type { CheckInKind } from '../../../../contracts/check-ins.ts';
import type { CheckInValues } from '../../../../contracts/training.ts';

type Field = keyof CheckInValues;

interface Tracker {
    readonly title: string;
    readonly inputs: readonly Field[];
    readonly chart: { readonly field: Field; readonly label: string };
    readonly columns: readonly { readonly field: Field | 'sessionRpe'; readonly label: string }[];
}

export const trackers: Record<CheckInKind, Tracker> = {
    weight: {
        title: 'Body weight',
        inputs: ['bodyWeight'],
        chart: { field: 'bodyWeight', label: 'Body weight' },
        columns: [{ field: 'bodyWeight', label: 'Weight' }],
    },
    calories: {
        title: 'Calories',
        inputs: ['calories', 'preWorkoutCalories'],
        chart: { field: 'calories', label: 'Calories' },
        columns: [
            { field: 'calories', label: 'Day' },
            { field: 'preWorkoutCalories', label: 'Before training' },
        ],
    },
    recovery: {
        title: 'Recovery',
        inputs: ['sleepHours', 'stress'],
        chart: { field: 'sleepHours', label: 'Hours of sleep' },
        columns: [
            { field: 'sleepHours', label: 'Sleep' },
            { field: 'stress', label: 'Stress' },
            { field: 'sessionRpe', label: 'Session RPE' },
        ],
    },
};
