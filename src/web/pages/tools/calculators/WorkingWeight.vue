<script setup lang="ts">
import { computed, ref } from 'vue';
import NumberField from '@/components/NumberField.vue';
import { useUnit } from '@/composables/useUnit.ts';
import { numberText } from '@/format.ts';
import { oneRepMax, roundToStep, workingWeight } from '../../../../contracts/strength.ts';
import Calculator from './Calculator.vue';

const unit = useUnit();
const weight = ref<number | null>(null);
const reps = ref<number | null>(null);
const rpe = ref<number | null>(null);
const nextReps = ref<number | null>(null);
const nextRpe = ref<number | null>(null);
const nextWeight = computed(() => {
    if (!weight.value || !reps.value || !nextReps.value) return undefined;
    const max = oneRepMax({ weight: weight.value, reps: reps.value, rpe: rpe.value });
    const step = unit.value === 'lb' ? 5 : 2.5;
    return roundToStep(workingWeight(max, nextReps.value, nextRpe.value), step);
});
</script>
<template>
    <Calculator title="Working weight">
        <template #result>
            <p v-if="nextWeight" class="text-4xl font-semibold tabular-nums">
                {{ numberText(nextWeight) }} {{ unit }}
            </p>
            <p v-else class="text-muted-foreground">
                Enter a set you did and the one you want to do.
            </p>
        </template>
        <fieldset class="grid grid-cols-3 gap-3">
            <legend class="mb-3 font-medium">The set you did</legend>
            <NumberField v-model="weight" label="Weight" min="1" max="5000" step="any" />
            <NumberField v-model="reps" label="Reps" min="1" max="24" step="1" />
            <NumberField v-model="rpe" label="RPE" min="1" max="10" step="0.5" />
        </fieldset>
        <fieldset class="grid grid-cols-3 gap-3">
            <legend class="mb-3 font-medium">The next set</legend>
            <NumberField v-model="nextReps" label="Reps" min="1" max="24" step="1" />
            <NumberField v-model="nextRpe" label="RPE" min="1" max="10" step="0.5" />
        </fieldset>
    </Calculator>
</template>
