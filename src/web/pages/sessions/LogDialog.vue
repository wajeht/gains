<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/composables/useSave.ts';
import type { Log } from '@/types.ts';

const props = defineProps<{ log: Log }>();
const open = defineModel<boolean>('open', { required: true });
const { save, busy } = useSave();
const notes = ref('');
const tags = ref('');

watch(open, (isOpen) => {
    if (!isOpen) return;
    notes.value = props.log.notes;
    tags.value = props.log.tags.map((tag) => tag.name).join(', ');
});

async function submit() {
    const names = tags.value.split(',').filter((name) => name.trim());
    const saved = await save(() =>
        api.logs[':id'].$patch({
            param: { id: String(props.log.id) },
            json: { notes: notes.value, tags: names },
        }),
    );
    if (saved) open.value = false;
}
</script>
<template>
    <FormDialog v-model:open="open" :title="log.exercise.name" :busy="busy" @submit="submit">
        <FormField v-slot="{ id }" label="Notes">
            <Textarea :id="id" v-model="notes" maxlength="5000" />
        </FormField>
        <FormField v-slot="{ id }" label="Tags" hint="Put a comma between tags.">
            <Input :id="id" v-model="tags" placeholder="belt, paused" />
        </FormField>
    </FormDialog>
</template>
