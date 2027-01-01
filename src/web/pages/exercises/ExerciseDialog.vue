<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useCategories } from '@/composables/useLibrary.ts';
import { useSave } from '@/composables/useSave.ts';

/** Without an exercise this adds a new one. */
const props = defineProps<{
    exercise?: { id: number; name: string; categoryId: number };
    suggestedName?: string;
}>();
const emit = defineEmits<{ saved: [id: number] }>();
const open = defineModel<boolean>('open', { required: true });

const { data: categories } = useCategories();
const { save, busy } = useSave();
const name = ref('');
const categoryId = ref('');

watch(open, (isOpen) => {
    if (!isOpen) return;
    name.value = props.exercise?.name ?? props.suggestedName ?? '';
    categoryId.value = String(props.exercise?.categoryId ?? '');
});

async function submit() {
    const json = { name: name.value, categoryId: Number(categoryId.value) };
    const { exercise } = props;
    const saved = await save(
        () =>
            exercise
                ? api.exercises[':id'].$put({ param: { id: String(exercise.id) }, json })
                : api.exercises.$post({ json }),
        exercise ? 'Exercise saved' : 'Exercise added',
    );
    if (!saved) return;
    open.value = false;
    emit('saved', saved.id);
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        :title="exercise ? 'Edit exercise' : 'New exercise'"
        :action="exercise ? 'Save' : 'Add exercise'"
        :busy="busy"
        @submit="submit"
    >
        <FormField v-slot="{ id }" label="Name">
            <Input :id="id" v-model="name" required maxlength="160" />
        </FormField>
        <FormField v-slot="{ id }" label="Category">
            <NativeSelect :id="id" v-model="categoryId" required class="w-full">
                <NativeSelectOption value="" disabled>Choose a category</NativeSelectOption>
                <NativeSelectOption
                    v-for="category in categories"
                    :key="category.id"
                    :value="String(category.id)"
                    >{{ category.name }}</NativeSelectOption
                >
            </NativeSelect>
        </FormField>
    </FormDialog>
</template>
