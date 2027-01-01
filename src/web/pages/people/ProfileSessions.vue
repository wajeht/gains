<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import { usePage } from '@/composables/usePage.ts';
import type { Person } from '@/types.ts';
import FeedCard from '../community/FeedCard.vue';

const props = defineProps<{ person: Person }>();
const page = usePage();
const sessions = useQuery({
    queryKey: ['people', () => props.person.username, 'sessions', page],
    placeholderData: keepPreviousData,
    queryFn: () =>
        readResponse(
            api.users[':username'].sessions.$get({
                param: { username: props.person.username },
                query: { page: String(page.value) },
            }),
        ),
});
</script>
<template>
    <QueryState v-slot="{ data }" :query="sessions">
        <EmptyState
            v-if="!data.total"
            title="No shared sessions"
            text="Finished sessions show up here once an exercise in them is shared."
        />
        <div v-else class="mx-auto grid max-w-2xl gap-4">
            <FeedCard v-for="session in data.rows" :key="session.id" :session="session" />
        </div>
        <Pager v-model="page" :pages="data.pages" />
    </QueryState>
</template>
