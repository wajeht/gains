<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { Plus } from '@lucide/vue';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePage } from '@/composables/usePage.ts';
import { dateTimeText, durationText } from '@/format.ts';
import SessionDialog from './SessionDialog.vue';
import { trainingTabs } from './tabs.ts';

const router = useRouter();
const page = usePage();
const sessions = useQuery({
    queryKey: ['sessions', page],
    placeholderData: keepPreviousData,
    queryFn: () => readResponse(api.sessions.$get({ query: { page: String(page.value) } })),
});
const adding = ref(false);
</script>
<template>
    <PageHeader title="Sessions">
        <template #actions
            ><Button @click="adding = true"><Plus />New session</Button></template
        >
    </PageHeader>
    <SectionTabs label="Training" :tabs="trainingTabs" />
    <QueryState v-slot="{ data }" :query="sessions">
        <EmptyState
            v-if="!data.total"
            title="No sessions yet"
            text="Start one when you get to the gym, then add your exercises and sets."
        >
            <Button @click="adding = true">Start a session</Button>
        </EmptyState>
        <ul v-else class="grid gap-3">
            <li v-for="session in data.rows" :key="session.id">
                <RouterLink
                    :to="'/sessions/' + session.id"
                    class="hover:bg-muted/50 block rounded-lg border p-4"
                >
                    <div class="flex items-start justify-between gap-3">
                        <h2 class="font-medium wrap-anywhere">{{ session.name }}</h2>
                        <Badge v-if="!session.endedAt">In progress</Badge>
                        <Badge v-else-if="session.rpe" variant="secondary"
                            >RPE {{ session.rpe }}</Badge
                        >
                    </div>
                    <p class="text-muted-foreground mt-1 text-sm">
                        {{ dateTimeText(session.startedAt)
                        }}<template v-if="session.endedAt">
                            · {{ durationText(session.endedAt - session.startedAt) }}</template
                        ><template v-if="session.block"> · {{ session.block.name }}</template>
                    </p>
                    <p v-if="session.logs.length" class="mt-2 line-clamp-2 text-sm">
                        {{ session.logs.map((log) => log.exercise.name).join(', ') }}
                    </p>
                </RouterLink>
            </li>
        </ul>
        <Pager v-model="page" :pages="data.pages" />
    </QueryState>
    <SessionDialog v-model:open="adding" @saved="router.push('/sessions/' + $event)" />
</template>
