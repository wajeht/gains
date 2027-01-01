<script setup lang="ts">
import { Pencil, Plus, Trash2 } from '@lucide/vue';
import { computed, ref } from 'vue';
import { api } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useCategories, useExercises } from '@/composables/useLibrary.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateText } from '@/format.ts';
import type { Category } from '@/types.ts';
import { trainingTabs } from '../sessions/tabs.ts';
import CategoryDialog from './CategoryDialog.vue';
import ExerciseDialog from './ExerciseDialog.vue';

const exercises = useExercises();
const categories = useCategories();
const confirm = useConfirm();
const { save } = useSave();
const filter = ref('');
const addingExercise = ref(false);
const categoryOpen = ref(false);
const editedCategory = ref<Category>();

const groups = computed(() => {
    const text = filter.value.trim().toLowerCase();
    return (categories.data.value ?? [])
        .map((category) => ({
            category,
            exercises: (exercises.data.value ?? []).filter(
                ({ categoryId, name }) =>
                    categoryId === category.id && name.toLowerCase().includes(text),
            ),
        }))
        .filter((group) => !text || group.exercises.length);
});

function openCategory(category?: Category) {
    editedCategory.value = category;
    categoryOpen.value = true;
}

async function removeCategory({ id, name }: Category) {
    const confirmed = await confirm({
        title: `Delete ${name}?`,
        message: 'This category will be gone for good.',
        action: 'Delete category',
    });
    if (!confirmed) return;
    await save(
        () => api.categories[':id'].$delete({ param: { id: String(id) } }),
        'Category deleted',
    );
}
</script>
<template>
    <PageHeader title="Exercises">
        <template #actions>
            <Button variant="outline" @click="openCategory()"><Plus />Category</Button>
            <Button @click="addingExercise = true"><Plus />Exercise</Button>
        </template>
    </PageHeader>
    <SectionTabs label="Training" :tabs="trainingTabs" />
    <QueryState :query="exercises">
        <Input
            v-model="filter"
            type="search"
            aria-label="Find an exercise"
            placeholder="Find an exercise"
            class="mb-6"
        />
        <EmptyState v-if="!groups.length" title="Nothing found" text="Try another name." />
        <div class="grid gap-8">
            <section v-for="group in groups" :key="group.category.id">
                <div class="mb-2 flex items-center justify-between">
                    <h2 class="text-lg font-semibold wrap-anywhere">{{ group.category.name }}</h2>
                    <ActionMenu :label="`${group.category.name} actions`">
                        <DropdownMenuItem @select="openCategory(group.category)"
                            ><Pencil />Rename</DropdownMenuItem
                        >
                        <DropdownMenuItem
                            variant="destructive"
                            @select="removeCategory(group.category)"
                            ><Trash2 />Delete</DropdownMenuItem
                        >
                    </ActionMenu>
                </div>
                <p v-if="!group.exercises.length" class="text-muted-foreground text-sm">
                    No exercises in this category.
                </p>
                <ul v-else class="divide-y rounded-lg border">
                    <li v-for="exercise in group.exercises" :key="exercise.id">
                        <RouterLink
                            :to="'/exercises/' + exercise.id"
                            class="hover:bg-muted/50 flex items-center justify-between gap-3 px-4 py-3"
                        >
                            <span class="wrap-anywhere">{{ exercise.name }}</span>
                            <span
                                v-if="exercise.lastUsedAt"
                                class="text-muted-foreground shrink-0 text-sm"
                                >{{ dateText(exercise.lastUsedAt) }}</span
                            >
                        </RouterLink>
                    </li>
                </ul>
            </section>
        </div>
    </QueryState>
    <ExerciseDialog v-model:open="addingExercise" />
    <CategoryDialog v-model:open="categoryOpen" :category="editedCategory" />
</template>
