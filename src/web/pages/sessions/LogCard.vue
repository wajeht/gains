<script setup lang="ts">
import { Globe, Lock, NotebookPen, Trash2, X } from '@lucide/vue';
import { ref } from 'vue';
import { api } from '@/api.ts';
import ActionMenu from '@/components/ActionMenu.vue';
import SetTable from '@/components/SetTable.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import VideoPlayer from '@/components/VideoPlayer.vue';
import { useConfirm } from '@/composables/useConfirm.ts';
import { useSave } from '@/composables/useSave.ts';
import type { Log, WorkoutSet } from '@/types.ts';
import AddSet from './AddSet.vue';
import AddVideo from './AddVideo.vue';
import LogDialog from './LogDialog.vue';
import SetDialog from './SetDialog.vue';

const props = defineProps<{ log: Log; isOwner: boolean }>();
const confirm = useConfirm();
const { save } = useSave();
const editing = ref(false);
const setOpen = ref(false);
const editedSet = ref<WorkoutSet>();

function editSet(set: WorkoutSet) {
    editedSet.value = set;
    setOpen.value = true;
}

async function changePrivacy() {
    await save(
        () =>
            api.logs[':id'].$patch({
                param: { id: String(props.log.id) },
                json: { private: !props.log.private },
            }),
        props.log.private ? 'Shared with everyone' : 'Only you can see this now',
    );
}

async function removeLog() {
    const confirmed = await confirm({
        title: `Delete ${props.log.exercise.name}?`,
        message: 'This deletes its sets, notes and videos from this session.',
        action: 'Delete exercise',
    });
    if (!confirmed) return;
    await save(
        () => api.logs[':id'].$delete({ param: { id: String(props.log.id) } }),
        'Exercise deleted',
    );
}

async function removeVideo(id: number) {
    const confirmed = await confirm({
        title: 'Remove this video?',
        message: 'It disappears from Gains but stays on your YouTube channel.',
        action: 'Remove video',
    });
    if (!confirmed) return;
    await save(() => api.videos[':id'].$delete({ param: { id: String(id) } }), 'Video removed');
}
</script>
<template>
    <section class="rounded-lg border p-4" :aria-label="log.exercise.name">
        <div class="mb-2 flex items-start justify-between gap-2">
            <div class="grid gap-1.5">
                <h2 class="flex items-center gap-2 font-semibold wrap-anywhere">
                    <RouterLink
                        v-if="isOwner"
                        :to="'/exercises/' + log.exercise.id"
                        class="underline-offset-4 hover:underline"
                        >{{ log.exercise.name }}</RouterLink
                    ><template v-else>{{ log.exercise.name }}</template>
                </h2>
                <div class="flex flex-wrap gap-1 empty:hidden">
                    <Badge v-if="isOwner && !log.private" variant="outline"><Globe />Shared</Badge>
                    <Badge v-for="tag in log.tags" :key="tag.id" variant="secondary">{{
                        tag.name
                    }}</Badge>
                </div>
            </div>
            <ActionMenu v-if="isOwner" :label="`${log.exercise.name} actions`">
                <DropdownMenuItem @select="editing = true"
                    ><NotebookPen />Notes and tags</DropdownMenuItem
                >
                <DropdownMenuItem @select="changePrivacy"
                    ><Globe v-if="log.private" /><Lock v-else />{{
                        log.private ? 'Share with everyone' : 'Make private'
                    }}</DropdownMenuItem
                >
                <DropdownMenuItem variant="destructive" @select="removeLog"
                    ><Trash2 />Delete</DropdownMenuItem
                >
            </ActionMenu>
        </div>
        <p v-if="log.notes" class="text-muted-foreground mb-2 text-sm whitespace-pre-line">
            {{ log.notes }}
        </p>
        <SetTable v-if="log.sets.length" :sets="log.sets" :editable="isOwner" @edit="editSet" />
        <p v-else-if="!isOwner" class="text-muted-foreground text-sm">No sets.</p>
        <div v-if="log.videos.length" class="mt-3 grid gap-3 sm:grid-cols-2">
            <VideoPlayer
                v-for="video in log.videos"
                :key="video.id"
                :youtube-id="video.youtubeId"
                :title="log.exercise.name"
            >
                <Button
                    v-if="isOwner"
                    size="icon-sm"
                    variant="secondary"
                    class="absolute top-2 right-2"
                    aria-label="Remove video"
                    @click="removeVideo(video.id)"
                    ><X
                /></Button>
            </VideoPlayer>
        </div>
        <div v-if="isOwner" class="mt-4 grid gap-4">
            <AddSet :log="log" />
            <div class="flex"><AddVideo :log-id="log.id" /></div>
        </div>
        <LogDialog v-model:open="editing" :log="log" />
        <SetDialog v-model:open="setOpen" :set="editedSet" />
    </section>
</template>
