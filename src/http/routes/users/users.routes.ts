import { Hono } from 'hono';
import { pageQuery } from '../../../contracts/page.ts';
import type { AppContext } from '../../context.ts';
import { usernameParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { queryInput } from '../validate.ts';

export function createUsersRoutes({ users }: AppContext) {
    return new Hono<UserEnv>()
        .get('/:username', usernameParam(), (c) =>
            c.json(users.profile(c.var.user.id, c.req.valid('param').username)),
        )
        .get('/:username/sessions', usernameParam(), queryInput(pageQuery), (c) =>
            c.json(users.sessions(c.req.valid('param').username, c.req.valid('query').page)),
        )
        .get('/:username/followers', usernameParam(), (c) =>
            c.json(users.followers(c.req.valid('param').username)),
        )
        .get('/:username/following', usernameParam(), (c) =>
            c.json(users.following(c.req.valid('param').username)),
        )
        .put('/:username/follow', usernameParam(), (c) =>
            c.json(users.follow(c.var.user.id, c.req.valid('param').username)),
        )
        .delete('/:username/follow', usernameParam(), (c) =>
            c.json(users.unfollow(c.var.user.id, c.req.valid('param').username)),
        )
        .delete('/:username/follower', usernameParam(), (c) =>
            c.json(users.removeFollower(c.var.user.id, c.req.valid('param').username)),
        );
}
