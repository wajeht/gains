<script setup lang="ts">
import { numberText } from '@/format.ts';
import type { LiftTotals } from '../../contracts/strength.ts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

defineProps<{ lifts: readonly LiftTotals[] }>();
</script>
<template>
    <div class="rounded-lg border">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Exercise</TableHead>
                    <TableHead class="text-right">Sets</TableHead>
                    <TableHead class="text-right">Reps</TableHead>
                    <TableHead class="text-right">Volume</TableHead>
                    <TableHead class="text-right">Best max</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow v-for="lift in lifts" :key="lift.exerciseId">
                    <TableCell class="whitespace-normal">
                        <RouterLink
                            :to="'/exercises/' + lift.exerciseId"
                            class="underline-offset-4 hover:underline"
                            >{{ lift.name }}</RouterLink
                        >
                    </TableCell>
                    <TableCell
                        v-for="(value, i) in [lift.sets, lift.reps, lift.volume, lift.max]"
                        :key="i"
                        class="text-right tabular-nums"
                        >{{ numberText(value) }}</TableCell
                    >
                </TableRow>
            </TableBody>
        </Table>
    </div>
</template>
