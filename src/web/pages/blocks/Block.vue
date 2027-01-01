<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { Pencil, Plus, Trash2 } from '@lucide/vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, readResponse } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import EmptyState from '@/components/EmptyState.vue';
import LiftTable from '@/components/LiftTable.vue';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateTimeText } from '@/format.ts';
import SessionDialog from '../sessions/SessionDialog.vue';
import BlockDialog from './BlockDialog.vue';
import { blockDates } from './dates.ts';

const props = defineProps<{ id: string }>();
const router = useRouter();
const confirm = useConfirm();
const { save } = useSave();
const block = useQuery({
    queryKey: ['blocks', props.id],
    queryFn: () => readResponse(api.blocks[':id'].$get({ param: { id: props.id } })),
});
const editing = ref(false);
const adding = ref(false);

async function removeBlock() {
    const confirmed = await confirm({
        title: 'Delete this block?',
        message: 'Its sessions stay in your log.',
        action: 'Delete block',
    });
    if (!confirmed) return;
    await save(
        () => api.blocks[':id'].$delete({ param: { id: props.id } }),
        'Block deleted',
        () => router.replace('/blocks'),
    );
}
</script>
<template>
    <QueryState v-slot="{ data }" :query="block">
        <PageHeader :title="data.name" :back="{ label: 'Blocks', to: '/blocks' }">
            {{ blockDates(data) }}
            <template #actions>
                <Button @click="adding = true"><Plus />New session</Button>
                <ActionMenu label="Block actions">
                    <DropdownMenuItem @select="editing = true"><Pencil />Edit</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" @select="removeBlock"
                        ><Trash2 />Delete</DropdownMenuItem
                    >
                </ActionMenu>
            </template>
        </PageHeader>
        <p v-if="data.description" class="mb-6 whitespace-pre-line">{{ data.description }}</p>
        <EmptyState
            v-if="!data.sessions.length"
            title="No sessions in this block"
            text="Start one here, or pick this block when you edit a session."
        />
        <div v-else class="grid gap-8">
            <section v-if="data.lifts.length">
                <h2 class="mb-3 text-lg font-semibold">Lifts</h2>
                <LiftTable :lifts="data.lifts" />
            </section>
            <section>
                <h2 class="mb-3 text-lg font-semibold">Sessions</h2>
                <ul class="divide-y rounded-lg border">
                    <li v-for="session in data.sessions" :key="session.id">
                        <RouterLink
                            :to="'/sessions/' + session.id"
                            class="hover:bg-muted/50 flex items-center justify-between gap-3 p-4"
                        >
                            <div class="min-w-0">
                                <p class="truncate font-medium">{{ session.name }}</p>
                                <p class="text-muted-foreground text-sm">
                                    {{ dateTimeText(session.startedAt) }}
                                </p>
                            </div>
                            <Badge v-if="!session.endedAt">In progress</Badge>
                            <Badge v-else-if="session.rpe" variant="secondary"
                                >RPE {{ session.rpe }}</Badge
                            >
                        </RouterLink>
                    </li>
                </ul>
            </section>
        </div>
        <BlockDialog v-model:open="editing" :block="data" />
        <SessionDialog
            v-model:open="adding"
            :block-id="data.id"
            @saved="router.push('/sessions/' + $event)"
        />
    </QueryState>
</template>
