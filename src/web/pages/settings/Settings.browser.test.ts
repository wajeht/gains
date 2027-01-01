import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('changes the profile', async ({ page }) => {
    await signIn(page, 'settler');
    await page.goto('/settings');
    await page.getByLabel('First name').fill('Sam');
    await page.getByLabel('Username').fill('sam.settler');
    await page.getByLabel('Bio').fill('Lifts on weekends');
    await page.getByLabel('Birth date').fill('1990-05-06');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile saved')).toBeVisible();
    await page.getByRole('link', { name: 'Profile' }).first().click();
    await expect(page).toHaveURL('/people/sam.settler');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sam Lift' })).toBeVisible();
    await expect(page.getByText('Lifts on weekends')).toBeVisible();
});

test('creates an API key that works until it is deleted', async ({ page, playwright }) => {
    await signIn(page, 'scripter');
    await page.goto('/settings');
    await page.getByRole('button', { name: 'New key' }).click();
    await page.getByRole('dialog').getByLabel('Name').fill('Shortcuts');
    await page.getByRole('button', { name: 'Create key' }).click();
    const key = await page.locator('code').innerText();
    const script = await playwright.request.newContext({
        baseURL: 'http://127.0.0.1:4173',
        extraHTTPHeaders: { Authorization: `Bearer ${key}` },
    });
    expect((await script.get('/api/blocks')).status()).toBe(200);
    await page.getByRole('button', { name: 'Delete Shortcuts' }).click();
    await page.getByRole('button', { name: 'Delete key' }).click();
    await expect(page.getByText('Key deleted')).toBeVisible();
    expect((await script.get('/api/blocks')).status()).toBe(401);
});

test('downloads everything, then deletes the account', async ({ page }) => {
    await signIn(page, 'leaver');
    await page.goto('/settings');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download everything' }).click();
    expect((await download).suggestedFilename()).toMatch(/^gains-.*\.zip$/);

    await page.getByRole('button', { name: 'Delete account' }).click();
    const confirm = page.getByRole('button', { name: 'Delete my account' });
    await expect(confirm).toBeDisabled();
    await page.getByRole('checkbox', { name: /nobody can bring my data back/ }).check();
    await confirm.click();
    await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await page.goto('/settings');
    await expect(page).toHaveURL('/login?next=/settings');
});
