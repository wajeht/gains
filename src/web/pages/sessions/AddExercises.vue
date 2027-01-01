<script setup lang="ts">
import { Plus } from '@lucide/vue';
import { computed, ref, watch } from 'vue';
import { api } from '@/api.ts';
import FormDialog from '@/components/FormDialog.vue';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useExercises } from '@/composables/useLibrary.ts';
import { useSave } from '@/composables/useSave.ts';
import ExerciseDialog from '../exercises/ExerciseDialog.vue';

const props = defineProps<{ sessionId: string }>();
const open = defineModel<boolean>('open', { required: true });
const { data: exercises } = useExercises();
const { save, busy } = useSave();
const filter = ref('');
const chosen = ref<number[]>([]);
const addingNew = ref(false);

watch(open, (isOpen) => {
    if (!isOpen) return;
    filter.value = '';
    chosen.value = [];
});

/** What someone trained last comes first. */
const choices = computed(() => {
    const text = filter.value.trim().toLowerCase();
    return (exercises.value ?? [])
        .filter(({ name, category }) => `${name} ${category}`.toLowerCase().includes(text))
        .toSorted((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0));
});

function choose(id: number, isChosen: boolean) {
    chosen.value = isChosen ? [...chosen.value, id] : chosen.value.filter((other) => other !== id);
}

async function submit() {
    if (!chosen.value.length) return;
    const added = await save(() =>
        api.sessions[':id'].logs.$post({
            param: { id: props.sessionId },
            json: { exerciseIds: chosen.value },
        }),
    );
    if (added) open.value = false;
}
</script>
<template>
    <FormDialog
        v-model:open="open"
        title="Add exercises"
        :action="chosen.length ? `Add ${chosen.length}` : 'Add'"
        :busy="busy"
        @submit="submit"
    >
        <Input
            v-model="filter"
            type="search"
            aria-label="Find an exercise"
            placeholder="Find an exercise"
        />
        <ul class="-mx-2 h-72 overflow-y-auto">
            <li v-for="exercise in choices" :key="exercise.id">
                <label
                    class="hover:bg-muted/50 flex cursor-pointer items-center gap-3 rounded-md px-2 py-2.5"
                >
                    <Checkbox
                        :model-value="chosen.includes(exercise.id)"
                        @update:model-value="choose(exercise.id, $event === true)"
                    />
                    <span class="min-w-0 flex-1 wrap-anywhere">{{ exercise.name }}</span>
                    <span class="text-muted-foreground shrink-0">{{ exercise.category }}</span>
                </label>
            </li>
            <li class="px-2 py-2">
                <Button type="button" variant="outline" @click="addingNew = true"
                    ><Plus />New exercise</Button
                >
            </li>
        </ul>
    </FormDialog>
    <ExerciseDialog
        v-model:open="addingNew"
        :suggested-name="filter"
        @saved="choose($event, true)"
    />
</template>
