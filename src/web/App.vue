<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import { useColorMode, useOnline } from '@vueuse/core';
import { provide, watch, watchEffect } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import 'vue-sonner/style.css';
import ConfirmDialog from './components/ConfirmDialog.vue';
import { Button } from './components/ui/button';
import { Toaster } from './components/ui/sonner';
import { confirmKey, createConfirm } from './composables/useConfirm.ts';
import { accountQuery } from './queries.ts';

provide(confirmKey, createConfirm());

const route = useRoute();
const router = useRouter();
const online = useOnline();
const theme = useColorMode();
const { data: account, isError, refetch } = useQuery(accountQuery);

watchEffect(() => {
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', theme.value === 'dark' ? '#0a0a0a' : '#ffffff');
});

// The sign-in ended while the app was open.
watch(account, (now) => {
    if (now === null && route.meta.signedIn) {
        void router.replace({ path: '/login', query: { next: route.fullPath } });
    }
});

async function retry() {
    await refetch();
    await router.replace(location.pathname + location.search);
}
</script>
<template>
    <div
        v-if="!online"
        role="status"
        class="bg-primary text-primary-foreground px-4 py-2 text-center text-sm"
    >
        You’re offline. Reconnect to keep using Gains.
    </div>
    <!-- The router waits for the account, so without it there is no page yet. -->
    <main
        v-if="isError && !route.matched.length"
        class="grid min-h-dvh place-content-center gap-4 p-6 text-center"
    >
        <h1 class="text-xl font-semibold">Gains can’t be reached</h1>
        <p class="text-muted-foreground">Check your connection, then try again.</p>
        <Button class="mx-auto" @click="retry">Try again</Button>
    </main>
    <RouterView />
    <ConfirmDialog />
    <Toaster position="top-center" :theme="theme === 'dark' ? 'dark' : 'light'" />
</template>
