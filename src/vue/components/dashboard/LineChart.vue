<script setup lang="ts">
import type { ChartData } from 'chart.js';
import { Line } from 'vue-chartjs';

defineProps<{ data: ChartData<'line', (number | null)[]> }>();

// The wrapper decides the size. It has to be positioned and hold nothing but the canvas.
const options = { maintainAspectRatio: false };
</script>

<template>
  <div
    class="position-relative w-100"
    style="aspect-ratio: 400 / 237; min-height: 0; max-height: 237px"
  >
    <Line :data="data" :options="options" />
  </div>
</template>
