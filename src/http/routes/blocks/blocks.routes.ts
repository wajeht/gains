import { Hono } from 'hono';
import { block } from '../../../contracts/library.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createBlocksRoutes({ blocks }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(blocks.list(c.var.user.id)))
        .get('/:id', idParam(), (c) => c.json(blocks.get(c.var.user.id, c.req.valid('param').id)))
        .post('/', jsonBody(block), (c) =>
            c.json(blocks.create(c.var.user.id, c.req.valid('json')), 201),
        )
        .put('/:id', idParam(), jsonBody(block), (c) => {
            const { id } = c.req.valid('param');
            return c.json(blocks.update(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(blocks.remove(c.var.user.id, c.req.valid('param').id)),
        );
}
