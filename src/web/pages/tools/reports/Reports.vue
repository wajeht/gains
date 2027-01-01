<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '@/api.ts';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { dateText, numberText } from '@/format.ts';
import ReportTable from './ReportTable.vue';

const reports = useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
        const [records, progress, intensity, hardSets] = await Promise.all([
            readResponse(api.reports.records.$get()),
            readResponse(api.reports.progress.$get()),
            readResponse(api.reports.intensity.$get()),
            readResponse(api.reports['hard-sets'].$get()),
        ]);
        return { records, progress, intensity, hardSets };
    },
});

function setText({ weight, reps }: { weight: number; reps: number }) {
    return `${numberText(weight)} × ${reps}`;
}
</script>
<template>
    <PageHeader title="Reports" :back="{ label: 'Tools', to: '/tools' }" />
    <QueryState v-slot="{ data }" :query="reports">
        <div class="grid gap-10">
            <ReportTable
                title="Records"
                text="Your best set of each lift, the newest first."
                empty="Your records show up here once you log a set."
                :rows="data.records"
                :columns="{
                    Set: setText,
                    Max: (row) => numberText(row.max),
                    Date: (row) => dateText(row.startedAt),
                }"
            />
            <ReportTable
                title="Progress"
                text="Lifts that got stronger in the last 30 days."
                empty="No lift has beaten its earlier max in the last 30 days."
                :rows="data.progress"
                :columns="{
                    Before: (row) => numberText(row.previous),
                    Now: (row) => numberText(row.max),
                    Gain: (row) => '+' + numberText(row.gain),
                }"
            />
            <ReportTable
                title="Intensity"
                text="How heavy you trained in the last 30 days, as a share of your max."
                empty="You haven’t logged a set in the last 30 days."
                :rows="data.intensity"
                :columns="{
                    Sets: (row) => numberText(row.sets),
                    Average: (row) => numberText(row.averageWeight),
                    Intensity: (row) => row.intensity + '%',
                }"
            />
            <ReportTable
                title="Hard sets"
                text="Sets with an RPE of 8 or more in the last 30 days."
                empty="You haven’t logged a hard set in the last 30 days."
                :rows="data.hardSets"
                :columns="{
                    Set: setText,
                    RPE: (row) => numberText(row.rpe ?? 0),
                    Date: (row) => dateText(row.startedAt),
                }"
            />
        </div>
    </QueryState>
</template>
