<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { Check, Pencil, Plus, Trash2 } from '@lucide/vue';
import { useIntervalFn, useNow } from '@vueuse/core';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, readResponse } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateTimeText, durationText, numberText, personName } from '@/format.ts';
import type { Session } from '@/types.ts';
import AddExercises from './AddExercises.vue';
import Comments from './Comments.vue';
import FinishDialog from './FinishDialog.vue';
import LogCard from './LogCard.vue';
import SessionDialog from './SessionDialog.vue';

const props = defineProps<{ id: string }>();
const router = useRouter();
const confirm = useConfirm();
const { save } = useSave();
const now = useNow({ scheduler: (update) => useIntervalFn(update, 30_000) });
const session = useQuery({
    queryKey: ['sessions', 'details', props.id],
    queryFn: () => readResponse(api.sessions[':id'].$get({ param: { id: props.id } })),
});
const editing = ref(false);
const finishing = ref(false);
const addingExercises = ref(false);

function checkInText(checkIn: NonNullable<Session['checkIn']>) {
    const facts = [
        [checkIn.bodyWeight, 'Body weight ', ''],
        [checkIn.sleepHours, '', ' h of sleep'],
        [checkIn.stress, 'Stress ', ''],
        [checkIn.calories, '', ' calories'],
        [checkIn.preWorkoutCalories, '', ' calories before training'],
        [checkIn.caffeine, '', ' mg caffeine'],
    ] as const;
    return facts
        .flatMap(([value, before, after]) =>
            value === null ? [] : before + numberText(value) + after,
        )
        .join(' · ');
}

async function removeSession() {
    const confirmed = await confirm({
        title: 'Delete this session?',
        message: 'This deletes its exercises, sets and comments for good.',
        action: 'Delete session',
    });
    if (!confirmed) return;
    await save(
        () => api.sessions[':id'].$delete({ param: { id: props.id } }),
        'Session deleted',
        () => router.replace('/sessions'),
    );
}
</script>
<template>
    <QueryState v-slot="{ data }" :query="session">
        <PageHeader
            :title="data.name"
            :back="
                data.isOwner
                    ? { label: 'Sessions', to: '/sessions' }
                    : { label: personName(data.user), to: '/people/' + data.user.username }
            "
        >
            <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
                {{ dateTimeText(data.startedAt) }} ·
                {{ durationText((data.endedAt ?? now.getTime()) - data.startedAt) }}
                <Badge v-if="!data.endedAt">In progress</Badge>
                <Badge v-if="data.rpe" variant="secondary">RPE {{ data.rpe }}</Badge>
            </p>
            <template v-if="data.isOwner" #actions>
                <Button v-if="!data.endedAt" @click="finishing = true"><Check />Finish</Button>
                <ActionMenu label="Session actions">
                    <DropdownMenuItem @select="editing = true"><Pencil />Edit</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" @select="removeSession"
                        ><Trash2 />Delete</DropdownMenuItem
                    >
                </ActionMenu>
            </template>
        </PageHeader>
        <div class="text-muted-foreground mb-6 grid gap-2 text-sm empty:hidden">
            <p v-if="data.block">
                Part of
                <RouterLink
                    v-if="data.isOwner"
                    :to="'/blocks/' + data.block.id"
                    class="text-foreground underline underline-offset-4"
                    >{{ data.block.name }}</RouterLink
                ><template v-else>{{ data.block.name }}</template>
            </p>
            <p v-if="data.checkIn && checkInText(data.checkIn)">{{ checkInText(data.checkIn) }}</p>
            <p v-if="data.notes" class="text-foreground text-base whitespace-pre-line">
                {{ data.notes }}
            </p>
        </div>
        <div class="grid gap-4">
            <EmptyState
                v-if="!data.logs.length"
                title="No exercises yet"
                text="Add what you’re training today."
            >
                <Button v-if="data.isOwner" @click="addingExercises = true">Add exercises</Button>
            </EmptyState>
            <LogCard v-for="log in data.logs" :key="log.id" :log="log" :is-owner="data.isOwner" />
            <Button
                v-if="data.isOwner && data.logs.length"
                variant="outline"
                size="lg"
                @click="addingExercises = true"
                ><Plus />Add exercises</Button
            >
        </div>
        <Comments :session-id="id" :is-owner="data.isOwner" />
        <template v-if="data.isOwner">
            <SessionDialog v-model:open="editing" :session="data" />
            <FinishDialog v-model:open="finishing" :session="data" />
            <AddExercises v-model:open="addingExercises" :session-id="id" />
        </template>
    </QueryState>
</template>
