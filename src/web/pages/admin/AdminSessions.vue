<script setup lang="ts">
import { api, readResponse } from '@/api.ts';
import { Badge } from '@/components/ui/badge';
import { TableCell, TableRow } from '@/components/ui/table';
import { countText, dateTimeText } from '@/format.ts';
import type { AdminQuery } from '@/types.ts';
import AdminList from './AdminList.vue';

function load(query: AdminQuery) {
    return readResponse(api.admin.sessions.$get({ query }));
}
</script>
<template>
    <AdminList v-slot="{ row }" name="sessions" hint="Session or username" :load="load">
        <TableRow>
            <TableCell class="whitespace-normal">
                <p class="font-medium wrap-anywhere">
                    {{ row.name }} <Badge v-if="!row.endedAt" class="ml-1">In progress</Badge>
                </p>
                <RouterLink
                    :to="'/people/' + row.username"
                    class="text-muted-foreground underline-offset-4 hover:underline"
                    >@{{ row.username }}</RouterLink
                >
            </TableCell>
            <TableCell class="text-muted-foreground max-sm:hidden"
                >{{ countText(row.logs, 'exercise') }},
                {{ countText(row.videos, 'video') }}</TableCell
            >
            <TableCell class="text-muted-foreground text-right">{{
                dateTimeText(row.startedAt)
            }}</TableCell>
        </TableRow>
    </AdminList>
</template>
