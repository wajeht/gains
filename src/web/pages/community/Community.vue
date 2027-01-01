<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { Search } from '@lucide/vue';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { Button } from '@/components/ui/button';
import { usePage } from '@/composables/usePage.ts';
import FeedCard from './FeedCard.vue';

const props = defineProps<{ people: 'everyone' | 'following' }>();
const tabs = [
    { to: '/community', label: 'Everyone' },
    { to: '/community/following', label: 'Following' },
] as const;
const page = usePage();
const feed = useQuery({
    queryKey: ['feed', props.people, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
        readResponse(api.feed.$get({ query: { people: props.people, page: String(page.value) } })),
});
</script>
<template>
    <PageHeader title="Community">
        <template #actions>
            <Button as-child variant="outline"
                ><RouterLink to="/search"><Search />Find people</RouterLink></Button
            >
        </template>
    </PageHeader>
    <SectionTabs label="Community" :tabs="tabs" />
    <QueryState v-slot="{ data }" :query="feed">
        <EmptyState
            v-if="!data.total"
            title="Nothing here yet"
            :text="
                people === 'following'
                    ? 'Follow people to see the sessions they share.'
                    : 'Sessions show up here once someone shares an exercise and finishes.'
            "
        />
        <div v-else class="mx-auto grid max-w-2xl gap-4">
            <FeedCard v-for="session in data.rows" :key="session.id" :session="session" />
        </div>
        <Pager v-model="page" :pages="data.pages" />
    </QueryState>
</template>
