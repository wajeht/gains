<script setup lang="ts">
import { ref } from 'vue';
import Backheader from '../../../../components/dashboard/headers/Backheader.vue';
import { calculateE1RM, calculateWeight, roundToStep } from '@utils/helpers.ts';
import useAppStore from '../../../../store/app.store.ts';

const appStore = useAppStore();

const weight = ref<number | null>(null);
const reps = ref<number | null>(null);
const rpe = ref<number | null>(null);
const target_reps = ref<number | null>(null);
const target_rpe = ref<number | null>(null);
const result = ref<number | null>(null);

function calculate() {
  const e1RM = calculateE1RM(weight.value!, rpe.value, reps.value!);
  const step = appStore.unit.toggle ? 5 : 2.5;
  result.value = roundToStep(calculateWeight(e1RM, target_rpe.value, target_reps.value!), step);
}
</script>

<template>
  <!-- header -->
  <Backheader />

  <div class="container px-3 animate__animated animate__fadeIn animate__faster">
    <div class="my-3 d-flex flex-column gap-3">
      <!-- card -->
      <div>
        <h5><i class="bi bi-calculator me-1"></i>RPE Calculator</h5>
        <div class="card">
          <div class="card-body">
            <div class="py-5 text-center">
              <h1 v-if="result !== null" class="card-title m-0 p-0">
                {{ result }} {{ appStore.unitLabel }}
              </h1>
              <h1 v-else class="card-title m-0 p-0">[ weight ]</h1>
            </div>

            <form @submit.prevent="calculate()">
              <h6>A set you did</h6>
              <div class="mb-3">
                <label for="weight" class="form-label">Weight*</label>
                <input
                  v-model="weight"
                  id="weight"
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
                <label for="reps" class="form-label">Reps*</label>
                <input
                  v-model="reps"
                  id="reps"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="1"
                  min="1"
                  max="24"
                  required
                />
              </div>
              <div class="mb-3">
                <label for="rpe" class="form-label">Rpe*</label>
                <input
                  v-model="rpe"
                  id="rpe"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step=".5"
                  min="1"
                  max="10"
                  required
                />
              </div>

              <h6 class="mt-4">The set you want to do</h6>
              <div class="mb-3">
                <label for="target-reps" class="form-label">Reps*</label>
                <input
                  v-model="target_reps"
                  id="target-reps"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step="1"
                  min="1"
                  max="24"
                  required
                />
              </div>
              <div class="mb-3">
                <label for="target-rpe" class="form-label">Rpe*</label>
                <input
                  v-model="target_rpe"
                  id="target-rpe"
                  type="number"
                  inputmode="decimal"
                  class="form-control"
                  step=".5"
                  min="1"
                  max="10"
                  required
                />
              </div>

              <!-- button -->
              <button
                type="submit"
                class="btn btn-dark d-block mx-auto my-4"
                :disabled="!weight || !reps || !rpe || !target_reps || !target_rpe"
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
