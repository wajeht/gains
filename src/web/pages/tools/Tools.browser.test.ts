import { expect, test } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

test('calculates while you type', async ({ page }) => {
    await signIn(page, 'calculator');
    await page.goto('/tools');
    await page.getByRole('link', { name: 'One-rep max' }).click();
    await page.getByLabel('Weight').fill('315');
    await page.getByLabel('Reps').fill('5');
    await page.getByLabel('RPE').fill('8');
    await expect(page.getByRole('status').first()).toHaveText('372 lb');

    await page.goto('/tools/working-weight');
    const done = page.getByRole('group', { name: 'The set you did' });
    await done.getByLabel('Weight').fill('315');
    await done.getByLabel('Reps').fill('5');
    await done.getByLabel('RPE').fill('8');
    const next = page.getByRole('group', { name: 'The next set' });
    await next.getByLabel('Reps').fill('3');
    await next.getByLabel('RPE').fill('9');
    await expect(page.getByRole('status').first()).toHaveText('340 lb');

    await page.goto('/tools/plates');
    await page.getByLabel('Weight').fill('187');
    await expect(page.getByRole('status').first()).toContainText('45 + 25');
    await expect(page.getByRole('status').first()).toContainText('2 lb can’t be loaded');
    await page.getByText('kg', { exact: true }).click();
    await expect(page.getByLabel('Bar')).toHaveValue('20');

    await page.goto('/tools/attempts');
    await page.getByLabel('Squat').fill('200');
    await page.getByLabel('Bench').fill('140');
    await page.getByLabel('Deadlift').fill('240');
    await expect(page.getByRole('status').first()).toContainText('580 kg');
});

test('follows the body weight', async ({ page }) => {
    await signIn(page, 'weigher');
    await page.goto('/tools/weight');
    for (const [day, weight] of [
        ['2026-01-05T08:00', '182.5'],
        ['2026-01-12T08:00', '181'],
    ] as const) {
        await page.getByRole('button', { name: 'Add entry' }).click();
        const dialog = page.getByRole('dialog');
        await dialog.getByLabel('Date and time').fill(day);
        await dialog.getByLabel('Body weight').fill(weight);
        await dialog.getByRole('button', { name: 'Add entry' }).click();
        await expect(dialog).toHaveCount(0);
    }
    await expect(page.getByRole('img', { name: /Body weight over time, 181/ })).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'CSV' }).click();
    expect((await download).suggestedFilename()).toBe('gains-weight.csv');

    await page.getByRole('button', { name: 'Delete entry' }).first().click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete entry' }).click();
    await expect(page.getByRole('cell', { name: '181', exact: true })).toBeHidden();
    await expect(page.getByRole('cell', { name: '182.5', exact: true })).toBeVisible();
});

test('asks for at least one value', async ({ page }) => {
    await signIn(page, 'sleeper');
    await page.goto('/tools/recovery');
    await page.getByRole('button', { name: 'Add entry' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Add entry' }).click();
    await expect(page.getByText('Fill in at least one value.')).toBeVisible();
});

test('hides access codes until they are needed', async ({ page }) => {
    await signIn(page, 'keeper');
    await page.goto('/tools/access-codes');
    await page.getByRole('button', { name: 'Add code' }).click();
    await page.getByLabel('Name').fill('Front door');
    await page.getByRole('textbox', { name: 'Code' }).fill('4711');
    await page.getByRole('dialog').getByRole('button', { name: 'Add code' }).click();
    await expect(page.getByText('Front door')).toBeVisible();
    await expect(page.getByText('4711')).toBeHidden();
    await page.getByRole('button', { name: 'Show Front door' }).click();
    await expect(page.getByText('4711')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Front door' }).click();
    await page.getByRole('button', { name: 'Delete code' }).click();
    await expect(page.getByText('No codes yet')).toBeVisible();
});

test('reports records and hard sets', async ({ page }) => {
    await signIn(page, 'reporter');
    await page.goto('/tools/reports');
    await expect(page.getByText('Your records show up here')).toBeVisible();
    const post = async (path: string, data: unknown) =>
        (await page.request.post('/api/' + path, { data })).json();
    const startedAt = Date.now() - 3_600_000;
    const { id } = await post('sessions', { name: 'Day', blockId: null, startedAt, checkIn: {} });
    const [exercise] = await (await page.request.get('/api/exercises')).json();
    await post(`sessions/${id}/logs`, { exerciseIds: [exercise.id] });
    const { logs } = await (await page.request.get('/api/sessions/' + id)).json();
    await post(`logs/${logs[0].id}/sets`, { reps: 1, weight: 300, rpe: 9.5, notes: '' });
    await page.reload();
    await expect(page.getByRole('cell', { name: '300 × 1' })).toHaveCount(2);
});
