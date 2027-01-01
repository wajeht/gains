import { createRouter, createWebHistory } from 'vue-router';
import AppLayout from './layouts/AppLayout.vue';
import PublicLayout from './layouts/PublicLayout.vue';
import { accountQuery, queryClient } from './queries.ts';

declare module 'vue-router' {
    interface RouteMeta {
        signedIn?: boolean;
        admin?: boolean;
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
                { path: 'help', component: () => import('./pages/info/Help.vue') },
                { path: 'docs/api', component: () => import('./pages/info/ApiDocs.vue') },
                { path: 'privacy', component: () => import('./pages/info/Privacy.vue') },
                { path: 'terms', component: () => import('./pages/info/Terms.vue') },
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
                {
                    path: 'community',
                    props: { people: 'everyone' },
                    component: () => import('./pages/community/Community.vue'),
                },
                {
                    path: 'community/following',
                    props: { people: 'following' },
                    component: () => import('./pages/community/Community.vue'),
                },
                {
                    path: 'people/:username',
                    props: true,
                    component: () => import('./pages/people/Profile.vue'),
                    children: [
                        { path: '', component: () => import('./pages/people/ProfileSessions.vue') },
                        {
                            path: 'videos',
                            component: () => import('./pages/people/ProfileVideos.vue'),
                        },
                        {
                            path: 'followers',
                            props: { list: 'followers' },
                            component: () => import('./pages/people/ProfilePeople.vue'),
                        },
                        {
                            path: 'following',
                            props: { list: 'following' },
                            component: () => import('./pages/people/ProfilePeople.vue'),
                        },
                    ],
                },
                { path: 'messages', component: () => import('./pages/messages/Messages.vue') },
                {
                    path: 'messages/:username',
                    props: true,
                    component: () => import('./pages/messages/Conversation.vue'),
                },
                { path: 'search', component: () => import('./pages/search/Search.vue') },
                { path: 'tools', component: () => import('./pages/tools/Tools.vue') },
                {
                    path: 'tools/one-rep-max',
                    component: () => import('./pages/tools/calculators/OneRepMax.vue'),
                },
                {
                    path: 'tools/working-weight',
                    component: () => import('./pages/tools/calculators/WorkingWeight.vue'),
                },
                {
                    path: 'tools/plates',
                    component: () => import('./pages/tools/calculators/Plates.vue'),
                },
                {
                    path: 'tools/attempts',
                    component: () => import('./pages/tools/calculators/Attempts.vue'),
                },
                {
                    path: 'tools/reports',
                    component: () => import('./pages/tools/reports/Reports.vue'),
                },
                {
                    path: 'tools/weight',
                    props: { kind: 'weight' },
                    component: () => import('./pages/tools/trackers/Tracker.vue'),
                },
                {
                    path: 'tools/calories',
                    props: { kind: 'calories' },
                    component: () => import('./pages/tools/trackers/Tracker.vue'),
                },
                {
                    path: 'tools/recovery',
                    props: { kind: 'recovery' },
                    component: () => import('./pages/tools/trackers/Tracker.vue'),
                },
                {
                    path: 'tools/access-codes',
                    component: () => import('./pages/tools/access-codes/AccessCodes.vue'),
                },
                { path: 'settings', component: () => import('./pages/settings/Settings.vue') },
                {
                    path: 'admin',
                    meta: { admin: true },
                    component: () => import('./pages/admin/Admin.vue'),
                    children: [
                        { path: '', component: () => import('./pages/admin/AdminUsers.vue') },
                        {
                            path: 'sessions',
                            component: () => import('./pages/admin/AdminSessions.vue'),
                        },
                        {
                            path: 'videos',
                            component: () => import('./pages/admin/AdminVideos.vue'),
                        },
                    ],
                },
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
    if (to.meta.admin && account.role !== 'admin') return '/';
});
