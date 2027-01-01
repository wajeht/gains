import { Hono } from 'hono';
import { exercise } from '../../../contracts/library.ts';
import { pageQuery } from '../../../contracts/page.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody, queryInput } from '../validate.ts';

export function createExercisesRoutes({ exercises }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(exercises.list(c.var.user.id)))
        .get('/:id', idParam(), (c) =>
            c.json(exercises.get(c.var.user.id, c.req.valid('param').id)),
        )
        .get('/:id/history', idParam(), queryInput(pageQuery), (c) => {
            const { id } = c.req.valid('param');
            return c.json(exercises.history(c.var.user.id, id, c.req.valid('query').page));
        })
        .post('/', jsonBody(exercise), (c) =>
            c.json(exercises.create(c.var.user.id, c.req.valid('json')), 201),
        )
        .put('/:id', idParam(), jsonBody(exercise), (c) => {
            const { id } = c.req.valid('param');
            return c.json(exercises.update(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(exercises.remove(c.var.user.id, c.req.valid('param').id)),
        );
}
