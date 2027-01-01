import { Hono } from 'hono';
import { feedQuery } from '../../../contracts/community.ts';
import type { AppContext } from '../../context.ts';
import type { UserEnv } from '../middleware.ts';
import { queryInput } from '../validate.ts';

export function createFeedRoutes({ sessions }: AppContext) {
    return new Hono<UserEnv>().get('/', queryInput(feedQuery), (c) => {
        const { people, page } = c.req.valid('query');
        return c.json(sessions.feed(c.var.user.id, people, page));
    });
}
