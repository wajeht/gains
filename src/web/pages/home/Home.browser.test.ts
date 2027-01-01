import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('introduces Gains and leads to the sign-in', async ({ page }) => {
    await page.goto('/');
    await expect(
        page.getByRole('heading', { name: 'Let’s make all kinds of gains' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Start training' }).click();
    await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible();
});

test('takes people who are signed in to their sessions', async ({ page }) => {
    await signIn(page, 'homer');
    await page.goto('/');
    await expect(page).toHaveURL('/sessions');
});

test('shows the help, legal and API pages without a sign-in', async ({ page }) => {
    for (const [link, title] of [
        ['Help', 'Help'],
        ['API', 'API docs'],
        ['Privacy', 'Privacy Policy for Gains'],
        ['Terms', 'Terms of Service'],
    ] as const) {
        await page.goto('/');
        await page.getByRole('link', { name: link, exact: true }).click();
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    }
});
