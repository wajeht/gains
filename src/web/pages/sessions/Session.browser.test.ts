import { expect, test, type Page } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

async function startSession(page: Page, name: string) {
    await signIn(page, name);
    const response = await page.request.post('/api/sessions', {
        data: { name: 'Bench day', blockId: null, startedAt: Date.now() - 60_000, checkIn: {} },
    });
    await page.goto('/sessions/' + (await response.json()).id);
}

async function addBench(page: Page) {
    await page.getByRole('button', { name: 'Add exercises' }).click();
    await page.getByLabel('Find an exercise').fill('medium grip bench');
    await page.getByRole('checkbox', { name: /Medium grip bench press/ }).check();
    await page.getByRole('button', { name: 'Add 1' }).click();
    await expect(page.getByRole('region', { name: 'Medium grip bench press' })).toBeVisible();
}

test('logs a whole session', async ({ page }) => {
    await startSession(page, 'logger');
    await addBench(page);

    await page.getByLabel('Weight').fill('225');
    await page.getByLabel('Reps').fill('5');
    await page.getByLabel('RPE').fill('8');
    await page.getByRole('button', { name: 'Add set' }).click();
    await expect(page.getByRole('button', { name: 'Edit set 1' })).toContainText('225 × 5');
    await page.getByLabel('Reps').fill('3');
    await page.getByRole('button', { name: 'Add set' }).click();
    await expect(page.getByRole('button', { name: 'Edit set 2' })).toContainText('225 × 3');

    await page.getByRole('button', { name: 'Edit set 2' }).click();
    await page.getByRole('dialog').getByLabel('Weight').fill('235.5');
    await page.getByRole('dialog').getByLabel('Notes').fill('Paused');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('button', { name: 'Edit set 2' })).toContainText('235.5 × 3');
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByRole('button', { name: 'Delete set' }).click();
    await expect(page.getByRole('button', { name: 'Edit set 2' })).toBeHidden();

    await page.getByRole('button', { name: 'Medium grip bench press actions' }).click();
    await page.getByRole('menuitem', { name: 'Notes and tags' }).click();
    await page.getByLabel('Notes').fill('Wider grip');
    await page.getByLabel('Tags').fill('Belt, paused');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Wider grip')).toBeVisible();
    await expect(page.getByText('belt', { exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Medium grip bench press actions' }).click();
    await page.getByRole('menuitem', { name: 'Share with everyone' }).click();
    await expect(page.getByText('Shared', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Finish' }).click();
    await page.getByRole('dialog').getByLabel('RPE').fill('8.5');
    await page.getByRole('dialog').getByRole('button', { name: 'Finish' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('In progress')).toBeHidden();
    await expect(page.getByText('RPE 8.5')).toBeVisible();

    await page.getByRole('link', { name: 'Medium grip bench press' }).click();
    await expect(page.getByRole('img', { name: /Estimated max over time/ })).toBeVisible();
});

test('connects YouTube and uploads a video', async ({ page }) => {
    await page.route('https://i.ytimg.com/**', (route) => route.fulfill({ status: 404 }));
    await startSession(page, 'filmer');
    await addBench(page);
    await page.getByRole('link', { name: 'Connect YouTube to add videos' }).click();
    await expect(page.getByText('YouTube is connected')).toBeVisible();
    await expect(page).toHaveURL(/\/sessions\/\d+$/);

    await page.getByLabel('Video', { exact: true }).setInputFiles({
        name: 'lift.mp4',
        mimeType: 'video/mp4',
        buffer: Buffer.from('not really a video'),
    });
    await expect(page.getByText('Video uploaded')).toBeVisible();
    await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ body: '' }));
    await page.getByRole('button', { name: 'Play Medium grip bench press' }).click();
    await expect(page.locator('iframe')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove video' })).toBeHidden();
    await page.reload();

    await page.getByRole('button', { name: 'Remove video' }).click();
    await page
        .getByRole('dialog')
        .or(page.getByRole('alertdialog'))
        .getByText('Remove video')
        .click();
    await expect(page.getByText('Video removed')).toBeVisible();
});

test('offers to connect YouTube again once the access is gone', async ({ page }) => {
    await startSession(page, 'revoker');
    await addBench(page);
    await page.getByRole('link', { name: 'Connect YouTube to add videos' }).click();
    await expect(page.getByRole('button', { name: 'Add video' })).toBeVisible();

    await page.route('**/api/logs/*/videos', async (route) => {
        await page.route('**/api/auth/me', async (me) => {
            const { user } = await (await me.fetch()).json();
            await me.fulfill({ json: { user: { ...user, youtubeConnected: false } } });
        });
        await route.fulfill({ status: 409, json: { error: 'Connect your YouTube account.' } });
    });
    await page.getByLabel('Video', { exact: true }).setInputFiles({
        name: 'lift.mp4',
        mimeType: 'video/mp4',
        buffer: Buffer.from('not really a video'),
    });
    await expect(page.getByText('Connect your YouTube account.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Connect YouTube to add videos' })).toBeVisible();
});

test('deletes a session', async ({ page }) => {
    await startSession(page, 'deleter');
    await page.getByRole('button', { name: 'Session actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete session' }).click();
    await expect(page.getByText('No sessions yet')).toBeVisible();
});
