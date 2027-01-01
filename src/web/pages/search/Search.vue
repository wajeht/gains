<script setup lang="ts">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { refDebounced } from '@vueuse/core';
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, readResponse } from '@/api.ts';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import PersonRow from '@/components/PersonRow.vue';
import QueryState from '@/components/QueryState.vue';
import { Input } from '@/components/ui/input';

const route = useRoute();
const router = useRouter();
const text = ref(typeof route.query.q === 'string' ? route.query.q : '');
const q = refDebounced(
    computed(() => text.value.trim()),
    250,
);
// Keeps the results when someone comes back to this page.
watch(q, (value) => void router.replace({ query: value ? { q: value } : {} }));

const results = useQuery({
    queryKey: ['search', q],
    enabled: () => !!q.value,
    placeholderData: keepPreviousData,
    queryFn: () => readResponse(api.search.$get({ query: { q: q.value } })),
});
const groups = computed(() => {
    const { data } = results;
    if (!data.value) return [];
    const { sessions, exercises, blocks } = data.value;
    return [
        { label: 'Sessions', path: '/sessions/', rows: sessions },
        { label: 'Exercises', path: '/exercises/', rows: exercises },
        { label: 'Blocks', path: '/blocks/', rows: blocks },
    ].filter((group) => group.rows.length);
});
</script>
<template>
    <PageHeader title="Search" />
    <Input
        v-model="text"
        type="search"
        autofocus
        maxlength="100"
        aria-label="Search"
        placeholder="People, sessions, exercises and blocks"
        class="mb-6 h-11"
    />
    <QueryState v-if="q" v-slot="{ data }" :query="results">
        <EmptyState
            v-if="!groups.length && !data.users.length"
            title="Nothing found"
            text="Try another word."
        />
        <div class="grid gap-8">
            <section v-if="data.users.length">
                <h2 class="mb-2 text-lg font-semibold">People</h2>
                <ul class="divide-y rounded-lg border">
                    <li v-for="person in data.users" :key="person.id" class="flex">
                        <PersonRow :person="person" />
                    </li>
                </ul>
            </section>
            <section v-for="group in groups" :key="group.path">
                <h2 class="mb-2 text-lg font-semibold">{{ group.label }}</h2>
                <ul class="divide-y rounded-lg border">
                    <li v-for="row in group.rows" :key="row.id">
                        <RouterLink
                            :to="group.path + row.id"
                            class="hover:bg-muted/50 block px-4 py-3 wrap-anywhere"
                            >{{ row.name }}</RouterLink
                        >
                    </li>
                </ul>
            </section>
        </div>
    </QueryState>
</template>
