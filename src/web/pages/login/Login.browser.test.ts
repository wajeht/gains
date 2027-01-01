import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('signs in with Google and opens the page that was asked for', async ({ page }) => {
    await page.goto('/settings');
    await expect(page).toHaveURL('/login?next=/settings');
    await page.getByRole('link', { name: 'Continue with Google' }).click();
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(page).toHaveTitle('Settings · Gains');

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await page.goto('/settings');
    await expect(page).toHaveURL('/login?next=/settings');
});

test('says why a sign-in failed', async ({ page }) => {
    await page.goto('/login?error=cancelled');
    await expect(page.getByRole('alert')).toContainText('You cancelled the sign-in');
});

test('asks to sign in again when the sign-in has ended', async ({ page, context }) => {
    await signIn(page, 'expired');
    await page.goto('/settings');
    await page.waitForLoadState('networkidle');
    await context.clearCookies();
    await page.getByRole('link', { name: 'Training' }).first().click();
    await expect(page).toHaveURL('/login?next=/sessions');
});
