<script setup lang="ts">
import { Plus } from '@lucide/vue';
import { ref } from 'vue';
import { api } from '@/api.ts';
import NumberField from '@/components/NumberField.vue';
import { Button } from '@/components/ui/button';
import { useSave } from '@/composables/useSave.ts';
import type { Log } from '@/types.ts';

const props = defineProps<{ log: Log }>();
const { save, busy } = useSave();

// The next set is usually like the last one.
const last = props.log.sets.at(-1);
const weight = ref(last?.weight ?? null);
const reps = ref(last?.reps ?? null);
const rpe = ref<number | null>(null);

async function addSet() {
    if (weight.value === null || reps.value === null) return;
    const json = { weight: weight.value, reps: reps.value, rpe: rpe.value, notes: '' };
    await save(() => api.logs[':id'].sets.$post({ param: { id: String(props.log.id) }, json }));
}
</script>
<template>
    <form class="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2" @submit.prevent="addSet">
        <NumberField v-model="weight" label="Weight" required min="0" max="5000" step="any" />
        <NumberField v-model="reps" label="Reps" required min="1" max="1000" step="1" />
        <NumberField v-model="rpe" label="RPE" min="1" max="10" step="0.5" />
        <Button type="submit" size="icon" aria-label="Add set" :disabled="busy"><Plus /></Button>
    </form>
</template>
