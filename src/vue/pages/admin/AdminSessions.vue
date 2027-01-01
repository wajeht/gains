<script setup lang="ts">
import type { AdminSession, PageInfo } from '../../types.ts';
import { ref, onMounted, reactive } from 'vue';
import api from '@utils/fetch-with-style.ts';
import dayjs from 'dayjs';
import Paginator from '../../components/shared/Paginator.vue';

const sessions = ref<AdminSession[]>([]);
const loading = ref(false);
const searchInput = ref('');

const alert = reactive({ type: '', msg: '' });

const DEFAULT_PER_PAGE = 10;

const pagination = reactive({
  perPage: DEFAULT_PER_PAGE,
} as PageInfo);

onMounted(async () => {
  await fetchSessions({});
});

async function resetTable() {
  searchInput.value = '';
  await fetchSessions({});
}

async function fetchSessions({ perPage = DEFAULT_PER_PAGE, currentPage = 1 }) {
  try {
    loading.value = true;

    const res = await api.get(
      `/api/admin/sessions?perPage=${perPage}&currentPage=${currentPage}&search=${encodeURIComponent(searchInput.value)}`,
    );
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    sessions.value = json.data;
    Object.assign(pagination, json.pagination);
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
</script>

<template>
  <!-- alert -->
  <div v-if="alert.type" :class="`alert-${alert.type}`" class="alert mb-0">
    <span>{{ alert.msg }}</span>
  </div>

  <div class="card">
    <!-- header -->
    <div class="card-header d-flex justify-content-between align-items-center">
      <!-- left -->
      <div class="d-flex gap-2 align-items-center">
        <h5 class="card-title mb-0 mt-0">Sessions</h5>
        <h6 class="card-subtitle mb-0 mt-0 text-muted">- all sessions inside gains</h6>
      </div>

      <!-- right -->
      <div class="d-flex gap-2 align-items-center">
        <!-- search -->
        <div @keydown.enter="fetchSessions({})" class="input-group input-group-sm">
          <input
            v-model="searchInput"
            type="search"
            class="form-control"
            aria-label="Search sessions"
          />
          <button
            @click="fetchSessions({})"
            class="btn btn-dark"
            type="button"
            aria-label="Search"
            :disabled="!searchInput.length"
          >
            <i class="bi bi-search"></i>
          </button>
        </div>

        <!-- reset -->
        <button @click="resetTable()" class="btn btn-sm btn-dark" type="button" aria-label="Reset">
          <i class="bi bi-arrow-repeat"></i>
        </button>
      </div>
    </div>

    <!-- body -->
    <div class="card-body" style="overflow: auto">
      <table class="table table-hover text-nowrap">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Session</th>
            <th scope="col">User</th>
            <th scope="col">Date</th>
            <th scope="col">Logs</th>
            <th scope="col">Videos</th>
            <th scope="col">Status</th>
          </tr>
        </thead>

        <!-- loading -->
        <tbody v-if="loading" class="placeholder-glow">
          <tr v-for="i in pagination.perPage" :key="`loading-key-${i}`">
            <td v-for="j in 7" :key="j"><span class="placeholder col-6"></span></td>
          </tr>
        </tbody>

        <!-- sessions -->
        <tbody v-else class="animate__animated animate__fadeIn animate__faster">
          <tr v-if="!sessions.length">
            <td colspan="7" class="text-center text-muted">No sessions found!</td>
          </tr>
          <tr v-for="s in sessions" :key="`session-key-${s.id}`">
            <th scope="row">{{ s.id }}</th>
            <td>{{ s.name }}</td>
            <td>
              <router-link :to="`/dashboard/user/${s.username}`" class="link-dark"
                >@{{ s.username }}</router-link
              >
            </td>
            <td>{{ dayjs(s.start_date).format('YYYY/MM/DD') }}</td>
            <td>{{ s.logs }}</td>
            <td>{{ s.videos }}</td>
            <td>
              <small
                class="text-white px-1 rounded"
                :class="s.deleted ? 'bg-danger' : 'bg-success'"
                >{{ s.deleted ? 'deleted' : 'active' }}</small
              >
              <small v-if="!s.end_date" class="bg-warning text-white px-1 rounded ms-1"
                >in progress</small
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- footer -->
    <div class="card-footer text-muted">
      <Paginator
        :pagination="pagination"
        @previous="fetchSessions({ currentPage: pagination.currentPage - 1 })"
        @to="(page: number) => fetchSessions({ currentPage: page })"
        @next="fetchSessions({ currentPage: pagination.currentPage + 1 })"
      />
    </div>
  </div>
</template>
