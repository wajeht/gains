<script setup lang="ts">
import {
    Calculator,
    ChartLine,
    ChevronRight,
    Disc3,
    Dumbbell,
    KeyRound,
    Moon,
    Scale,
    Trophy,
    Utensils,
} from '@lucide/vue';
import PageHeader from '@/components/PageHeader.vue';

const groups = [
    {
        title: 'Calculators',
        tools: [
            {
                to: '/tools/one-rep-max',
                icon: Calculator,
                name: 'One-rep max',
                text: 'Estimate your max from any set.',
            },
            {
                to: '/tools/working-weight',
                icon: Dumbbell,
                name: 'Working weight',
                text: 'Find the weight for your next set by RPE.',
            },
            {
                to: '/tools/plates',
                icon: Disc3,
                name: 'Plates',
                text: 'See what to load on each side of the bar.',
            },
            {
                to: '/tools/attempts',
                icon: Trophy,
                name: 'Meet attempts',
                text: 'Plan your opener, second and third.',
            },
        ],
    },
    {
        title: 'Your data',
        tools: [
            {
                to: '/tools/reports',
                icon: ChartLine,
                name: 'Reports',
                text: 'Records, progress, intensity and hard sets.',
            },
            {
                to: '/tools/weight',
                icon: Scale,
                name: 'Body weight',
                text: 'Weigh in and follow the trend.',
            },
            {
                to: '/tools/calories',
                icon: Utensils,
                name: 'Calories',
                text: 'Keep track of what you eat.',
            },
            {
                to: '/tools/recovery',
                icon: Moon,
                name: 'Recovery',
                text: 'Compare sleep and stress with your training.',
            },
            {
                to: '/tools/access-codes',
                icon: KeyRound,
                name: 'Access codes',
                text: 'Keep the door and locker codes of your gyms.',
            },
        ],
    },
];
</script>
<template>
    <PageHeader title="Tools" />
    <div class="grid gap-8">
        <section v-for="group in groups" :key="group.title">
            <h2 class="mb-3 text-lg font-semibold">{{ group.title }}</h2>
            <ul class="divide-y rounded-lg border">
                <li v-for="tool in group.tools" :key="tool.to">
                    <RouterLink
                        :to="tool.to"
                        class="hover:bg-muted/50 flex items-center gap-4 px-4 py-3"
                    >
                        <component :is="tool.icon" class="text-muted-foreground size-5 shrink-0" />
                        <span class="flex-1">
                            <span class="block font-medium">{{ tool.name }}</span>
                            <span class="text-muted-foreground block text-sm">{{ tool.text }}</span>
                        </span>
                        <ChevronRight class="text-muted-foreground size-4 shrink-0" />
                    </RouterLink>
                </li>
            </ul>
        </section>
    </div>
</template>
