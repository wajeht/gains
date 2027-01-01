<script setup lang="ts">
import { api, readResponse } from '@/api.ts';
import { TableCell, TableRow } from '@/components/ui/table';
import { dateTimeText } from '@/format.ts';
import type { AdminQuery } from '@/types.ts';
import AdminList from './AdminList.vue';

function load(query: AdminQuery) {
    return readResponse(api.admin.videos.$get({ query }));
}
</script>
<template>
    <AdminList v-slot="{ row }" name="videos" hint="Exercise or username" :load="load">
        <TableRow>
            <TableCell class="whitespace-normal">
                <a
                    :href="'https://youtu.be/' + row.youtubeId"
                    target="_blank"
                    rel="noreferrer"
                    class="font-medium underline-offset-4 hover:underline"
                    >{{ row.exercise }}</a
                >
                <RouterLink
                    :to="'/people/' + row.username"
                    class="text-muted-foreground block underline-offset-4 hover:underline"
                    >@{{ row.username }}</RouterLink
                >
            </TableCell>
            <TableCell class="text-muted-foreground">{{
                row.private ? 'Private' : 'Shared'
            }}</TableCell>
            <TableCell class="text-muted-foreground text-right">{{
                dateTimeText(row.createdAt)
            }}</TableCell>
        </TableRow>
    </AdminList>
</template>
