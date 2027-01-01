<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { Trash2 } from '@lucide/vue';
import { ref } from 'vue';
import { api, readResponse } from '@/api.ts';
import PersonAvatar from '@/components/PersonAvatar.vue';
import QueryState from '@/components/QueryState.vue';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAccount } from '@/composables/useAccount.ts';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import { dateTimeText, personName } from '@/format.ts';

const props = defineProps<{ sessionId: string; isOwner: boolean }>();
const account = useAccount();
const confirm = useConfirm();
const { save, busy } = useSave();
const body = ref('');
const comments = useQuery({
    queryKey: ['sessions', props.sessionId, 'comments'],
    queryFn: () =>
        readResponse(api.sessions[':id'].comments.$get({ param: { id: props.sessionId } })),
});

async function addComment() {
    const added = await save(() =>
        api.sessions[':id'].comments.$post({
            param: { id: props.sessionId },
            json: { body: body.value },
        }),
    );
    if (added) body.value = '';
}

async function removeComment(id: number) {
    const confirmed = await confirm({
        title: 'Delete this comment?',
        message: 'It will be gone for everyone.',
        action: 'Delete comment',
    });
    if (!confirmed) return;
    await save(() => api.comments[':id'].$delete({ param: { id: String(id) } }), 'Comment deleted');
}
</script>
<template>
    <section id="comments" class="mt-10">
        <h2 class="mb-4 text-lg font-semibold">Comments</h2>
        <QueryState v-slot="{ data }" :query="comments">
            <ul class="mb-4 grid gap-4 empty:hidden">
                <li v-for="comment in data" :key="comment.id" class="flex gap-3">
                    <PersonAvatar :person="comment.user" />
                    <div class="min-w-0 flex-1">
                        <p class="text-sm">
                            <RouterLink
                                :to="'/people/' + comment.user.username"
                                class="font-medium underline-offset-4 hover:underline"
                                >{{ personName(comment.user) }}</RouterLink
                            >
                            <span class="text-muted-foreground ml-2">{{
                                dateTimeText(comment.createdAt)
                            }}</span>
                        </p>
                        <p class="wrap-anywhere whitespace-pre-line">{{ comment.body }}</p>
                    </div>
                    <Button
                        v-if="isOwner || comment.user.id === account?.id"
                        variant="ghost"
                        size="icon"
                        aria-label="Delete comment"
                        @click="removeComment(comment.id)"
                        ><Trash2
                    /></Button>
                </li>
            </ul>
        </QueryState>
        <form class="grid justify-items-end gap-2" @submit.prevent="addComment">
            <Textarea
                v-model="body"
                required
                maxlength="1000"
                aria-label="Comment"
                placeholder="Write a comment"
            />
            <Button type="submit" :disabled="busy">Comment</Button>
        </form>
    </section>
</template>
