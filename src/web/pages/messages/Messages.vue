<script setup lang="ts">
import { Search } from '@lucide/vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import PersonAvatar from '@/components/PersonAvatar.vue';
import QueryState from '@/components/QueryState.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/composables/useMessages.ts';
import { dateTimeText, personName } from '@/format.ts';

const messages = useMessages();
</script>
<template>
    <PageHeader title="Messages">
        <template #actions>
            <Button as-child variant="outline"
                ><RouterLink to="/search"><Search />Find people</RouterLink></Button
            >
        </template>
    </PageHeader>
    <QueryState v-slot="{ data }" :query="messages">
        <EmptyState
            v-if="!data.conversations.length"
            title="No messages yet"
            text="Open someone’s profile to write to them."
        />
        <ul v-else class="divide-y rounded-lg border">
            <li
                v-for="{ user, unread, body, senderId, createdAt } in data.conversations"
                :key="user.id"
            >
                <RouterLink
                    :to="'/messages/' + user.username"
                    class="hover:bg-muted/50 flex items-center gap-3 p-4"
                >
                    <PersonAvatar :person="user" />
                    <span class="min-w-0 flex-1">
                        <span class="flex items-baseline justify-between gap-3">
                            <span class="truncate font-medium">{{ personName(user) }}</span>
                            <span class="text-muted-foreground shrink-0 text-xs">{{
                                dateTimeText(createdAt)
                            }}</span>
                        </span>
                        <span class="text-muted-foreground block truncate text-sm"
                            ><template v-if="senderId !== user.id">You: </template>{{ body }}</span
                        >
                    </span>
                    <Badge v-if="unread" :aria-label="`${unread} unread`">{{ unread }}</Badge>
                </RouterLink>
            </li>
        </ul>
    </QueryState>
</template>
