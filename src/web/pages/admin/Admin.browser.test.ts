import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('admins manage users', async ({ page }) => {
    await signIn(page, 'admin');
    await page.goto('/settings');
    await page.getByRole('link', { name: 'Admin' }).click();
    await page.getByRole('button', { name: 'User', exact: true }).click();
    await page.getByRole('textbox', { name: 'Email' }).fill('newcomer@example.com');
    await page.getByRole('textbox', { name: 'Username' }).fill('newcomer');
    await page.getByRole('button', { name: 'Add user' }).click();
    await page.getByRole('searchbox').fill('newcomer@');
    await expect(page.getByRole('row')).toHaveCount(1);

    await page.getByRole('button', { name: 'newcomer actions' }).click();
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    await page.getByLabel('Role').selectOption('Admin');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('row').getByText('Admin', { exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'newcomer actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete user' }).click();
    await expect(page.getByText('Nothing found')).toBeVisible();

    await page.getByRole('link', { name: 'Sessions' }).click();
    await expect(page.getByLabel('Session or username')).toBeVisible();
    await page.getByRole('link', { name: 'Videos' }).click();
    await expect(page.getByLabel('Exercise or username')).toBeVisible();
});

test('keeps everyone else out', async ({ page }) => {
    await signIn(page, 'curious');
    await page.goto('/admin');
    await expect(page).toHaveURL('/sessions');
});
