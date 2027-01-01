<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import NumberField from '@/components/NumberField.vue';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/composables/useSave.ts';
import type { Session } from '@/types.ts';

const props = defineProps<{ session: Session }>();
const open = defineModel<boolean>('open', { required: true });
const { save, busy } = useSave();
const rpe = ref<number | null>(null);
const notes = ref('');

watch(open, (isOpen) => {
    if (!isOpen) return;
    rpe.value = props.session.rpe;
    notes.value = props.session.notes;
});

async function submit() {
    const saved = await save(
        () =>
            api.sessions[':id'].$patch({
                param: { id: String(props.session.id) },
                json: { endedAt: Date.now(), rpe: rpe.value, notes: notes.value },
            }),
        'Session finished',
    );
    if (saved) open.value = false;
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        title="Finish session"
        text="Other people only see the exercises you share."
        action="Finish"
        :busy="busy"
        @submit="submit"
    >
        <NumberField
            v-model="rpe"
            label="RPE"
            hint="How hard was it, from 1 to 10?"
            min="1"
            max="10"
            step="0.5"
        />
        <FormField v-slot="{ id }" label="Notes">
            <Textarea :id="id" v-model="notes" maxlength="5000" />
        </FormField>
    </FormDialog>
</template>
