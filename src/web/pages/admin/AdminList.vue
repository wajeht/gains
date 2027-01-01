<script setup lang="ts" generic="T">
import { keepPreviousData, useQuery } from '@tanstack/vue-query';
import { refDebounced } from '@vueuse/core';
import { ref, watch } from 'vue';
import type { Page } from '../../../contracts/page.ts';
import EmptyState from '@/components/EmptyState.vue';
import Pager from '@/components/Pager.vue';
import QueryState from '@/components/QueryState.vue';
import { Input } from '@/components/ui/input';
import { Table, TableBody } from '@/components/ui/table';
import type { AdminQuery } from '@/types.ts';

/** A table of the admin area that can be searched. */
const props = defineProps<{
    name: string;
    hint: string;
    load: (query: AdminQuery) => Promise<Page<T>>;
}>();
defineSlots<{ default: (props: { row: T }) => unknown; actions: () => unknown }>();

const text = ref('');
const q = refDebounced(text, 250);
const page = ref(1);
watch(q, () => (page.value = 1));
const list = useQuery({
    queryKey: ['admin', props.name, q, page],
    placeholderData: keepPreviousData,
    queryFn: () => props.load({ q: q.value, page: String(page.value) }),
});
</script>
<template>
    <div class="mb-4 flex gap-3">
        <Input
            v-model="text"
            type="search"
            maxlength="100"
            :aria-label="hint"
            :placeholder="hint"
        />
        <slot name="actions" />
    </div>
    <QueryState v-slot="{ data }" :query="list">
        <EmptyState v-if="!data.total" title="Nothing found" />
        <div v-else class="rounded-lg border">
            <Table>
                <TableBody>
                    <slot v-for="row in data.rows" :row="row" />
                </TableBody>
            </Table>
        </div>
        <Pager v-model="page" :pages="data.pages" />
    </QueryState>
</template>
