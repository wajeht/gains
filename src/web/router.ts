import { createRouter, createWebHistory } from 'vue-router';
import AppLayout from './layouts/AppLayout.vue';
import PublicLayout from './layouts/PublicLayout.vue';
import { accountQuery, queryClient } from './queries.ts';

declare module 'vue-router' {
    interface RouteMeta {
        signedIn?: boolean;
    }
}

export const router = createRouter({
    history: createWebHistory(),
    scrollBehavior: (to, from, saved) => {
        if (saved) return saved;
        if (to.hash) return { el: to.hash, top: 80 };
        return to.path === from.path ? false : { top: 0 };
    },
    routes: [
        // First, as both layouts start at / and the home page is public.
        {
            path: '/',
            component: PublicLayout,
            children: [
                { path: '', component: () => import('./pages/home/Home.vue') },
                { path: 'login', component: () => import('./pages/login/Login.vue') },
                {
                    path: ':path(.*)*',
                    component: () => import('./pages/NotFound.vue'),
                },
            ],
        },
        {
            path: '/',
            component: AppLayout,
            meta: { signedIn: true },
            children: [
                { path: 'sessions', component: () => import('./pages/sessions/Sessions.vue') },
                {
                    path: 'sessions/:id(\\d+)',
                    props: true,
                    component: () => import('./pages/sessions/Session.vue'),
                },
                { path: 'blocks', component: () => import('./pages/blocks/Blocks.vue') },
                {
                    path: 'blocks/:id(\\d+)',
                    props: true,
                    component: () => import('./pages/blocks/Block.vue'),
                },
                { path: 'exercises', component: () => import('./pages/exercises/Exercises.vue') },
                {
                    path: 'exercises/:id(\\d+)',
                    props: true,
                    component: () => import('./pages/exercises/Exercise.vue'),
                },
                { path: 'settings', component: () => import('./pages/settings/Settings.vue') },
            ],
        },
    ],
});

router.beforeEach(async (to) => {
    const isHome = to.path === '/';
    if (!to.meta.signedIn && !isHome) return;
    const account = await queryClient.ensureQueryData(accountQuery);
    if (isHome) return account ? '/sessions' : undefined;
    if (!account) return { path: '/login', query: { next: to.fullPath } };
});
