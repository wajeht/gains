<script setup lang="ts">
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import useUserStore from '../../store/user.store.ts';
import useAppStore from '../../store/app.store.ts';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const appStore = useAppStore();

onMounted(() => {
  // back from connecting YouTube while signed in
  if (route.query.youtube) {
    const connected = route.query.youtube === 'connected';
    appStore.showToast(connected ? 'YouTube is connected!' : 'YouTube was not connected.');
    router.push(appStore.redirect_url || '/dashboard/sessions');
    appStore.redirect_url = '';
    return;
  }

  const userData = route.query.user;
  const appVersion = route.query.appVersion;

  if (userData) {
    try {
      const user = JSON.parse(String(userData));

      appStore.appVersion = appVersion as string | null;
      userStore.isLoggedIn = true;
      userStore.setUserInfo(user);

      if (appStore.redirect_url) {
        router.push(appStore.redirect_url);
        appStore.redirect_url = '';
        return;
      }

      if (user?.role === 'admin') {
        router.push({ path: '/admin' });
      } else {
        router.push({ path: `/dashboard/profile/${user.username}` });
      }
    } catch (e: any) {
      console.error('Failed to parse user data:', e);
      router.push({ path: '/login?error=parse_failed' });
    }
  } else {
    router.push({ path: '/login?error=no_user_data' });
  }
});
</script>

<template>
  <div class="d-flex justify-content-center align-items-center min-vh-100">
    <div class="text-center">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3">One moment...</p>
    </div>
  </div>
</template>
