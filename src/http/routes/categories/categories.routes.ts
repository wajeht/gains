import { Hono } from 'hono';
import { category } from '../../../contracts/library.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createCategoriesRoutes({ categories }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(categories.list(c.var.user.id)))
        .post('/', jsonBody(category), (c) =>
            c.json(categories.create(c.var.user.id, c.req.valid('json').name), 201),
        )
        .put('/:id', idParam(), jsonBody(category), (c) => {
            const { id } = c.req.valid('param');
            return c.json(categories.rename(c.var.user.id, id, c.req.valid('json').name));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(categories.remove(c.var.user.id, c.req.valid('param').id)),
        );
}
