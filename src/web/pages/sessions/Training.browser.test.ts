import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('plans a block and starts a session in it', async ({ page }) => {
    await signIn(page, 'planner');
    await page.goto('/');
    await expect(page.getByText('No sessions yet')).toBeVisible();

    await page.getByRole('link', { name: 'Blocks' }).click();
    await page.getByRole('button', { name: 'Add a block' }).click();
    await page.getByLabel('Name').fill('Peaking');
    await page.getByLabel('First day').fill('2026-02-01');
    await page.getByLabel('Last day').fill('2026-03-01');
    await page.getByRole('button', { name: 'Add block' }).click();
    await page.getByRole('link', { name: 'Peaking' }).click();
    await expect(page.getByText('No sessions in this block')).toBeVisible();

    await page.getByRole('button', { name: 'New session' }).click();
    const dialog = page.getByRole('dialog', { name: 'New session' });
    await expect(dialog.getByLabel('Block')).toHaveText(/Peaking/);
    await dialog.getByLabel('Name').fill('Heavy singles');
    await dialog.getByText('How are you today?').click();
    await dialog.getByLabel('Hours of sleep').fill('7.5');
    await dialog.getByRole('button', { name: 'Start session' }).click();
    await expect(dialog).toBeHidden();

    await page.goto('/sessions');
    await expect(page.getByRole('link', { name: /Heavy singles In progress/ })).toContainText(
        'Peaking',
    );
});

test('deletes a block only after asking', async ({ page }) => {
    await signIn(page, 'unplanner');
    await page.request.post('/api/blocks', {
        data: { name: 'Off season', description: '', startsOn: '2026-01-01', endsOn: null },
    });
    await page.goto('/blocks');
    await page.getByRole('link', { name: 'Off season' }).click();
    await page.getByRole('button', { name: 'Block actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Off season' })).toBeVisible();

    await page.getByRole('button', { name: 'Block actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete block' }).click();
    await expect(page.getByText('No blocks yet')).toBeVisible();
});

test('organizes exercises in categories', async ({ page }) => {
    await signIn(page, 'organizer');
    await page.goto('/exercises');
    await page.getByRole('button', { name: 'Category' }).click();
    await page.getByLabel('Name').fill('Back');
    await page.getByRole('button', { name: 'Add category' }).click();

    await page.getByRole('button', { name: 'Exercise', exact: true }).click();
    await page.getByLabel('Name').fill('Pendlay row');
    await page.getByLabel('Category').selectOption('Back');
    await page.getByRole('button', { name: 'Add exercise' }).click();
    await page.getByLabel('Find an exercise').fill('pendlay');
    await page.getByRole('link', { name: 'Pendlay row' }).click();
    await expect(page.getByText('No sets yet')).toBeVisible();

    await page.goto('/exercises');
    await page.getByRole('button', { name: 'Back actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete category' }).click();
    await expect(
        page.getByText('Move or delete the exercises in this category first'),
    ).toBeVisible();
});
