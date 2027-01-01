<script setup lang="ts">
import { MessageCircle } from '@lucide/vue';
import { computed } from 'vue';
import PersonAvatar from '@/components/PersonAvatar.vue';
import { Badge } from '@/components/ui/badge';
import VideoPlayer from '@/components/VideoPlayer.vue';
import { countText, dateTimeText, durationText, numberText, personName } from '@/format.ts';
import type { FeedSession } from '@/types.ts';

const props = defineProps<{ session: FeedSession }>();
const link = computed(() => '/sessions/' + props.session.id);
const videos = computed(() =>
    props.session.logs.flatMap((log) =>
        log.videos.map((video) => ({ ...video, exercise: log.exercise.name })),
    ),
);

function setText(sets: FeedSession['logs'][number]['sets']) {
    return sets.map(({ weight, reps }) => `${numberText(weight)} × ${reps}`).join(', ');
}
</script>
<template>
    <article class="rounded-lg border p-4">
        <div class="mb-3 flex items-center gap-3">
            <RouterLink :to="'/people/' + session.user.username" aria-hidden="true" tabindex="-1"
                ><PersonAvatar :person="session.user"
            /></RouterLink>
            <div class="min-w-0 flex-1">
                <RouterLink
                    :to="'/people/' + session.user.username"
                    class="font-medium underline-offset-4 hover:underline"
                    >{{ personName(session.user) }}</RouterLink
                >
                <p class="text-muted-foreground text-sm">
                    {{ dateTimeText(session.startedAt)
                    }}<template v-if="session.endedAt">
                        · {{ durationText(session.endedAt - session.startedAt) }}</template
                    >
                </p>
            </div>
            <Badge v-if="session.rpe" variant="secondary">RPE {{ session.rpe }}</Badge>
        </div>
        <h2 class="text-lg font-semibold wrap-anywhere">
            <RouterLink :to="link" class="underline-offset-4 hover:underline">{{
                session.name
            }}</RouterLink>
        </h2>
        <p v-if="session.notes" class="mt-1 line-clamp-3 text-sm whitespace-pre-line">
            {{ session.notes }}
        </p>
        <dl class="mt-3 grid gap-2 text-sm">
            <div v-for="log in session.logs" :key="log.id">
                <dt class="font-medium">{{ log.exercise.name }}</dt>
                <dd class="text-muted-foreground tabular-nums">{{ setText(log.sets) }}</dd>
            </div>
        </dl>
        <div v-if="videos.length" class="mt-4 grid gap-3 sm:grid-cols-2">
            <VideoPlayer
                v-for="video in videos"
                :key="video.id"
                :youtube-id="video.youtubeId"
                :title="video.exercise"
            />
        </div>
        <RouterLink
            :to="link + '#comments'"
            class="text-muted-foreground hover:text-foreground mt-4 inline-flex items-center gap-1.5 text-sm"
            ><MessageCircle class="size-4" />{{
                session.comments ? countText(session.comments, 'comment') : 'Comment'
            }}</RouterLink
        >
    </article>
</template>
