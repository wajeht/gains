<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { Download, Plus, Trash2 } from '@lucide/vue';
import { computed, ref, watch } from 'vue';
import { api, readResponse } from '@/api.ts';
import CheckInFields from '@/components/CheckInFields.vue';
import EmptyState from '@/components/EmptyState.vue';
import FormDialog from '@/components/FormDialog.vue';
import FormField from '@/components/FormField.vue';
import LineChart from '@/components/LineChart.vue';
import PageHeader from '@/components/PageHeader.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useConfirm } from '@/composables/useConfirm.ts';
import { usePage } from '@/composables/usePage.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateText, localTime, numberText, timeText } from '@/format.ts';
import type { CheckInKind } from '../../../../contracts/check-ins.ts';
import type { CheckInValues } from '../../../../contracts/training.ts';
import { trackers } from './trackers.ts';

const props = defineProps<{ kind: CheckInKind }>();
const tracker = trackers[props.kind];
const page = usePage();
const confirm = useConfirm();
const { save, busy } = useSave();
const adding = ref(false);
const recordedAt = ref('');
const values = ref<CheckInValues>({});

const entries = useQuery({
    queryKey: ['check-ins', props.kind, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
        readResponse(
            api['check-ins'].$get({ query: { kind: props.kind, page: String(page.value) } }),
        ),
});
const points = computed(() =>
    (entries.data.value?.rows ?? [])
        .flatMap((row) => {
            const value = row[tracker.chart.field];
            return value === null ? [] : { time: row.recordedAt, value };
        })
        .toReversed(),
);

watch(adding, (isOpen) => {
    if (!isOpen) return;
    recordedAt.value = localTime();
    values.value = {};
});

async function addEntry() {
    const json = { ...values.value, recordedAt: new Date(recordedAt.value).getTime() };
    const added = await save(() => api['check-ins'].$post({ json }), 'Entry added');
    if (added) adding.value = false;
}

async function removeEntry(id: number) {
    const confirmed = await confirm({
        title: 'Delete this entry?',
        message: 'Everything you noted at this time goes, also in the other trackers.',
        action: 'Delete entry',
    });
    if (!confirmed) return;
    await save(
        () => api['check-ins'][':id'].$delete({ param: { id: String(id) } }),
        'Entry deleted',
    );
}
</script>
<template>
    <PageHeader :title="tracker.title" :back="{ label: 'Tools', to: '/tools' }">
        <template #actions>
            <Button v-if="entries.data.value?.total" as-child variant="outline"
                ><a :href="`/api/check-ins/csv?kind=${kind}`" download><Download />CSV</a></Button
            >
            <Button @click="adding = true"><Plus />Add entry</Button>
        </template>
    </PageHeader>
    <QueryState v-slot="{ data }" :query="entries">
        <EmptyState
            v-if="!data.total"
            title="No entries yet"
            text="Add one here, or fill in the questions when you start a session."
        />
        <template v-else>
            <LineChart
                v-if="points.length > 1"
                :label="tracker.chart.label"
                :points="points"
                class="mb-8"
            />
            <div class="rounded-lg border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead
                                v-for="column in tracker.columns"
                                :key="column.field"
                                class="text-right whitespace-normal"
                                >{{ column.label }}</TableHead
                            >
                            <TableHead><span class="sr-only">Actions</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="row in data.rows" :key="row.id">
                            <TableCell>
                                <RouterLink
                                    v-if="row.sessionId"
                                    :to="'/sessions/' + row.sessionId"
                                    class="underline underline-offset-4"
                                    >{{ dateText(row.recordedAt) }}</RouterLink
                                ><template v-else>{{ dateText(row.recordedAt) }}</template>
                                <p class="text-muted-foreground text-xs">
                                    {{ timeText(row.recordedAt) }}
                                </p>
                            </TableCell>
                            <TableCell
                                v-for="{ field } in tracker.columns"
                                :key="field"
                                class="text-right tabular-nums"
                                >{{ row[field] === null ? '–' : numberText(row[field]) }}</TableCell
                            >
                            <TableCell class="w-0 text-right"
                                ><Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Delete entry"
                                    @click="removeEntry(row.id)"
                                    ><Trash2 /></Button
                            ></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </div>
            <Pager v-model="page" :pages="data.pages" />
        </template>
    </QueryState>
    <FormDialog
        v-model:open="adding"
        :title="`Add to ${tracker.title.toLowerCase()}`"
        action="Add entry"
        :busy="busy"
        @submit="addEntry"
    >
        <FormField v-slot="{ id }" label="Date and time">
            <Input :id="id" v-model="recordedAt" type="datetime-local" required />
        </FormField>
        <CheckInFields v-model="values" :names="tracker.inputs" />
    </FormDialog>
</template>
