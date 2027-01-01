<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Input } from '@/components/ui/input';
import { useSave } from '@/composables/useSave.ts';
import type { Category } from '@/types.ts';

/** Without a category this adds a new one. */
const props = defineProps<{ category?: Category }>();
const open = defineModel<boolean>('open', { required: true });

const { save, busy } = useSave();
const name = ref('');
watch(open, (isOpen) => {
    if (isOpen) name.value = props.category?.name ?? '';
});

async function submit() {
    const json = { name: name.value };
    const { category } = props;
    const saved = await save(
        () =>
            category
                ? api.categories[':id'].$put({ param: { id: String(category.id) }, json })
                : api.categories.$post({ json }),
        category ? 'Category saved' : 'Category added',
    );
    if (saved) open.value = false;
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        :title="category ? 'Rename category' : 'New category'"
        :action="category ? 'Save' : 'Add category'"
        :busy="busy"
        @submit="submit"
    >
        <FormField v-slot="{ id }" label="Name">
            <Input :id="id" v-model="name" required maxlength="160" />
        </FormField>
    </FormDialog>
</template>
