import { VueQueryPlugin } from '@tanstack/vue-query';
import { createApp } from 'vue';
import App from './App.vue';
import { queryClient } from './queries.ts';
import { router } from './router.ts';
import './tailwind.css';

// After a deploy, the files of the version that is still open are gone.
// Offline, a reload would only show the browser's error page.
addEventListener('vite:preloadError', () => {
    if (navigator.onLine) location.reload();
    else if (!router.currentRoute.value.matched.length)
        addEventListener('online', () => location.reload(), { once: true });
});

createApp(App).use(router).use(VueQueryPlugin, { queryClient }).mount('#app');
