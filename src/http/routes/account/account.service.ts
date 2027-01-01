import { strToU8, zipSync } from 'fflate';
import type { Goodbye, ProfileChange } from '../../../contracts/account.ts';
import { csv, isoTime } from '../../csv.ts';
import { rejectConflict, rejectMissing } from '../../errors.ts';
import type { Mailer } from '../../mailer.ts';
import type { User, UsersRepository } from '../users/users.repository.ts';
import type { createAccountRepository } from './account.repository.ts';

function account(user: User) {
    const { youtubeToken, ...rest } = user;
    return { ...rest, youtubeConnected: !!youtubeToken };
}

export function createAccountService({
    repository,
    users,
    mailer,
    adminEmail,
}: {
    repository: ReturnType<typeof createAccountRepository>;
    users: UsersRepository;
    mailer: Mailer;
    adminEmail: string;
}) {
    return {
        get: account,
        update(user: User, value: ProfileChange) {
            const namesake = value.username && users.findByUsername(value.username);
            if (namesake && namesake.id !== user.id) rejectConflict('This username is taken.');
            return account(users.update(user.id, value) ?? rejectMissing('account'));
        },
        removeData: repository.removeData,
        remove(user: User, { reason, feedback }: Goodbye) {
            users.remove(user.id);
            if (!adminEmail || !(reason || feedback)) return;
            void mailer.send({
                to: adminEmail,
                subject: 'Someone deleted their account',
                text: `Reason: ${reason || 'not given'}\nFeedback: ${feedback || 'not given'}`,
            });
        },
        /** A zip with a CSV of each kind of data. */
        export({ id }: User) {
            const tables = {
                sessions: repository.sessions(id).map((row) => ({
                    ...row,
                    startedAt: isoTime(row.startedAt),
                    endedAt: isoTime(row.endedAt),
                })),
                logs: repository.logs(id),
                sets: repository
                    .sets(id)
                    .map((row) => ({ ...row, startedAt: isoTime(row.startedAt) })),
                videos: repository.videos(id),
                exercises: repository.exercises(id),
                blocks: repository.blocks(id),
                'check-ins': repository
                    .checkIns(id)
                    .map((row) => ({ ...row, recordedAt: isoTime(row.recordedAt) })),
                comments: repository
                    .comments(id)
                    .map((row) => ({ ...row, createdAt: isoTime(row.createdAt) })),
                'access-codes': repository.accessCodes(id),
            };
            const files = Object.entries(tables).map(
                ([name, rows]) => [name + '.csv', strToU8(csv(rows))] as const,
            );
            return zipSync(Object.fromEntries(files));
        },
    };
}
