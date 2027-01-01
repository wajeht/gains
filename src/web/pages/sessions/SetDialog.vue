<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import NumberField from '@/components/NumberField.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSave } from '@/composables/useSave.ts';
import type { WorkoutSet } from '@/types.ts';

const props = defineProps<{ set?: WorkoutSet }>();
const open = defineModel<boolean>('open', { required: true });
const { save, busy } = useSave();
const weight = ref<number | null>(null);
const reps = ref<number | null>(null);
const rpe = ref<number | null>(null);
const notes = ref('');

watch(open, (isOpen) => {
    if (!isOpen || !props.set) return;
    weight.value = props.set.weight;
    reps.value = props.set.reps;
    rpe.value = props.set.rpe;
    notes.value = props.set.notes;
});

async function submit() {
    const { set } = props;
    if (!set || weight.value === null || reps.value === null) return;
    const json = { weight: weight.value, reps: reps.value, rpe: rpe.value, notes: notes.value };
    const saved = await save(() => api.sets[':id'].$put({ param: { id: String(set.id) }, json }));
    if (saved) open.value = false;
}

async function removeSet() {
    const { set } = props;
    if (!set) return;
    const removed = await save(
        () => api.sets[':id'].$delete({ param: { id: String(set.id) } }),
        'Set deleted',
    );
    if (removed) open.value = false;
}
</script>
<template>
    <FormDialog v-model:open="open" title="Edit set" :busy="busy" @submit="submit">
        <div class="grid grid-cols-3 gap-3">
            <NumberField v-model="weight" label="Weight" required min="0" max="5000" step="any" />
            <NumberField v-model="reps" label="Reps" required min="1" max="1000" step="1" />
            <NumberField v-model="rpe" label="RPE" min="1" max="10" step="0.5" />
        </div>
        <FormField v-slot="{ id }" label="Notes">
            <Input :id="id" v-model="notes" maxlength="5000" />
        </FormField>
        <template #actions>
            <Button type="button" variant="destructive" :disabled="busy" @click="removeSet"
                >Delete set</Button
            >
        </template>
    </FormDialog>
</template>
