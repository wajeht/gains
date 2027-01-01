<script setup lang="ts">
import { ref, computed } from 'vue';
import Backheader from '../../../../components/dashboard/headers/Backheader.vue';
import { calculateAttempts } from '@utils/helpers.ts';
import useAppStore from '../../../../store/app.store.ts';

const appStore = useAppStore();

const squat = ref<number | null>(null);
const bench = ref<number | null>(null);
const deadlift = ref<number | null>(null);
const result = ref<{ name: string; attempts: number[] }[] | null>(null);

function calculate() {
  const step = appStore.unit.toggle ? 5 : 2.5;
  const lifts = [
    { name: 'Squat', goal: squat.value! },
    { name: 'Bench', goal: bench.value! },
    { name: 'Deadlift', goal: deadlift.value! },
  ];
  result.value = lifts.map(({ name, goal }) => ({ name, attempts: calculateAttempts(goal, step) }));
}

const total = computed(() => result.value?.reduce((sum, { attempts }) => sum + attempts[2], 0));
</script>

<template>
  <!-- header -->
  <Backheader />

  <div class="container px-3 animate__animated animate__fadeIn animate__faster">
    <div class="my-3 d-flex flex-column gap-3">
      <!-- card -->
      <div>
        <h5><i class="bi bi-calculator me-1"></i>Meet Attempt Selection Calculator</h5>
        <div class="card">
          <div class="card-body">
            <div class="py-5 text-center">
              <template v-if="result">
                <table class="table">
                  <thead>
                    <tr>
                      <th scope="col">Lift</th>
                      <th scope="col">1st</th>
                      <th scope="col">2nd</th>
                      <th scope="col">3rd</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="lift in result" :key="lift.name">
                      <th scope="row">{{ lift.name }}</th>
                      <td v-for="(attempt, index) in lift.attempts" :key="index">{{ attempt }}</td>
                    </tr>
                  </tbody>
                </table>
                <h1 class="card-title m-0 p-0">{{ total }} {{ appStore.unitLabel }}</h1>
                <small class="text-muted">total with every third attempt</small>
              </template>
              <h1 v-else class="card-title m-0 p-0">[ attempts ]</h1>
            </div>

            <form @submit.prevent="calculate()">
              <p class="text-muted">
                Enter what you want to lift on your third attempt. The opener is 91% of it and the
                second attempt is 96%.
              </p>
              <div class="mb-3">
                <label for="squat" class="form-label">Squat*</label>
                <input
                  v-model="squat"
                  id="squat"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="any"
                  min="1"
                  max="2000"
                  required
                />
              </div>
              <div class="mb-3">
                <label for="bench" class="form-label">Bench*</label>
                <input
                  v-model="bench"
                  id="bench"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="any"
                  min="1"
                  max="2000"
                  required
                />
              </div>
              <div class="mb-3">
                <label for="deadlift" class="form-label">Deadlift*</label>
                <input
                  v-model="deadlift"
                  id="deadlift"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="any"
                  min="1"
                  max="2000"
                  required
                />
              </div>

              <!-- button -->
              <button
                type="submit"
                class="btn btn-dark d-block mx-auto my-4"
                :disabled="!squat || !bench || !deadlift"
              >
                Submit
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
