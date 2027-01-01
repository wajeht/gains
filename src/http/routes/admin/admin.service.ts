import type { NewUser, UserChange } from '../../../contracts/account.ts';
import { rejectConflict, rejectMissing } from '../../errors.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import type { createAdminRepository } from './admin.repository.ts';

export function createAdminService({
    repository,
    users,
}: {
    repository: ReturnType<typeof createAdminRepository>;
    users: UsersRepository;
}) {
    function rejectTaken({ email, username }: Partial<NewUser>, id?: number) {
        const sameEmail = email && users.findByEmail(email);
        if (sameEmail && sameEmail.id !== id) rejectConflict('This email is taken.');
        const sameName = username && users.findByUsername(username);
        if (sameName && sameName.id !== id) rejectConflict('This username is taken.');
    }
    return {
        stats: repository.stats,
        users: repository.users,
        sessions: repository.sessions,
        videos: repository.videos,
        createUser(value: NewUser) {
            rejectTaken(value);
            return { id: users.create(value).id };
        },
        updateUser(adminId: number, id: number, value: UserChange) {
            if (!users.get(id)) rejectMissing('person');
            rejectTaken(value, id);
            if (id === adminId && value.role === 'user') {
                rejectConflict('You can’t take away your own admin role.');
            }
            users.update(id, value);
            return { id };
        },
        removeUser(adminId: number, id: number) {
            if (!users.get(id)) rejectMissing('person');
            if (id === adminId) rejectConflict('Delete your own account in the settings.');
            users.remove(id);
            return { id };
        },
    };
}
