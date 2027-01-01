import { Hono } from 'hono';
import { comment } from '../../../contracts/community.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createCommentsRoutes({ comments }: AppContext) {
    return new Hono<UserEnv>().delete('/:id', idParam(), (c) =>
        c.json(comments.remove(c.var.user.id, c.req.valid('param').id)),
    );
}

export function createSessionCommentsRoutes({ comments }: AppContext) {
    return new Hono<UserEnv>()
        .get('/:id/comments', idParam(), (c) =>
            c.json(comments.list(c.var.user.id, c.req.valid('param').id)),
        )
        .post('/:id/comments', idParam(), jsonBody(comment), (c) => {
            const { id } = c.req.valid('param');
            return c.json(comments.create(c.var.user.id, id, c.req.valid('json').body), 201);
        });
}
