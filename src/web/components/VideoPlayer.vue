<script setup lang="ts">
import { Play } from '@lucide/vue';
import { ref } from 'vue';

defineProps<{ youtubeId: string; title: string }>();
const playing = ref(false);
</script>
<template>
    <!-- YouTube only loads once someone wants to watch. Without a referrer it refuses to play. -->
    <iframe
        v-if="playing"
        :src="`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&playsinline=1&rel=0`"
        :title="title"
        class="aspect-video w-full rounded-md"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="autoplay; fullscreen; picture-in-picture"
        allowfullscreen
    />
    <div v-else class="relative">
        <button
            type="button"
            class="group relative block w-full cursor-pointer overflow-hidden rounded-md bg-black"
            :aria-label="`Play ${title}`"
            @click="playing = true"
        >
            <img
                :src="`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`"
                alt=""
                loading="lazy"
                class="aspect-video w-full object-cover opacity-90 group-hover:opacity-100"
            />
            <span class="absolute inset-0 grid place-items-center">
                <span class="grid size-12 place-items-center rounded-full bg-black/70 text-white"
                    ><Play class="size-5 fill-current"
                /></span>
            </span>
        </button>
        <!-- Extra buttons would cover YouTube's own during playback. -->
        <slot />
    </div>
</template>
