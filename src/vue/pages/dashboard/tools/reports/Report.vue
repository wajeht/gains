<script setup lang="ts">
import type { ReportRow } from '../../../../types.ts';
import { ref, onMounted, reactive } from 'vue';
import dayjs from 'dayjs';
import Backheader from '../../../../components/dashboard/headers/Backheader.vue';
import api from '@utils/fetch-with-style.ts';
import useAppStore from '../../../../store/app.store.ts';
import useUserStore from '../../../../store/user.store.ts';

const props = defineProps({
  report: String,
});

const appStore = useAppStore();
const userStore = useUserStore();

const weight = (value: number) => `${value} ${appStore.unitLabel}`;

interface ReportPage {
  title: string;
  description: string;
  empty: string;
  columns: [name: string, value: (row: ReportRow) => string | number][];
}

const REPORTS: Record<string, ReportPage> = {
  'average-intensity': {
    title: 'Average Intensity',
    description:
      'The average weight of your reps in the last 30 days, as a share of your best e1RM.',
    empty: 'No sets in the last 30 days!',
    columns: [
      ['Sets', (row) => row.sets],
      ['Average', (row) => weight(row.average_weight)],
      ['e1RM', (row) => weight(row.e1rm)],
      ['Intensity', (row) => `${row.intensity}%`],
    ],
  },
  'maxes-over-time': {
    title: 'Maxes Over Time',
    description: 'Lifts where your best e1RM of the last 30 days beats everything before it.',
    empty: 'No lifts have improved in the last 30 days!',
    columns: [
      ['Before', (row) => weight(row.previous)],
      ['Now', (row) => weight(row.current)],
      ['Gain', (row) => `+${weight(row.gain)}`],
    ],
  },
  'high-rpe': {
    title: 'Lifts with RPE 8 or Higher',
    description: 'Your hard sets of the last 30 days and the e1RM they point to.',
    empty: 'No sets with RPE 8 or higher in the last 30 days!',
    columns: [
      ['Set', (row) => `${row.reps} x ${weight(row.weight)}`],
      ['RPE', (row) => row.rpe],
      ['e1RM', (row) => weight(row.e1rm)],
      ['Date', (row) => dayjs(row.date).format('YYYY/MM/DD')],
    ],
  },
};

const { title, description, empty, columns } = REPORTS[props.report!];

const rows = ref<ReportRow[]>([]);
const alert = reactive({ type: '', msg: '' });

onMounted(async () => {
  appStore.loading = true;
  rows.value = (await getReport()) || [];
  appStore.loading = false;
});

async function getReport() {
  try {
    const res = await api.get(`/api/v1/reports/${props.report}/${userStore.user.id}`);
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    return json.data;
  } catch (e: any) {
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}
</script>

<template>
  <!-- header -->
  <Backheader />

  <div
    v-if="!appStore.loading"
    class="container px-3 animate__animated animate__fadeIn animate__faster"
  >
    <div class="my-3 d-flex flex-column gap-3">
      <!-- alert -->
      <div v-if="alert.type" :class="`alert-${alert.type}`" class="mb-0 alert">
        <span>{{ alert.msg }}</span>
      </div>

      <!-- report -->
      <div>
        <h5><i class="bi bi-table"></i> {{ title }}</h5>
        <p class="text-muted">{{ description }}</p>
        <div class="card">
          <div class="card-body p-0" style="overflow: auto">
            <table v-if="rows.length" class="table table-striped mb-0">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th v-for="[name] in columns" :key="name" scope="col" class="text-center">
                    {{ name }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.id ?? row.exercise_id">
                  <td>
                    <router-link
                      :to="`/dashboard/exercises/${row.exercise_id}`"
                      class="link-dark text-decoration-none"
                      >{{ row.name }}</router-link
                    >
                  </td>
                  <td v-for="[name, format] in columns" :key="name" class="text-center text-nowrap">
                    {{ format(row) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <div v-else class="text-muted text-center fw-light p-3">
              <small>{{ empty }}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
