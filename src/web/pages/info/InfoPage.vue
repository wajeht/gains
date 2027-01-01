<script setup lang="ts">
import PageHeader from '@/components/PageHeader.vue';

defineProps<{ title: string }>();
</script>
<template>
    <!-- These pages are mostly text, so the elements get their style from here. -->
    <article
        class="mx-auto max-w-2xl leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-4"
    >
        <PageHeader :title="title" />
        <slot />
    </article>
</template>
