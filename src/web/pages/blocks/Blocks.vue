<script setup lang="ts">
import { Plus } from '@lucide/vue';
import { ref } from 'vue';
import EmptyState from '@/components/EmptyState.vue';
import PageHeader from '@/components/PageHeader.vue';
import QueryState from '@/components/QueryState.vue';
import SectionTabs from '@/components/SectionTabs.vue';
import { Button } from '@/components/ui/button';
import { useBlocks } from '@/composables/useLibrary.ts';
import { countText } from '@/format.ts';
import { trainingTabs } from '../sessions/tabs.ts';
import BlockDialog from './BlockDialog.vue';
import { blockDates } from './dates.ts';

const blocks = useBlocks();
const adding = ref(false);
</script>
<template>
    <PageHeader title="Blocks">
        <template #actions
            ><Button @click="adding = true"><Plus />New block</Button></template
        >
    </PageHeader>
    <SectionTabs label="Training" :tabs="trainingTabs" />
    <QueryState v-slot="{ data }" :query="blocks">
        <EmptyState
            v-if="!data.length"
            title="No blocks yet"
            text="A block groups the sessions you do toward one goal, such as a meet."
        >
            <Button @click="adding = true">Add a block</Button>
        </EmptyState>
        <ul v-else class="grid gap-3 sm:grid-cols-2">
            <li v-for="block in data" :key="block.id">
                <RouterLink
                    :to="'/blocks/' + block.id"
                    class="hover:bg-muted/50 block h-full rounded-lg border p-4"
                >
                    <h2 class="font-medium wrap-anywhere">{{ block.name }}</h2>
                    <p class="text-muted-foreground mt-1 text-sm">
                        {{ blockDates(block) }} · {{ countText(block.sessions, 'session') }}
                    </p>
                    <p v-if="block.description" class="mt-2 line-clamp-2 text-sm">
                        {{ block.description }}
                    </p>
                </RouterLink>
            </li>
        </ul>
    </QueryState>
    <BlockDialog v-model:open="adding" />
</template>
