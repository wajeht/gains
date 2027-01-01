import type { Logger } from './logger.ts';
import type { Mailer } from './mailer.ts';
import type { UsersRepository } from './routes/users/users.repository.ts';

const sendAtHour = 9;

export function nextRun(now: Date) {
    const next = new Date(now);
    next.setHours(sendAtHour, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    return next;
}

/** Congratulates people every morning. */
export function createBirthdays({
    users,
    mailer,
    logger,
}: {
    users: UsersRepository;
    mailer: Mailer;
    logger: Logger;
}) {
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function congratulate(today: Date) {
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        for (const { email, firstName, username } of users.bornOn(`${month}-${day}`)) {
            await mailer.send({
                to: email,
                subject: 'Happy birthday',
                text: `Hi ${firstName || username},\n\nHappy birthday! Have a strong year.\n\nGains`,
            });
        }
    }

    function schedule() {
        const now = new Date();
        timer = setTimeout(
            async () => {
                schedule();
                try {
                    await congratulate(new Date());
                } catch (error) {
                    logger.error('birthdays.failed', { reason: String(error) });
                }
            },
            nextRun(now).getTime() - now.getTime(),
        );
    }

    return { congratulate, start: schedule, stop: () => clearTimeout(timer) };
}
