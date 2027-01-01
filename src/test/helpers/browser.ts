import type { Page } from '@playwright/test';

/** Signs in as someone who is new to Gains, unless the name was used before. */
export async function signIn(page: Page, name: string) {
    const start = await page.request.get('/api/auth/google', { maxRedirects: 0 });
    const redirect = new URL(start.headers().location ?? '', 'http://gains');
    redirect.searchParams.set('code', name);
    await page.request.get(redirect.pathname + redirect.search);
}
