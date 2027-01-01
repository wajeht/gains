<script setup lang="ts">
defineProps<{ title: string; text?: string }>();
</script>
<template>
    <section class="grid gap-4 border-t py-8 md:grid-cols-[14rem_1fr] md:gap-10">
        <div>
            <h2 class="font-semibold">{{ title }}</h2>
            <p v-if="text" class="text-muted-foreground mt-1 text-sm">{{ text }}</p>
        </div>
        <div class="grid max-w-lg min-w-0 content-start justify-items-start gap-4"><slot /></div>
    </section>
</template>
