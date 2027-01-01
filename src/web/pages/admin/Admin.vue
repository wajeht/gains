<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { api, readResponse } from '@/api.ts';
import PageHeader from '@/components/PageHeader.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { numberText } from '@/format.ts';

const tabs = [
    { to: '/admin', label: 'Users' },
    { to: '/admin/sessions', label: 'Sessions' },
    { to: '/admin/videos', label: 'Videos' },
] as const;
const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => readResponse(api.admin.stats.$get()),
});
</script>
<template>
    <PageHeader title="Admin" :back="{ label: 'Settings', to: '/settings' }" />
    <dl class="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div v-for="(count, name) in stats" :key="name" class="rounded-lg border p-4">
            <dt class="text-muted-foreground text-sm capitalize">{{ name }}</dt>
            <dd class="text-2xl font-semibold tabular-nums">{{ numberText(count) }}</dd>
        </div>
    </dl>
    <SectionTabs label="Admin" :tabs="tabs" />
    <RouterView :key="$route.path" />
</template>
