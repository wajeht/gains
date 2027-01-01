<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import NumberField from '@/components/NumberField.vue';
import { useUnit } from '@/composables/useUnit.ts';
import { numberText } from '@/format.ts';
import { plates } from '../../../../contracts/strength.ts';
import Calculator from './Calculator.vue';

const gyms = {
    lb: { bar: 45, plates: [45, 35, 25, 10, 5, 2.5] },
    kg: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] },
};
const unit = useUnit();
const weight = ref<number | null>(null);
const bar = ref<number | null>(gyms[unit.value].bar);
watch(unit, (now) => (bar.value = gyms[now].bar));

const load = computed(() => {
    if (!weight.value || !bar.value || weight.value < bar.value) return undefined;
    return plates(weight.value, bar.value, gyms[unit.value].plates);
});
</script>
<template>
    <Calculator title="Plates">
        <template #result>
            <template v-if="load">
                <p class="text-3xl font-semibold tabular-nums">
                    {{ load.side.map((plate) => String(plate)).join(' + ') || 'Just the bar' }}
                </p>
                <p v-if="load.side.length" class="text-muted-foreground mt-1">
                    on each side of the bar
                </p>
                <p v-if="load.remaining" class="text-destructive mt-1">
                    {{ numberText(load.remaining) }} {{ unit }} can’t be loaded
                </p>
            </template>
            <p v-else class="text-muted-foreground">Enter a weight that’s heavier than the bar.</p>
        </template>
        <NumberField v-model="weight" label="Weight" min="1" max="5000" step="any" />
        <NumberField v-model="bar" label="Bar" min="1" max="200" step="any" />
    </Calculator>
</template>
