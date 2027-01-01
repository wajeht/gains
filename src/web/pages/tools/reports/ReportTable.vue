<script setup lang="ts" generic="Row extends { exerciseId: number; name: string }">
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

defineProps<{
    title: string;
    text: string;
    empty: string;
    rows: readonly Row[];
    columns: Record<string, (row: Row) => string>;
}>();
</script>
<template>
    <section>
        <h2 class="text-lg font-semibold">{{ title }}</h2>
        <p class="text-muted-foreground mb-3 text-sm">{{ text }}</p>
        <p v-if="!rows.length" class="text-muted-foreground rounded-lg border p-4 text-sm">
            {{ empty }}
        </p>
        <div v-else class="rounded-lg border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Exercise</TableHead>
                        <TableHead v-for="(_, name) in columns" :key="name" class="text-right">{{
                            name
                        }}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="(row, i) in rows" :key="i">
                        <TableCell class="whitespace-normal"
                            ><RouterLink
                                :to="'/exercises/' + row.exerciseId"
                                class="underline-offset-4 hover:underline"
                                >{{ row.name }}</RouterLink
                            ></TableCell
                        >
                        <TableCell
                            v-for="(value, name) in columns"
                            :key="name"
                            class="text-right tabular-nums"
                            >{{ value(row) }}</TableCell
                        >
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    </section>
</template>
