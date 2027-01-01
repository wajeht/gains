<script setup lang="ts">
import type { Block } from '../../../types.ts';
import { capitalizeAWord } from '@utils/helpers.ts';
import api from '@utils/fetch-with-style.ts';
import ExercisesCategoriesBlocksNav from '../../../components/shared/ExercisesCategoriesBlocksNav.vue';

import dayjs from 'dayjs';

import { ref, reactive, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import useUserStore from '../../../store/user.store.ts';
import useAppStore from '../../../store/app.store.ts';

const userStore = useUserStore();
const appStore = useAppStore();
const route = useRoute();
const router = useRouter();

const blocks = reactive({
  items: [] as Block[],
});

const name = ref('');
const description = ref('');
const start_date = ref('');
const end_date = ref('');
const total_weeks_and_days = ref<number | string>('');
const total_weeks_and_days_label = ref('');
const user_id = ref(userStore.user.id);

const previousPageName = ref('');
const loading = ref(false);
const alert = reactive({
  type: '',
  msg: '',
});

onMounted(() => {
  const model = route.query.model;
  if (model === 'true') {
    const x = document.getElementById(`add-a-block`);
    x?.click();
  }
});

onMounted(async () => {
  appStore.loading = true;
  const data = await getUserBlocks();
  blocks.items = data || [];
  appStore.loading = false;
});

onMounted(() => {
  document.body.appendChild(document.getElementById(`add-a-block`)!);
});

onMounted(() => {
  const back = (router.options.history.state.back as string | null) ?? '/dashboard/sessions';
  previousPageName.value = capitalizeAWord(back.split('/').pop()!);
});

watch(
  [start_date, end_date],
  ([current_start_date, current_end_date], [_previous_start_date, _previous_end_date]) => {
    const start = dayjs(current_start_date);
    const end = dayjs(current_end_date);
    const total = end.diff(start, 'day');
    total_weeks_and_days.value = total;

    if (total < 7) {
      total_weeks_and_days_label.value = `${total} days`;
    } else {
      const days = total % 7 ? `${total % 7} days` : '';
      total_weeks_and_days_label.value = `${end.diff(start, 'week')} weeks ${days}`;
    }
  },
);

async function getUserBlocks() {
  try {
    const res = await api.get(`/api/v1/blocks?user_id=${userStore.user.id}`);
    const json = await res.json();

    if (json.data.length == 0) {
      alert.type = 'warning';
      alert.msg = json.message + ' Please add a block via click the plus icon!';
      return;
    }
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    return json.data;
  } catch (e: any) {
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

async function addABlock() {
  try {
    const block = {
      name: name.value,
      description: description.value,
      start_date: start_date.value,
      end_date: end_date.value,
      user_id: user_id.value,
    };

    loading.value = true;

    const res = await api.post(`/api/v1/blocks`, block);
    const json = await res.json();
    if (res.status >= 500) {
      throw new Error(
        'The server encountered an internal error or misconfiguration and was unable to complete your request. Please try again later!',
      );
    }
    if (!res.ok) {
      loading.value = false;
      clearDataAndDismissModal();
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    blocks.items.unshift(json.data[0]);

    clearDataAndDismissModal();

    loading.value = false;
  } catch (e: any) {
    loading.value = false;
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  }
}

function clearDataAndDismissModal() {
  alert.type = '';
  alert.msg = '';

  name.value = '';
  description.value = '';
  start_date.value = '';
  end_date.value = '';
  user_id.value = userStore.user.id;

  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById(`add-a-block`)!);
  modal.hide();
}
</script>

<template>
  <!-- header -->
  <div
    id="blocks-page-header"
    style="height: 64px"
    class="container sticky-top d-flex justify-content-between align-items-center bg-white border-bottom py-3 gap-3"
  >
    <!-- back button -->
    <span role="button" @click="$router.back()" class="link-secondary">
      <h5 class="m-0 p-0 d-flex justify-content-center align-items-center gap-2">
        <font-awesome-icon icon="angle-left" class="p-0 m-0" />
        {{ previousPageName }}
      </h5>
    </span>

    <!-- settings group -->
    <span class="d-flex justify-content-center align-items-center gap-2">
      <!-- add group -->
      <span
        class="link-secondary"
        role="button"
        data-bs-toggle="modal"
        data-bs-target="#add-a-block"
      >
        <!-- add btn -->
        <h5 class="m-0 p-0 d-flex justify-content-center align-items-center gap-2">
          <font-awesome-icon icon="plus" class="p-0 m-0" />
          <span>Add a block</span>
        </h5>

        <!-- modal -->
        <form
          @submit.prevent="addABlock()"
          class="modal fade px-2 py-5"
          id="add-a-block"
          data-bs-backdrop="static"
          data-bs-keyboard="false"
          tabindex="-1"
        >
          <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title">Add a block</h5>
                <button
                  @click="clearDataAndDismissModal()"
                  type="button"
                  class="btn-close"
                  data-bs-dismiss="modal"
                  aria-label="Close"
                ></button>
              </div>
              <div class="modal-body">
                <!-- block name -->
                <div class="mb-3">
                  <label for="block-name" class="form-label">Block name*</label>
                  <input
                    v-model="name"
                    id="block-name"
                    class="form-control form-control-sm"
                    type="text"
                    required
                    :disabled="loading"
                  />
                </div>

                <!-- block description -->
                <div class="mb-2">
                  <label for="block-description" class="form-label">Block description</label>
                  <textarea
                    v-model="description"
                    class="form-control form-control-sm"
                    id="block-description"
                    rows="3"
                    :disabled="loading || name.length === 0"
                  ></textarea>
                </div>

                <!-- dates -->
                <div class="row mt-1 mb-3">
                  <!-- block start date -->
                  <div class="col-6">
                    <label for="block-start-date" class="form-label">Start date*</label>
                    <input
                      v-model="start_date"
                      id="block-start-date"
                      class="form-control form-control-sm"
                      type="datetime-local"
                      required
                      :disabled="loading || description.length === 0"
                    />
                  </div>
                  <!-- block end date -->
                  <div class="col-6">
                    <label for="block-start-date" class="form-label">End date*</label>
                    <input
                      v-model="end_date"
                      id="block-end-date"
                      class="form-control form-control-sm"
                      type="datetime-local"
                      required
                      :disabled="loading || start_date.length === 0"
                    />
                  </div>
                </div>

                <!-- duration -->
                <div v-if="total_weeks_and_days_label" class="mb-2">
                  <span>{{ total_weeks_and_days_label }}</span>
                </div>
              </div>

              <!-- footer -->
              <div class="modal-footer">
                <button
                  @click="clearDataAndDismissModal()"
                  v-if="!loading"
                  type="reset"
                  class="btn btn-outline-dark"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  class="btn btn-dark"
                  :disabled="loading || end_date.length === 0"
                >
                  <div v-if="loading" class="spinner-border spinner-border-sm" role="status">
                    <span class="visually-hidden">Loading...</span>
                  </div>
                  <span v-if="!loading"> Submit </span>
                  <span v-if="loading"> Loading... </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </span>

      <!--  -->
      <div class="dropdown">
        <!-- setting icons -->
        <a
          class="link-dark"
          role="button"
          id="block-header-dropdown"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        >
          <h5 class="m-0 p-0 d-flex justify-content-center align-items-center gap-2">
            <i class="bi bi-three-dots-vertical"> </i>
          </h5>
        </a>

        <!-- setting links -->
        <ul class="dropdown-menu dropdown-menu-end shadow-sm" style="min-width: fit-content">
          <li>
            <router-link
              class="nav-link link-dark dropdown-item"
              to="/dashboard/sessions/exercises"
              :class="{ active: $route.name === 'Exercises' }"
              >Exercises
            </router-link>
          </li>
          <li>
            <router-link
              class="nav-link link-dark dropdown-item"
              to="/dashboard/sessions/categories"
              :class="{ active: $route.name === 'Categories' }"
              >Categories
            </router-link>
          </li>
          <li>
            <hr class="dropdown-divider" />
          </li>
          <li>
            <router-link
              class="nav-link link-dark dropdown-item"
              to="/dashboard/sessions/blocks"
              :class="{ active: $route.name === 'Blocks' }"
              >Blocks</router-link
            >
          </li>
        </ul>
      </div>
    </span>
  </div>

  <!-- content -->
  <div class="container px-3">
    <div class="flex flex-column justify-content-between my-3">
      <div class="d-flex flex-column gap-3" v-auto-animate>
        <!-- alert -->
        <div v-if="alert.type" :class="`alert-${alert.type}`" class="alert mb-0">
          <span>{{ alert.msg }}</span>
        </div>

        <!-- blocks -->
        <div>
          <!-- title -->
          <ExercisesCategoriesBlocksNav />

          <!-- individual blocks -->
          <div class="list-group" v-auto-animate>
            <router-link
              v-for="block in blocks.items"
              :key="`key-${block.id}`"
              :to="`/dashboard/blocks/${block.id}`"
              class="list-group-item list-group-item-action d-flex gap-3 py-3"
            >
              <div class="d-flex gap-2 w-100 justify-content-between">
                <div>
                  <h6 class="mb-0">{{ block.name }}</h6>
                  <p class="mb-0 opacity-75">{{ block.description }}</p>
                </div>
              </div>
              <small class="opacity-50 d-flex flex-column gap-2">
                <span>{{ dayjs(block.start_date).format('YY/MM/DD') }}</span>
                <span>{{ dayjs(block.end_date).format('YY/MM/DD') }}</span>
              </small>
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dropdown-item {
  padding: 0.25rem 1rem;
}

.dropdown-item:hover {
  background: #6c757d;
  color: white !important;
}
.dropdown-item.active,
.dropdown-item:active {
  background: #212529;
  color: white !important;
}
</style>
