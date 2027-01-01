<script setup lang="ts">
import PageHeader from '@/components/PageHeader.vue';
import UnitSwitch from '@/components/UnitSwitch.vue';

defineProps<{ title: string }>();
</script>
<template>
    <div class="mx-auto max-w-lg">
        <PageHeader :title="title" :back="{ label: 'Tools', to: '/tools' }">
            <template #actions><UnitSwitch /></template>
        </PageHeader>
        <output
            class="bg-muted/50 mb-6 grid min-h-32 place-content-center rounded-lg border p-6 text-center"
        >
            <slot name="result" />
        </output>
        <div class="grid gap-5"><slot /></div>
    </div>
</template>
