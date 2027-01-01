<script setup lang="ts">
import { useTitle } from '@vueuse/core';
import community from '@/assets/community.webp';
import progress from '@/assets/progress.webp';
import reports from '@/assets/reports.webp';
import session from '@/assets/session.webp';
import { Button } from '@/components/ui/button';

useTitle('Gains, a training log for strength athletes');
const features = [
    {
        title: 'See whether it works',
        text: 'Every set gives an estimated max. Follow it per lift, see your volume per block and find out which lifts got stronger this month.',
        image: progress,
        alt: 'A chart of the estimated max of a bench press that goes up',
    },
    {
        title: 'Train with others',
        text: 'Share the exercises you choose, upload lifting videos to your own YouTube channel, and comment on what your friends are doing. Everything else stays private.',
        image: community,
        alt: 'A feed with finished sessions of two people',
    },
    {
        title: 'Load the right weight',
        text: 'Calculators find your max, your next working weight, the plates for the bar and your attempts at a meet. Reports show your records and how hard you train.',
        image: reports,
        alt: 'A table with the best set of every lift',
    },
] as const;
const phone = 'mx-auto w-full max-w-72 rounded-3xl border-4 border-neutral-800 shadow-xl';
</script>
<template>
    <section class="grid items-center gap-12 py-6 md:grid-cols-2 md:py-12">
        <div class="grid justify-items-start gap-6">
            <h1 class="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                Let’s make all kinds of gains
            </h1>
            <p class="text-muted-foreground text-lg text-pretty">
                Gains is a training log for strength athletes. Plan your blocks, log every set in
                seconds and know what to load next.
            </p>
            <div class="flex flex-wrap gap-3">
                <Button as-child size="lg" class="px-5"
                    ><RouterLink to="/login">Start training</RouterLink></Button
                >
                <Button as-child size="lg" variant="outline" class="px-5"
                    ><a href="https://github.com/wajeht/gains" target="_blank" rel="noreferrer"
                        >See the code</a
                    ></Button
                >
            </div>
            <p class="text-muted-foreground text-sm">Free and open source. No ads.</p>
        </div>
        <img
            :src="session"
            :class="phone"
            width="780"
            height="1688"
            alt="A bench session in progress with three sets"
        />
    </section>
    <section
        v-for="(feature, i) in features"
        :key="feature.title"
        class="grid items-center gap-10 border-t py-12 md:grid-cols-2"
    >
        <div :class="{ 'md:order-last': i % 2 === 0 }">
            <h2 class="text-3xl font-semibold tracking-tight text-balance">{{ feature.title }}</h2>
            <p class="text-muted-foreground mt-3 text-lg text-pretty">{{ feature.text }}</p>
        </div>
        <img
            :src="feature.image"
            :class="phone"
            width="780"
            height="1688"
            loading="lazy"
            :alt="feature.alt"
        />
    </section>
</template>
