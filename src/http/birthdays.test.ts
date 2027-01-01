import { expect, test } from 'bun:test';
import { setupApp } from '../test/helpers/app.ts';
import { nextRun } from './birthdays.ts';

test('congratulates people born on this day, whatever the year', async () => {
    const { signIn, context, mailer } = setupApp();
    await (await signIn('ana')).patch('account', { birthDate: '1990-12-31' });
    await (await signIn('ben')).patch('account', { birthDate: '1990-12-30' });
    await signIn('cleo');
    await context.birthdays.congratulate(new Date(2026, 11, 31));
    expect(mailer.send).toHaveBeenCalledTimes(1);
    expect(mailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'ana@example.com', subject: 'Happy birthday' }),
    );
});

test('runs every morning', () => {
    expect(nextRun(new Date(2026, 11, 31, 8))).toEqual(new Date(2026, 11, 31, 9));
    expect(nextRun(new Date(2026, 11, 31, 9))).toEqual(new Date(2027, 0, 1, 9));
});
