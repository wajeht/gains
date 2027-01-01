<script setup lang="ts">
import type { BlockDetails } from '../../types.ts';
import Backheader from '../../components/dashboard/headers/Backheader.vue';
import api from '@utils/fetch-with-style.ts';
import useAppStore from '../../store/app.store.ts';
import dayjs from 'dayjs';

import { ref, onMounted, reactive } from 'vue';

const props = defineProps({
  block_id: Number,
});

const alert = reactive({
  type: '',
  msg: '',
});

const block = ref<BlockDetails | null>(null);

const appStore = useAppStore();

onMounted(async () => {
  appStore.loading = true;
  block.value = await getBlock();
  appStore.loading = false;
});

async function getBlock() {
  try {
    const res = await api.get(`/api/v1/blocks/${props.block_id}`);
    const json = await res.json();
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    return json.data[0];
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

      <template v-if="block">
        <!-- block -->
        <div>
          <h5><i class="bi bi-bricks"></i> {{ block.name }}</h5>
          <div class="card">
            <div class="card-body">
              <p v-if="block.description" class="card-text">{{ block.description }}</p>
              <small class="text-muted">
                <i class="bi bi-calendar-check me-1"></i
                >{{ dayjs(block.start_date).format('YYYY/MM/DD') }}
                <span v-if="block.end_date"
                  >- {{ dayjs(block.end_date).format('YYYY/MM/DD') }}</span
                >
              </small>
            </div>
          </div>
        </div>

        <!-- lifts -->
        <div>
          <h5><font-awesome-icon icon="fa-dumbbell" /> Lifts</h5>
          <div class="card">
            <div class="card-body p-0" style="overflow: auto">
              <table v-if="block.exercises.length" class="table table-striped mb-0">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col" class="text-center">Sets</th>
                    <th scope="col" class="text-center">Reps</th>
                    <th scope="col" class="text-center">Volume</th>
                    <th scope="col" class="text-center">e1RM</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="e in block.exercises" :key="e.exercise_id">
                    <td>
                      <router-link
                        :to="`/dashboard/exercises/${e.exercise_id}`"
                        class="link-dark text-decoration-none"
                        >{{ e.name }}</router-link
                      >
                    </td>
                    <td class="text-center">{{ e.sets }}</td>
                    <td class="text-center">{{ e.reps }}</td>
                    <td class="text-center text-nowrap">
                      {{ e.volume.toLocaleString() }} {{ appStore.unitLabel }}
                    </td>
                    <td class="text-center text-nowrap">{{ e.e1rm }} {{ appStore.unitLabel }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="text-muted text-center fw-light p-3">
                <small>No lifts in this block yet!</small>
              </div>
            </div>
          </div>
        </div>

        <!-- sessions -->
        <div>
          <h5><i class="bi bi-journal-text"></i> Sessions</h5>
          <div v-if="block.sessions.length" class="list-group">
            <router-link
              v-for="session in block.sessions"
              :key="session.id"
              :to="`/dashboard/sessions/${session.id}`"
              class="list-group-item list-group-item-action d-flex justify-content-between py-3"
            >
              <h6 class="mb-0">{{ session.name }}</h6>
              <small class="opacity-50">{{ dayjs(session.start_date).format('YYYY/MM/DD') }}</small>
            </router-link>
          </div>
          <div v-else class="card">
            <div class="card-body text-muted text-center fw-light">
              <small>No sessions in this block yet!</small>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
