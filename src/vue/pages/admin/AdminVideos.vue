<script setup lang="ts">
import type { AdminVideo, PageInfo } from '../../types.ts';
import { ref, onMounted, reactive } from 'vue';
import api from '@utils/fetch-with-style.ts';
import dayjs from 'dayjs';
import Paginator from '../../components/shared/Paginator.vue';

const videos = ref<AdminVideo[]>([]);
const loading = ref(false);
const searchInput = ref('');

const alert = reactive({ type: '', msg: '' });

const DEFAULT_PER_PAGE = 10;

const pagination = reactive({
  perPage: DEFAULT_PER_PAGE,
} as PageInfo);

onMounted(async () => {
  await fetchVideos({});
});

async function resetTable() {
  searchInput.value = '';
  await fetchVideos({});
}

async function fetchVideos({ perPage = DEFAULT_PER_PAGE, currentPage = 1 }) {
  try {
    loading.value = true;

    const res = await api.get(
      `/api/admin/videos?perPage=${perPage}&currentPage=${currentPage}&search=${encodeURIComponent(searchInput.value)}`,
    );
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    videos.value = json.data;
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
        <h5 class="card-title mb-0 mt-0">Videos</h5>
        <h6 class="card-subtitle mb-0 mt-0 text-muted">- all videos inside gains</h6>
      </div>

      <!-- right -->
      <div class="d-flex gap-2 align-items-center">
        <!-- search -->
        <div @keydown.enter="fetchVideos({})" class="input-group input-group-sm">
          <input
            v-model="searchInput"
            type="search"
            class="form-control"
            aria-label="Search videos"
          />
          <button
            @click="fetchVideos({})"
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
            <th scope="col">Video</th>
            <th scope="col">User</th>
            <th scope="col">Date</th>
            <th scope="col">Visibility</th>
            <th scope="col">Status</th>
          </tr>
        </thead>

        <!-- loading -->
        <tbody v-if="loading" class="placeholder-glow">
          <tr v-for="i in pagination.perPage" :key="`loading-key-${i}`">
            <td v-for="j in 6" :key="j"><span class="placeholder col-6"></span></td>
          </tr>
        </tbody>

        <!-- videos -->
        <tbody v-else class="animate__animated animate__fadeIn animate__faster">
          <tr v-if="!videos.length">
            <td colspan="6" class="text-center text-muted">No videos found!</td>
          </tr>
          <tr v-for="v in videos" :key="`video-key-${v.id}`">
            <th scope="row">{{ v.id }}</th>
            <td>
              <a :href="v.youtube_url!" target="_blank" rel="noopener" class="link-dark">
                <img
                  v-if="v.youtube_thumbnail"
                  :src="v.youtube_thumbnail"
                  :alt="v.name"
                  class="rounded me-2"
                  style="height: 45px"
                />{{ v.name }}</a
              >
            </td>
            <td>
              <router-link :to="`/dashboard/user/${v.username}`" class="link-dark"
                >@{{ v.username }}</router-link
              >
            </td>
            <td>{{ dayjs(v.created_at).format('YYYY/MM/DD') }}</td>
            <td>{{ v.private ? 'private' : 'public' }}</td>
            <td>
              <small
                class="text-white px-1 rounded"
                :class="v.deleted ? 'bg-danger' : 'bg-success'"
                >{{ v.deleted ? 'deleted' : 'active' }}</small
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
        @previous="fetchVideos({ currentPage: pagination.currentPage - 1 })"
        @to="(page: number) => fetchVideos({ currentPage: page })"
        @next="fetchVideos({ currentPage: pagination.currentPage + 1 })"
      />
    </div>
  </div>
</template>
