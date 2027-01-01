import { rejectInvalid, rejectMissing } from '../../errors.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import type { createMessagesRepository } from './messages.repository.ts';

export function createMessagesService({
    repository,
    users,
}: {
    repository: ReturnType<typeof createMessagesRepository>;
    users: UsersRepository;
}) {
    function findId(username: string) {
        return (users.findByUsername(username) ?? rejectMissing('person')).id;
    }
    return {
        conversations: repository.conversations,
        countUnread: repository.countUnread,
        list: (userId: number, username: string, page: number) =>
            repository.list(userId, findId(username), page),
        send(senderId: number, username: string, body: string) {
            const recipientId = findId(username);
            if (recipientId === senderId) rejectInvalid('You can’t message yourself.');
            return repository.create({ senderId, recipientId, body });
        },
        markRead(userId: number, username: string) {
            repository.markRead(userId, findId(username));
            return { unread: repository.countUnread(userId) };
        },
    };
}
