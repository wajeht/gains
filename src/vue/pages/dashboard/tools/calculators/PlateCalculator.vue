<script setup lang="ts">
import { ref } from 'vue';
import Backheader from '../../../../components/dashboard/headers/Backheader.vue';
import { calculatePlates } from '@utils/helpers.ts';
import useAppStore from '../../../../store/app.store.ts';

const appStore = useAppStore();

const isLbs = appStore.unit.toggle;
const available = isLbs ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];

const weight = ref<number | null>(null);
const bar = ref(isLbs ? 45 : 20);
const result = ref<ReturnType<typeof calculatePlates> | null>(null);

function calculate() {
  result.value = calculatePlates(weight.value!, bar.value, available);
}
</script>

<template>
  <!-- header -->
  <Backheader />

  <div class="container px-3 animate__animated animate__fadeIn animate__faster">
    <div class="my-3 d-flex flex-column gap-3">
      <!-- card -->
      <div>
        <h5><i class="bi bi-calculator me-1"></i>Plate Calculator</h5>
        <div class="card">
          <div class="card-body">
            <div class="py-5 text-center">
              <template v-if="result">
                <h1 class="card-title m-0 p-0">
                  {{ result.plates.join(' + ') || 'Just the bar' }}
                </h1>
                <small v-if="result.plates.length" class="text-muted"
                  >on each side of the bar</small
                >
                <p v-if="result.remaining" class="text-danger mb-0">
                  {{ Number(result.remaining.toFixed(2)) }} {{ appStore.unitLabel }} can't be loaded
                </p>
              </template>
              <h1 v-else class="card-title m-0 p-0">[ plates ]</h1>
            </div>

            <form @submit.prevent="calculate()">
              <div class="mb-3">
                <label for="weight" class="form-label">Weight*</label>
                <input
                  v-model="weight"
                  id="weight"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  :min="bar"
                  step="any"
                  max="2000"
                  required
                />
              </div>
              <div class="mb-3">
                <label for="bar" class="form-label">Bar weight*</label>
                <input
                  v-model="bar"
                  id="bar"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="any"
                  min="1"
                  max="100"
                  required
                />
              </div>

              <!-- button -->
              <button
                type="submit"
                class="btn btn-dark d-block mx-auto my-4"
                :disabled="!weight || !bar || weight < bar"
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
