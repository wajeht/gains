<script setup lang="ts">
import { computed, ref } from 'vue';
import NumberField from '@/components/NumberField.vue';
import { useUnit } from '@/composables/useUnit.ts';
import { numberText } from '@/format.ts';
import { oneRepMax } from '../../../../contracts/strength.ts';
import Calculator from './Calculator.vue';

const unit = useUnit();
const weight = ref<number | null>(null);
const reps = ref<number | null>(null);
const rpe = ref<number | null>(null);
const max = computed(() =>
    weight.value && reps.value
        ? oneRepMax({ weight: weight.value, reps: reps.value, rpe: rpe.value })
        : undefined,
);
</script>
<template>
    <Calculator title="One-rep max">
        <template #result>
            <p v-if="max" class="text-4xl font-semibold tabular-nums">
                {{ numberText(max) }} {{ unit }}
            </p>
            <p v-else class="text-muted-foreground">Enter a set you did.</p>
        </template>
        <NumberField v-model="weight" label="Weight" min="1" max="5000" step="any" />
        <NumberField v-model="reps" label="Reps" min="1" max="24" step="1" />
        <NumberField
            v-model="rpe"
            label="RPE"
            hint="Leave this empty if you gave it everything."
            min="1"
            max="10"
            step="0.5"
        />
    </Calculator>
</template>
