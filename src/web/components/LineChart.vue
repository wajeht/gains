<script setup lang="ts">
import { VisAxis, VisLine, VisScatter, VisXYContainer } from '@unovis/vue';
import { computed, h, render } from 'vue';
import { ChartContainer, ChartCrosshair, ChartTooltip } from '@/components/ui/chart';
import { dateText, numberText } from '@/format.ts';

interface Point {
    time: number;
    value: number;
}

const props = defineProps<{ label: string; points: readonly Point[] }>();
const config = computed(() => ({ value: { label: props.label, color: 'var(--chart-1)' } }));
const latest = computed(() => props.points.at(-1));
const summary = computed(() =>
    latest.value
        ? `${props.label} over time, ${numberText(latest.value.value)} on ${dateText(latest.value.time)}`
        : props.label,
);

// Unovis wants the tooltip as text, so Vue renders it into an element first.
function tooltip({ time, value }: Point) {
    const element = document.createElement('div');
    render(
        h('div', { class: 'bg-popover rounded-md border px-3 py-2 text-xs shadow-md' }, [
            h('p', { class: 'text-foreground font-medium tabular-nums' }, numberText(value)),
            h('p', { class: 'text-muted-foreground' }, dateText(time)),
        ]),
        element,
    );
    return element.innerHTML;
}
</script>
<template>
    <div role="img" :aria-label="summary">
        <ChartContainer :config="config" class="aspect-auto h-56" cursor>
            <VisXYContainer :data="[...points]" :margin="{ left: 4, right: 12, top: 8 }">
                <VisLine
                    :x="(point: Point) => point.time"
                    :y="(point: Point) => point.value"
                    color="var(--chart-1)"
                    :line-width="2"
                    curve-type="linear"
                />
                <VisScatter
                    :x="(point: Point) => point.time"
                    :y="(point: Point) => point.value"
                    color="var(--chart-1)"
                    stroke-color="var(--background)"
                    :stroke-width="2"
                    :size="8"
                />
                <VisAxis
                    type="x"
                    :num-ticks="4"
                    :tick-format="(time: number) => dateText(time)"
                    :grid-line="false"
                    :domain-line="false"
                    :tick-line="false"
                />
                <VisAxis
                    type="y"
                    :num-ticks="4"
                    :tick-format="(value: number) => numberText(value)"
                    :domain-line="false"
                    :tick-line="false"
                />
                <ChartTooltip />
                <ChartCrosshair color="var(--chart-1)" :template="tooltip" />
            </VisXYContainer>
        </ChartContainer>
    </div>
</template>
