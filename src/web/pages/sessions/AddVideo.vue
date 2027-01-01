<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query';
import { Video } from '@lucide/vue';
import { ref, useTemplateRef } from 'vue';
import { useRoute } from 'vue-router';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAccount } from '@/composables/useAccount.ts';
import { videoLimit } from '../../../contracts/videos.ts';
import { uploadVideo } from './upload.ts';

const props = defineProps<{ logId: number }>();
const account = useAccount();
const cache = useQueryClient();
const route = useRoute();
const input = useTemplateRef('input');
const percent = ref<number>();

async function upload() {
    const file = input.value?.files?.[0];
    if (!file || !input.value) return;
    input.value.value = '';
    if (file.size > videoLimit) {
        toast.error('This video is too large. Choose one under 95 MB.');
        return;
    }
    percent.value = 0;
    try {
        await uploadVideo(props.logId, file, (value) => (percent.value = value));
        toast.success('Video uploaded. YouTube may need a few minutes to process it.');
    } catch (error) {
        toast.error(error instanceof Error ? error.message : String(error));
    } finally {
        // A failed upload can mean that YouTube is no longer connected.
        await cache.invalidateQueries();
        percent.value = undefined;
    }
}
</script>
<template>
    <Button v-if="account && !account.youtubeConnected" as-child variant="outline">
        <a :href="`/api/auth/youtube?next=${encodeURIComponent(route.fullPath)}`"
            ><Video />Connect YouTube to add videos</a
        >
    </Button>
    <div v-else-if="percent !== undefined" class="grid flex-1 gap-2" role="status">
        <Progress :model-value="percent" aria-label="Upload" />
        <p class="text-muted-foreground text-sm">
            {{ percent < 100 ? `Uploading, ${percent}%` : 'Finishing on YouTube' }}
        </p>
    </div>
    <Button v-else variant="outline" @click="input?.click()"><Video />Add video</Button>
    <input
        ref="input"
        type="file"
        accept="video/*"
        class="hidden"
        aria-label="Video"
        @change="upload"
    />
</template>
