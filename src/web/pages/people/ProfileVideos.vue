<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import VideoPlayer from '@/components/VideoPlayer.vue';
import { usePage } from '@/composables/usePage.ts';
import { dateText } from '@/format.ts';
import type { Person } from '@/types.ts';

const props = defineProps<{ person: Person }>();
const page = usePage();
const videos = useQuery({
    queryKey: ['videos', () => props.person.id, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
        readResponse(
            api.videos.$get({
                query: { userId: String(props.person.id), page: String(page.value) },
            }),
        ),
});
</script>
<template>
    <QueryState v-slot="{ data }" :query="videos">
        <EmptyState v-if="!data.total" title="No videos yet" />
        <ul v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <li v-for="video in data.rows" :key="video.id">
                <VideoPlayer :youtube-id="video.youtubeId" :title="video.exercise" />
                <RouterLink
                    :to="'/sessions/' + video.sessionId"
                    class="mt-2 block font-medium underline-offset-4 hover:underline"
                    >{{ video.exercise }}</RouterLink
                >
                <p class="text-muted-foreground text-sm">{{ dateText(video.startedAt) }}</p>
            </li>
        </ul>
        <Pager v-model="page" :pages="data.pages" />
    </QueryState>
</template>
