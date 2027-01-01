import { Hono } from 'hono';
import { message } from '../../../contracts/community.ts';
import { pageQuery } from '../../../contracts/page.ts';
import type { AppContext } from '../../context.ts';
import { usernameParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody, queryInput } from '../validate.ts';

export function createMessagesRoutes({ messages }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) =>
            c.json({
                unread: messages.countUnread(c.var.user.id),
                conversations: messages.conversations(c.var.user.id),
            }),
        )
        .get('/:username', usernameParam(), queryInput(pageQuery), (c) => {
            const { username } = c.req.valid('param');
            return c.json(messages.list(c.var.user.id, username, c.req.valid('query').page));
        })
        .post('/:username', usernameParam(), jsonBody(message), (c) => {
            const { username } = c.req.valid('param');
            return c.json(messages.send(c.var.user.id, username, c.req.valid('json').body), 201);
        })
        .put('/:username/read', usernameParam(), (c) =>
            c.json(messages.markRead(c.var.user.id, c.req.valid('param').username)),
        );
}
