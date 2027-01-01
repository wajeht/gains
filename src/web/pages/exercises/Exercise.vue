<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { Pencil, Trash2 } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, readResponse } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import EmptyState from '@/components/EmptyState.vue';
import LineChart from '@/components/LineChart.vue';
import PageHeader from '@/components/PageHeader.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useConfirm } from '@/composables/useConfirm.ts';
import { usePage } from '@/composables/usePage.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateText, numberText } from '@/format.ts';
import ExerciseDialog from './ExerciseDialog.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const confirm = useConfirm();
const page = usePage();
const { save } = useSave();
const editing = ref(false);

const exercise = useQuery({
    queryKey: ['exercises', props.id],
    queryFn: () => readResponse(api.exercises[':id'].$get({ param: { id: props.id } })),
});
const history = useQuery({
    queryKey: ['exercises', props.id, 'history', page],
    placeholderData: keepPreviousData,
    queryFn: () =>
        readResponse(
            api.exercises[':id'].history.$get({
                param: { id: props.id },
                query: { page: String(page.value) },
            }),
        ),
});
const charts = computed(() =>
    (
        [
            ['max', 'Estimated max'],
            ['volume', 'Volume'],
        ] as const
    ).map(([name, label]) => ({
        name,
        label,
        points: (exercise.data.value?.progress ?? []).map((session) => ({
            time: session.startedAt,
            value: session[name],
        })),
    })),
);

async function removeExercise() {
    const confirmed = await confirm({
        title: 'Delete this exercise?',
        message: 'This only works as long as you haven’t logged it.',
        action: 'Delete exercise',
    });
    if (!confirmed) return;
    await save(
        () => api.exercises[':id'].$delete({ param: { id: props.id } }),
        'Exercise deleted',
        () => router.replace('/exercises'),
    );
}
</script>
<template>
    <QueryState v-slot="{ data }" :query="exercise">
        <PageHeader :title="data.name" :back="{ label: 'Exercises', to: '/exercises' }">
            {{ data.category }}
            <template #actions>
                <ActionMenu label="Exercise actions">
                    <DropdownMenuItem @select="editing = true"><Pencil />Edit</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" @select="removeExercise"
                        ><Trash2 />Delete</DropdownMenuItem
                    >
                </ActionMenu>
            </template>
        </PageHeader>
        <EmptyState
            v-if="!data.progress.length"
            title="No sets yet"
            text="Your progress shows up here once you’ve logged this exercise."
        />
        <template v-else>
            <Tabs default-value="max" class="mb-8">
                <TabsList>
                    <TabsTrigger v-for="chart in charts" :key="chart.name" :value="chart.name">{{
                        chart.label
                    }}</TabsTrigger>
                </TabsList>
                <TabsContent v-for="chart in charts" :key="chart.name" :value="chart.name">
                    <LineChart :label="chart.label" :points="chart.points" />
                </TabsContent>
            </Tabs>
            <h2 class="mb-3 text-lg font-semibold">History</h2>
            <QueryState v-slot="{ data: sets }" :query="history">
                <div class="rounded-lg border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Session</TableHead>
                                <TableHead class="text-right">Set</TableHead>
                                <TableHead class="text-right">RPE</TableHead>
                                <TableHead class="text-right">Max</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow v-for="set in sets.rows" :key="set.id">
                                <TableCell class="whitespace-normal">
                                    <RouterLink
                                        :to="'/sessions/' + set.sessionId"
                                        class="underline-offset-4 hover:underline"
                                        >{{ set.session }}</RouterLink
                                    >
                                    <p class="text-muted-foreground text-xs">
                                        {{ dateText(set.startedAt)
                                        }}<template v-if="set.notes"> · {{ set.notes }}</template>
                                    </p>
                                </TableCell>
                                <TableCell class="text-right tabular-nums"
                                    >{{ numberText(set.weight) }} × {{ set.reps }}</TableCell
                                >
                                <TableCell class="text-right tabular-nums">{{
                                    set.rpe ?? '–'
                                }}</TableCell>
                                <TableCell class="text-right tabular-nums">{{
                                    numberText(set.max)
                                }}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>
                <Pager v-model="page" :pages="sets.pages" />
            </QueryState>
        </template>
        <ExerciseDialog v-model:open="editing" :exercise="data" />
    </QueryState>
</template>
