<script setup lang="ts">
import { useInfiniteQuery, useQuery } from '@tanstack/vue-query';
import { SendHorizontal } from '@lucide/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { api, readResponse } from '@/api.ts';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSave } from '@/composables/useSave.ts';
import { dateTimeText, personName } from '@/format.ts';
import { queryClient } from '@/queries.ts';

const props = defineProps<{ username: string }>();
const param = { username: props.username };
const { save, busy } = useSave();
const body = ref('');

const person = useQuery({
    queryKey: ['people', props.username],
    queryFn: () => readResponse(api.users[':username'].$get({ param })),
});
const pages = useInfiniteQuery({
    queryKey: ['messages', props.username],
    refetchInterval: 5000,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
        readResponse(api.messages[':username'].$get({ param, query: { page: String(pageParam) } })),
    getNextPageParam: ({ pages }, _all, page) => (page < pages ? page + 1 : undefined),
});
const messages = computed(
    () => pages.data.value?.pages.flatMap((page) => page.rows).toReversed() ?? [],
);

/** The address of this page names the other person, so their ID tells whose message it is. */
function isMine(senderId: number) {
    return senderId !== person.data.value?.id;
}

// Runs when a message arrives, but not when earlier ones get loaded.
watch(
    () => messages.value.at(-1)?.id,
    async (id) => {
        if (!id) return;
        await nextTick();
        scrollTo({ top: document.body.scrollHeight });
        if (!messages.value.some(({ readAt, senderId }) => !readAt && !isMine(senderId))) return;
        await readResponse(api.messages[':username'].read.$put({ param }));
        await queryClient.invalidateQueries({ queryKey: ['messages'] });
    },
    { immediate: true },
);

async function send() {
    const sent = await save(() =>
        api.messages[':username'].$post({ param, json: { body: body.value } }),
    );
    if (sent) body.value = '';
}
</script>
<template>
    <QueryState v-slot="{ data }" :query="person">
        <PageHeader :title="personName(data)" :back="{ label: 'Messages', to: '/messages' }">
            <RouterLink :to="'/people/' + data.username" class="underline-offset-4 hover:underline"
                >@{{ data.username }}</RouterLink
            >
        </PageHeader>
        <div class="text-center">
            <Button
                v-if="pages.hasNextPage.value"
                variant="outline"
                :disabled="pages.isFetchingNextPage.value"
                @click="pages.fetchNextPage()"
                >Show earlier messages</Button
            >
        </div>
        <ol class="my-4 grid gap-2" aria-label="Messages">
            <li
                v-for="message in messages"
                :key="message.id"
                class="max-w-[80%] rounded-2xl px-4 py-2"
                :class="
                    isMine(message.senderId)
                        ? 'bg-primary text-primary-foreground justify-self-end'
                        : 'bg-muted justify-self-start'
                "
            >
                <p class="wrap-anywhere whitespace-pre-line">{{ message.body }}</p>
                <p class="mt-0.5 text-xs opacity-70">{{ dateTimeText(message.createdAt) }}</p>
            </li>
        </ol>
        <form
            class="bg-background sticky bottom-[calc(3.6rem+env(safe-area-inset-bottom))] flex gap-2 py-3 md:bottom-0"
            @submit.prevent="send"
        >
            <Input
                v-model="body"
                required
                maxlength="2000"
                autocomplete="off"
                aria-label="Message"
                placeholder="Write a message"
            />
            <Button type="submit" size="icon" aria-label="Send" :disabled="busy"
                ><SendHorizontal
            /></Button>
        </form>
    </QueryState>
</template>
