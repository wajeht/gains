<script setup lang="ts">
import { numberText } from '@/format.ts';
import type { WorkoutSet } from '@/types.ts';
import { oneRepMax } from '../../contracts/strength.ts';

defineProps<{ sets: readonly WorkoutSet[]; editable?: boolean }>();
defineEmits<{ edit: [set: WorkoutSet] }>();
</script>
<template>
    <ol class="divide-y text-sm">
        <li v-for="(set, i) in sets" :key="set.id">
            <component
                :is="editable ? 'button' : 'div'"
                class="grid w-full grid-cols-[1.5rem_1fr_auto_auto] items-baseline gap-3 py-2 text-left tabular-nums"
                :class="{ 'hover:bg-muted/50 cursor-pointer': editable }"
                :aria-label="editable ? `Edit set ${i + 1}` : undefined"
                @click="editable && $emit('edit', set)"
            >
                <span class="text-muted-foreground">{{ i + 1 }}</span>
                <span>
                    <span class="font-medium">{{ numberText(set.weight) }} × {{ set.reps }}</span>
                    <span v-if="set.notes" class="text-muted-foreground block text-xs">{{
                        set.notes
                    }}</span>
                </span>
                <span class="text-muted-foreground w-14 text-right">{{
                    set.rpe ? `RPE ${set.rpe}` : ''
                }}</span>
                <span class="text-muted-foreground w-18 text-right"
                    >Max {{ numberText(oneRepMax(set)) }}</span
                >
            </component>
        </li>
    </ol>
</template>
