<script setup lang="ts">
import type { CheckInValues } from '../../contracts/training.ts';
import NumberField from './NumberField.vue';

type Name = keyof CheckInValues;
const fields: Record<Name, { label: string; min: number; max: number; step: number }> = {
    bodyWeight: { label: 'Body weight', min: 0.1, max: 2000, step: 0.1 },
    sleepHours: { label: 'Hours of sleep', min: 0, max: 24, step: 0.25 },
    stress: { label: 'Stress, 1 to 10', min: 1, max: 10, step: 1 },
    calories: { label: 'Calories today', min: 0, max: 50000, step: 1 },
    preWorkoutCalories: { label: 'Calories before training', min: 0, max: 50000, step: 1 },
    caffeine: { label: 'Caffeine in mg', min: 0, max: 5000, step: 1 },
};
withDefaults(defineProps<{ names?: readonly Name[] }>(), {
    names: () => [
        'bodyWeight',
        'sleepHours',
        'stress',
        'calories',
        'preWorkoutCalories',
        'caffeine',
    ],
});
const values = defineModel<CheckInValues>({ required: true });
</script>
<template>
    <div class="grid grid-cols-2 items-end gap-4">
        <NumberField
            v-for="name in names"
            :key="name"
            v-bind="fields[name]"
            :model-value="values[name] ?? null"
            @update:model-value="values = { ...values, [name]: $event }"
        />
    </div>
</template>
