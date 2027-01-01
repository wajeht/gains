<script setup lang="ts">
import { ChevronLeft } from '@lucide/vue';
import { useTitle } from '@vueuse/core';
import type { RouteLocationRaw } from 'vue-router';

const props = defineProps<{
    title: string;
    /** The page this one belongs to. */
    back?: { label: string; to: RouteLocationRaw };
}>();
useTitle(() => `${props.title} · Gains`);
</script>
<template>
    <header class="mb-5">
        <RouterLink
            v-if="back"
            :to="back.to"
            class="text-muted-foreground hover:text-foreground mb-2 -ml-1 inline-flex items-center gap-0.5 py-1 text-sm"
            ><ChevronLeft class="size-4" />{{ back.label }}</RouterLink
        >
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
                <h1 class="text-2xl font-semibold tracking-tight wrap-break-word">{{ title }}</h1>
                <div v-if="$slots.default" class="text-muted-foreground mt-1 text-sm"><slot /></div>
            </div>
            <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
                <slot name="actions" />
            </div>
        </div>
    </header>
</template>
