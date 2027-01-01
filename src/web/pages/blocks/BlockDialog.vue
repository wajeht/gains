<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useSave } from '@/composables/useSave.ts';
import { calendarDay } from '@/format.ts';
import type { Block } from '@/types.ts';

/** Without a block this adds a new one. */
const props = defineProps<{ block?: Omit<Block, 'sessions'> }>();
const open = defineModel<boolean>('open', { required: true });

const { save, busy } = useSave();
const name = ref('');
const description = ref('');
const startsOn = ref('');
const endsOn = ref('');

watch(open, (isOpen) => {
    if (!isOpen) return;
    name.value = props.block?.name ?? '';
    description.value = props.block?.description ?? '';
    startsOn.value = props.block?.startsOn ?? calendarDay();
    endsOn.value = props.block?.endsOn ?? '';
});

async function submit() {
    const json = {
        name: name.value,
        description: description.value,
        startsOn: startsOn.value,
        endsOn: endsOn.value || null,
    };
    const { block } = props;
    const saved = await save(
        () =>
            block
                ? api.blocks[':id'].$put({ param: { id: String(block.id) }, json })
                : api.blocks.$post({ json }),
        block ? 'Block saved' : 'Block added',
    );
    if (saved) open.value = false;
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        :title="block ? 'Edit block' : 'New block'"
        :action="block ? 'Save' : 'Add block'"
        :busy="busy"
        @submit="submit"
    >
        <FormField v-slot="{ id }" label="Name">
            <Input :id="id" v-model="name" required maxlength="160" placeholder="Hypertrophy" />
        </FormField>
        <div class="grid grid-cols-2 gap-4">
            <FormField v-slot="{ id }" label="First day">
                <Input :id="id" v-model="startsOn" type="date" required />
            </FormField>
            <FormField v-slot="{ id }" label="Last day">
                <Input :id="id" v-model="endsOn" type="date" :min="startsOn" />
            </FormField>
        </div>
        <FormField v-slot="{ id }" label="Description">
            <Textarea :id="id" v-model="description" maxlength="5000" />
        </FormField>
    </FormDialog>
</template>
