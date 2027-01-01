<script setup lang="ts">
import { computed, reactive } from 'vue';
import NumberField from '@/components/NumberField.vue';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useUnit } from '@/composables/useUnit.ts';
import { numberText } from '@/format.ts';
import { attempts } from '../../../../contracts/strength.ts';
import Calculator from './Calculator.vue';

const unit = useUnit();
const lifts = reactive([
    { name: 'Squat', goal: null as number | null },
    { name: 'Bench', goal: null as number | null },
    { name: 'Deadlift', goal: null as number | null },
]);
const plan = computed(() =>
    lifts.flatMap(({ name, goal }) =>
        goal ? { name, weights: attempts(goal, unit.value === 'lb' ? 5 : 2.5) } : [],
    ),
);
const total = computed(() => plan.value.reduce((sum, { weights }) => sum + (weights[2] ?? 0), 0));
</script>
<template>
    <Calculator title="Meet attempts">
        <template #result>
            <template v-if="plan.length">
                <Table class="text-base">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Lift</TableHead>
                            <TableHead v-for="name in ['1st', '2nd', '3rd']" :key="name">{{
                                name
                            }}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="lift in plan" :key="lift.name" class="text-left">
                            <TableCell>{{ lift.name }}</TableCell>
                            <TableCell
                                v-for="(weight, i) in lift.weights"
                                :key="i"
                                class="tabular-nums"
                                >{{ numberText(weight) }}</TableCell
                            >
                        </TableRow>
                    </TableBody>
                </Table>
                <p class="mt-4 text-2xl font-semibold tabular-nums">
                    {{ numberText(total) }} {{ unit }}
                </p>
                <p class="text-muted-foreground text-sm">total with every third attempt</p>
            </template>
            <p v-else class="text-muted-foreground">
                Enter what you want to lift on your third attempts.
            </p>
        </template>
        <NumberField
            v-for="lift in lifts"
            :key="lift.name"
            v-model="lift.goal"
            :label="lift.name"
            min="1"
            max="5000"
            step="any"
        />
        <p class="text-muted-foreground text-sm">
            The opener is 91% of the goal and the second attempt is 96%.
        </p>
    </Calculator>
</template>
