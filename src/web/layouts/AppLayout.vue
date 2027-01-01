<script setup lang="ts">
import { Dumbbell, Settings } from '@lucide/vue';
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import AppLogo from '@/components/AppLogo.vue';

const links = [
    { to: '/sessions', label: 'Training', icon: Dumbbell, paths: /^\/(sessions|blocks|exercises)/ },
    { to: '/settings', label: 'Settings', icon: Settings, paths: /^\/settings/ },
] as const;

const route = useRoute();
const router = useRouter();

// Google sends people back here after they connect YouTube.
onMounted(() => {
    const { youtube, ...query } = route.query;
    if (!youtube) return;
    if (youtube === 'connected') toast.success('YouTube is connected');
    else toast.error('YouTube couldn’t be connected. Try again and allow the upload.');
    void router.replace({ path: route.path, query });
});
</script>
<template>
    <div class="flex min-h-dvh flex-col">
        <header class="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
            <div class="frame flex h-14 items-center gap-1">
                <RouterLink to="/" class="mr-auto flex items-center gap-2 text-lg font-semibold"
                    ><AppLogo class="size-7" />Gains</RouterLink
                >
                <nav aria-label="Main" class="flex gap-1 max-md:hidden">
                    <RouterLink
                        v-for="{ to, label, paths } in links"
                        :key="to"
                        :to="to"
                        class="text-muted-foreground hover:text-foreground rounded-md px-3 py-2 text-sm font-medium"
                        :class="{ 'bg-muted text-foreground!': paths.test($route.path) }"
                        >{{ label }}</RouterLink
                    >
                </nav>
            </div>
        </header>
        <!-- Leaves room for the tab bar on phones. -->
        <main class="frame flex-1 pt-6 pb-28 md:pb-12">
            <RouterView :key="$route.path" />
        </main>
        <nav
            aria-label="Main"
            class="bg-background fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden"
        >
            <RouterLink
                v-for="{ to, label, icon, paths } in links"
                :key="to"
                :to="to"
                class="text-muted-foreground flex flex-1 flex-col items-center gap-1 py-2 text-[0.7rem] font-medium"
                :class="{ 'text-foreground!': paths.test($route.path) }"
                ><component :is="icon" class="size-5" />{{ label }}</RouterLink
            >
        </nav>
    </div>
</template>
