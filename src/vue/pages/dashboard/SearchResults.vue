<script setup lang="ts">
import type { NamedRow, SearchResults } from '../../types.ts';
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, type LocationQueryValue } from 'vue-router';
import DashboardHeader from '../../components/dashboard/DashboardHeader.vue';
import api from '@utils/fetch-with-style.ts';
import useAppStore from '../../store/app.store.ts';

const appStore = useAppStore();
const route = useRoute();

const results = ref<SearchResults | null>(null);
const alert = reactive({ type: '', msg: '' });

const groups = computed(() => {
  if (!results.value) return [];
  const { exercises, sessions, blocks, users } = results.value;
  const link = (path: string) => (item: NamedRow) => ({
    ...item,
    to: `/dashboard/${path}/${item.id}`,
  });

  return [
    { title: 'Exercises', items: exercises.map(link('exercises')) },
    { title: 'Sessions', items: sessions.map(link('sessions')) },
    { title: 'Blocks', items: blocks.map(link('blocks')) },
    {
      title: 'Users',
      items: users.map(({ id, username }) => ({
        id,
        name: `@${username}`,
        to: `/dashboard/user/${username}`,
      })),
    },
  ].filter(({ items }) => items.length);
});

watch(() => route.query.q, search, { immediate: true });

async function search(q: LocationQueryValue | LocationQueryValue[] | undefined) {
  if (!q) return;

  try {
    appStore.loading = true;
    alert.type = '';
    alert.msg = '';

    const res = await api.get(`/api/v1/search?q=${encodeURIComponent(String(q))}`);
    const json = await res.json();

    if (!res.ok) {
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    results.value = json.data[0];
  } catch (e: any) {
    alert.type = 'danger';
    if (Array.isArray(e)) {
      alert.msg = e.map((cur) => cur.msg).join(' ');
      return;
    } else {
      alert.msg = e;
    }
  } finally {
    appStore.loading = false;
  }
}
</script>

<template>
  <DashboardHeader />

  <div
    v-if="!appStore.loading"
    class="container px-3 animate__animated animate__fadeIn animate__faster"
  >
    <div class="my-3 d-flex flex-column gap-3">
      <!-- alert -->
      <div v-if="alert.type" :class="`alert-${alert.type}`" class="mb-0 alert">
        <span>{{ alert.msg }}</span>
      </div>

      <!-- nothing found -->
      <div v-else-if="!groups.length" class="mb-0 alert alert-warning">
        <span>Nothing found for "{{ route.query.q }}"!</span>
      </div>

      <!-- results -->
      <div v-for="group in groups" :key="group.title">
        <h5>{{ group.title }}</h5>
        <div class="list-group">
          <router-link
            v-for="item in group.items"
            :key="item.id"
            :to="item.to"
            class="list-group-item list-group-item-action py-3"
          >
            <h6 class="mb-0">{{ item.name }}</h6>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
