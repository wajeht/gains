<script setup lang="ts">
import { CircleUser, Dumbbell, MessageCircle, Search, Users, Wrench } from '@lucide/vue';
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import AppLogo from '@/components/AppLogo.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/composables/useAccount.ts';
import { useMessages } from '@/composables/useMessages.ts';

const route = useRoute();
const router = useRouter();
const account = useAccount();
const { data: messages } = useMessages();
const profile = computed(() => '/people/' + (account.value?.username ?? ''));
/** Another session or person is another page, but a tab of a profile isn't. */
const pageKey = computed(() => {
    const { id, username } = route.params;
    return [route.matched[1]?.path, id, username].join();
});
const links = computed(() => [
    {
        to: '/sessions',
        label: 'Training',
        icon: Dumbbell,
        active: /^\/(sessions|blocks|exercises)/.test(route.path),
    },
    {
        to: '/community',
        label: 'Community',
        icon: Users,
        active: route.path.startsWith('/community'),
    },
    {
        to: '/tools',
        label: 'Tools',
        icon: Wrench,
        active: route.path.startsWith('/tools'),
    },
    {
        to: '/messages',
        label: 'Messages',
        icon: MessageCircle,
        active: route.path.startsWith('/messages'),
        count: messages.value?.unread,
    },
    {
        to: profile.value,
        label: 'Profile',
        icon: CircleUser,
        active: route.path.startsWith(profile.value) || /^\/(settings|admin)/.test(route.path),
    },
]);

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
                        v-for="{ to, label, active, count } in links"
                        :key="to"
                        :to="to"
                        class="text-muted-foreground hover:text-foreground rounded-md px-3 py-2 text-sm font-medium"
                        :class="{ 'bg-muted text-foreground!': active }"
                        >{{ label
                        }}<Badge v-if="count" class="ml-1.5" :aria-label="`${count} unread`">{{
                            count
                        }}</Badge></RouterLink
                    >
                </nav>
                <Button as-child variant="ghost" size="icon"
                    ><RouterLink to="/search" aria-label="Search"><Search /></RouterLink
                ></Button>
            </div>
        </header>
        <!-- Leaves room for the tab bar on phones. -->
        <main class="frame flex-1 pt-6 pb-28 md:pb-12">
            <RouterView :key="pageKey" />
        </main>
        <nav
            aria-label="Main"
            class="bg-background fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden"
        >
            <RouterLink
                v-for="{ to, label, icon, active, count } in links"
                :key="to"
                :to="to"
                class="text-muted-foreground flex flex-1 flex-col items-center gap-1 py-2 text-[0.7rem] font-medium"
                :class="{ 'text-foreground!': active }"
                ><span class="relative"
                    ><component :is="icon" class="size-5" /><Badge
                        v-if="count"
                        class="absolute -top-2 left-3 h-4 px-1 text-[0.65rem]"
                        :aria-label="`${count} unread`"
                        >{{ count }}</Badge
                    ></span
                >{{ label }}</RouterLink
            >
        </nav>
    </div>
</template>
