import { rejectInvalid, rejectMissing } from '../../errors.ts';
import type { FollowsRepository } from '../follows/follows.repository.ts';
import type { SessionsRepository } from '../sessions/sessions.repository.ts';
import type { UsersRepository } from './users.repository.ts';

export function createUsersService({
    repository,
    follows,
    sessions,
}: {
    repository: UsersRepository;
    follows: FollowsRepository;
    sessions: SessionsRepository;
}) {
    function find(username: string) {
        return repository.findByUsername(username) ?? rejectMissing('person');
    }
    return {
        profile(viewerId: number, username: string) {
            const { id, firstName, lastName, pictureUrl, bio, weight, createdAt } = find(username);
            return {
                id,
                username,
                firstName,
                lastName,
                pictureUrl,
                bio,
                weight,
                joinedAt: createdAt,
                ...follows.counts(id),
                isSelf: id === viewerId,
                isFollowing: follows.has(viewerId, id),
                followsYou: follows.has(id, viewerId),
            };
        },
        sessions: (username: string, page: number) =>
            sessions.feed({ userId: find(username).id }, page),
        followers: (username: string) => follows.followers(find(username).id),
        following: (username: string) => follows.following(find(username).id),
        follow(userId: number, username: string) {
            const { id } = find(username);
            if (id === userId) rejectInvalid('You can’t follow yourself.');
            follows.create(userId, id);
            return { isFollowing: true };
        },
        unfollow(userId: number, username: string) {
            follows.remove(userId, find(username).id);
            return { isFollowing: false };
        },
        removeFollower(userId: number, username: string) {
            follows.remove(find(username).id, userId);
            return { followsYou: false };
        },
    };
}
