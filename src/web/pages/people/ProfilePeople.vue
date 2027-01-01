<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import PersonRow from '@/components/PersonRow.vue';
import QueryState from '@/components/QueryState.vue';
import type { Person } from '@/types.ts';

const props = defineProps<{ person: Person; list: 'followers' | 'following' }>();
const people = useQuery({
    queryKey: ['people', () => props.person.username, props.list],
    queryFn: () =>
        readResponse(
            api.users[':username'][props.list].$get({
                param: { username: props.person.username },
            }),
        ),
});
</script>
<template>
    <QueryState v-slot="{ data }" :query="people">
        <EmptyState
            v-if="!data.length"
            :title="list === 'followers' ? 'No followers yet' : 'Not following anyone yet'"
        />
        <ul v-else class="divide-y rounded-lg border">
            <li v-for="other in data" :key="other.id" class="flex">
                <PersonRow :person="other" />
            </li>
        </ul>
    </QueryState>
</template>
