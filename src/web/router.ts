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
        {
            path: '/',
            component: AppLayout,
            meta: { signedIn: true },
            children: [
                { path: 'settings', component: () => import('./pages/settings/Settings.vue') },
            ],
        },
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
    ],
});

router.beforeEach(async (to) => {
    if (!to.meta.signedIn) return;
    const account = await queryClient.ensureQueryData(accountQuery);
    if (!account) return { path: '/login', query: { next: to.fullPath } };
});
