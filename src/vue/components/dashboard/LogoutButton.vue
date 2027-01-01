<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { isMobile } from '@utils/helpers.ts';
import api from '@utils/fetch-with-style.ts';
import useAppStore from '../../store/app.store.ts';
import useUserStore from '../../store/user.store.ts';

const router = useRouter();
const appStore = useAppStore();
const userStore = useUserStore();
const loading = ref(false);

async function logout() {
  try {
    loading.value = true;

    const res = await api.get('/api/auth/logout');
    const json = await res.json();

    if (!res.ok) {
      loading.value = false;
      if (json.errors) {
        throw json.errors;
      } else {
        throw json.message;
      }
    }

    userStore.isLoggedIn = false;
    userStore.clearUserInfo();

    let logoutLink = '/login';
    if (isMobile()) {
      logoutLink = '/dashboard/login';
    }

    router.push({ path: logoutLink });
  } catch (e: any) {
    loading.value = false;
    appStore.showToast(Array.isArray(e) ? e.map((cur) => cur.msg).join(' ') : e);
  }
}
</script>

<template>
  <button @click="logout()" class="btn btn-danger" :disabled="loading">
    <div v-if="loading" class="spinner-border spinner-border-sm" role="status">
      <span class="visually-hidden">Loading...</span>
    </div>
    <span v-if="!loading">
      <font-awesome-icon icon="right-from-bracket" />
      Logout
    </span>
    <span v-if="loading"> Loading... </span>
  </button>
</template>
