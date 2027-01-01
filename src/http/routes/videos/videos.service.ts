import { rejectConflict, rejectMissing } from '../../errors.ts';
import type { Google } from '../../google.ts';
import type { createKeyCipher } from '../../secret.ts';
import type { LogsRepository } from '../logs/logs.repository.ts';
import type { User, UsersRepository } from '../users/users.repository.ts';
import type { createVideosRepository } from './videos.repository.ts';

interface Upload {
    readonly type: string;
    readonly size: number;
    readonly body: ReadableStream<Uint8Array>;
}

export function createVideosService({
    repository,
    logs,
    users,
    google,
    cipher,
}: {
    repository: ReturnType<typeof createVideosRepository>;
    logs: LogsRepository;
    users: UsersRepository;
    google: Google;
    cipher: ReturnType<typeof createKeyCipher>;
}) {
    return {
        list: (viewerId: number, userId: number, page: number) =>
            repository.list(userId, viewerId === userId, page),
        /** The video goes to the user's own YouTube channel. Gains only keeps its ID. */
        async upload(user: User, logId: number, upload: Upload) {
            const log = logs.find(user.id, logId) ?? rejectMissing('exercise');
            const accessToken =
                user.youtubeToken &&
                (await google.createAccessToken(cipher.decrypt(user.youtubeToken)));
            if (!accessToken) {
                users.update(user.id, { youtubeToken: null });
                rejectConflict('Connect your YouTube account to upload videos.');
            }
            const title = log.exercise + ' - Workout';
            return repository.create(
                logId,
                await google.uploadVideo(accessToken, { ...upload, title }),
            );
        },
        /** Stays on YouTube, as Gains may only upload there. */
        remove(userId: number, id: number) {
            if (!repository.isOwn(userId, id)) rejectMissing('video');
            repository.remove(id);
            return { id };
        },
    };
}
