<script setup lang="ts">
import type { AccessCode } from '../../../../types.ts';
import { ref, onMounted, reactive } from 'vue';
import Backheader from '../../../../components/dashboard/headers/Backheader.vue';
import api from '@utils/fetch-with-style.ts';
import useAppStore from '../../../../store/app.store.ts';

const appStore = useAppStore();

const accessCodes = ref<AccessCode[]>([]);
const name = ref('');
const code = ref('');
const loading = ref(false);
const shownId = ref<number | null>(null);
const alert = reactive({ type: '', msg: '' });

onMounted(async () => {
  appStore.loading = true;
  accessCodes.value = (await getAccessCodes()) || [];
  appStore.loading = false;
});

async function getAccessCodes() {
  try {
    const res = await api.get(`/api/v1/access-codes`);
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

async function addAccessCode() {
  try {
    loading.value = true;

    const res = await api.post(`/api/v1/access-codes`, { name: name.value, code: code.value });
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    accessCodes.value.unshift(json.data[0]);
    name.value = '';
    code.value = '';
    alert.type = '';
    alert.msg = '';
  } catch (e: any) {
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  } finally {
    loading.value = false;
  }
}

async function deleteAccessCode({ id, name }: AccessCode) {
  if (!window.confirm(`Delete the access code "${name}"?`)) return;

  try {
    const res = await api.delete(`/api/v1/access-codes/${id}`);
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    accessCodes.value = accessCodes.value.filter((cur) => cur.id !== id);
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

      <!-- access codes -->
      <div>
        <h5><i class="bi bi-key-fill"></i> Access Codes</h5>
        <div class="card">
          <div class="card-body">
            <p class="card-text">
              Keep the door and locker codes of your gyms here. Other users can't see them.
            </p>

            <div v-for="accessCode in accessCodes" :key="accessCode.id" class="input-group mb-3">
              <span class="input-group-text">{{ accessCode.name }}</span>
              <input
                :type="shownId === accessCode.id ? 'text' : 'password'"
                class="form-control"
                :value="accessCode.code"
                :aria-label="accessCode.name"
                autocomplete="off"
                readonly
              />

              <!-- show -->
              <button
                @click="shownId = shownId === accessCode.id ? null : accessCode.id"
                class="btn btn-outline-secondary"
                type="button"
                aria-label="Show or hide"
              >
                <i :class="shownId === accessCode.id ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
              </button>

              <!-- delete -->
              <button
                @click="deleteAccessCode(accessCode)"
                class="btn btn-outline-danger"
                type="button"
                aria-label="Delete"
              >
                <i class="bi bi-trash"></i>
              </button>
            </div>

            <!-- add -->
            <form @submit.prevent="addAccessCode()">
              <div class="row g-2">
                <div class="col-6">
                  <label for="access-code-name" class="form-label">Name*</label>
                  <input
                    v-model="name"
                    id="access-code-name"
                    class="form-control"
                    type="text"
                    maxlength="250"
                    required
                    :disabled="loading"
                  />
                </div>
                <div class="col-6">
                  <label for="access-code-code" class="form-label">Code*</label>
                  <input
                    v-model="code"
                    id="access-code-code"
                    class="form-control"
                    type="text"
                    maxlength="250"
                    autocomplete="off"
                    required
                    :disabled="loading"
                  />
                </div>
              </div>
              <button type="submit" class="btn btn-dark w-100 mt-3" :disabled="loading">
                <span v-if="!loading"> Add </span>
                <span v-if="loading"> Loading... </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
