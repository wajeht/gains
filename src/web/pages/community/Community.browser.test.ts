import { expect, test, type Page } from '@playwright/test';
import { signIn } from '../../../test/helpers/browser.ts';

/** Shares a finished session and returns the username. */
async function shareSession(page: Page, name: string, title: string) {
    await signIn(page, name);
    const post = async (path: string, data: unknown) =>
        (await page.request.post('/api/' + path, { data })).json();
    const startedAt = Date.now() - 3_600_000;
    const { id } = await post('sessions', { name: title, blockId: null, startedAt, checkIn: {} });
    const [exercise] = await (await page.request.get('/api/exercises')).json();
    await post(`sessions/${id}/logs`, { exerciseIds: [exercise.id] });
    const session = await (await page.request.get('/api/sessions/' + id)).json();
    const logId = session.logs[0].id;
    await post(`logs/${logId}/sets`, { reps: 5, weight: 225, rpe: 8, notes: '' });
    await page.request.patch('/api/logs/' + logId, { data: { private: false } });
    await page.request.patch('/api/sessions/' + id, { data: { endedAt: Date.now() } });
    return session.user.username as string;
}

test('follows someone from the feed and comments on their session', async ({ page }) => {
    await shareSession(page, 'rosa', 'Rosa benches');
    await signIn(page, 'fan');
    await page.goto('/community');
    const card = page.getByRole('article').filter({ hasText: 'Rosa benches' });
    await expect(card).toContainText('225 × 5');
    await card.getByRole('link', { name: 'Comment' }).click();
    await page.getByLabel('Comment', { exact: true }).fill('Well done!');
    await page.getByRole('button', { name: 'Comment', exact: true }).click();
    await expect(page.getByRole('listitem').filter({ hasText: 'Well done!' })).toBeVisible();

    await page.getByRole('link', { name: 'rosa Lift' }).first().click();
    await page.getByRole('button', { name: 'Follow', exact: true }).click();
    await expect(page.getByText('1 follower ·')).toBeVisible();
    await page.getByRole('link', { name: 'Followers' }).click();
    await expect(page.getByRole('link', { name: 'fan Lift' })).toBeVisible();
    await page.goto('/community/following');
    await expect(page.getByRole('article')).toHaveCount(1);

    await signIn(page, 'rosa');
    await page.goto('/community');
    await page.getByRole('link', { name: 'Rosa benches' }).click();
    await page.getByRole('button', { name: 'Delete comment' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete comment' }).click();
    await expect(page.getByText('Well done!')).toBeHidden();
});

test('two people write to each other', async ({ page, browser }) => {
    const username = await shareSession(page, 'writer', 'Writing');
    const other = await browser.newPage({ baseURL: 'http://127.0.0.1:4173' });
    await signIn(other, 'reader');
    await other.goto('/search');
    await other.getByRole('searchbox').fill(username);
    await other.getByRole('link', { name: 'writer Lift' }).click();
    await other.getByRole('link', { name: 'Message', exact: true }).click();
    await other.getByLabel('Message', { exact: true }).fill('See you on Saturday?');
    await other.getByRole('button', { name: 'Send' }).click();
    await expect(other.getByText('See you on Saturday?')).toBeVisible();

    await page.goto('/sessions');
    await expect(page.getByLabel('1 unread').first()).toBeVisible();
    await page.getByRole('link', { name: 'Messages' }).first().click();
    await page.getByRole('link', { name: 'See you on Saturday?' }).click();
    await expect(page.getByLabel('1 unread')).toHaveCount(0);
    await page.getByLabel('Message', { exact: true }).fill('Yes!');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(other.getByText('Yes!')).toBeVisible({ timeout: 8000 });
    await other.close();
});
