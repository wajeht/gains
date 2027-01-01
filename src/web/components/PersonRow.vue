<script setup lang="ts">
import { personName } from '@/format.ts';
import type { Person } from '@/types.ts';
import PersonAvatar from './PersonAvatar.vue';

defineProps<{ person: Person }>();
</script>
<template>
    <RouterLink
        :to="'/people/' + person.username"
        class="hover:bg-muted/50 flex min-w-0 flex-1 items-center gap-3 px-4 py-3"
    >
        <PersonAvatar :person="person" />
        <span class="min-w-0">
            <span class="block truncate font-medium">{{ personName(person) }}</span>
            <span class="text-muted-foreground block truncate text-sm">@{{ person.username }}</span>
        </span>
    </RouterLink>
</template>
