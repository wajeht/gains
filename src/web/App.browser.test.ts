import { expect, test } from '@playwright/test';
import { signIn } from '../test/helpers/browser.ts';

test('can be installed', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel=manifest]')).toHaveAttribute(
        'href',
        '/manifest.webmanifest',
    );
    const response = await page.request.get('/manifest.webmanifest');
    const { display, icons, screenshots } = await response.json();
    expect(display).toBe('standalone');
    for (const { src } of [...icons, ...screenshots])
        expect((await page.request.get(src)).ok()).toBe(true);
});

test('says when the connection is gone', async ({ page, context }) => {
    await page.goto('/');
    await context.setOffline(true);
    await expect(page.getByRole('status')).toContainText('You’re offline');
    await context.setOffline(false);
    await expect(page.getByText('You’re offline')).toBeHidden();
});

test('opens the page once the connection is back', async ({ page, context }) => {
    // The connection ends while the page is still loading.
    await page.route(
        '**/assets/Home-*.js',
        async (route) => {
            await context.setOffline(true);
            await route.abort('internetdisconnected');
        },
        { times: 1 },
    );
    await page.goto('/');
    await expect(page.getByRole('status')).toContainText('You’re offline');
    await context.setOffline(false);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('You’re offline')).toBeHidden();
});

test('recovers when the server comes back', async ({ page }) => {
    await signIn(page, 'recovers');
    await page.route('**/api/auth/me', (route) => route.abort());
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Gains can’t be reached' })).toBeVisible();
    await page.unroute('**/api/auth/me');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
});

test('shows a page for links that lead nowhere', async ({ page }) => {
    await page.goto('/nowhere/at/all');
    await expect(page.getByRole('heading', { name: 'This page doesn’t exist' })).toBeVisible();
});

test('remembers the color theme', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Use dark mode' }).click();
    await page.reload();
    await expect(page.locator('html')).toHaveClass('dark');
});
