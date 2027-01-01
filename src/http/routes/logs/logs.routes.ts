import { Hono } from 'hono';
import { logChange, workoutSet } from '../../../contracts/training.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createLogsRoutes({ logs, sets }: AppContext) {
    return new Hono<UserEnv>()
        .patch('/:id', idParam(), jsonBody(logChange), (c) => {
            const { id } = c.req.valid('param');
            return c.json(logs.update(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(logs.remove(c.var.user.id, c.req.valid('param').id)),
        )
        .post('/:id/sets', idParam(), jsonBody(workoutSet), (c) => {
            const { id } = c.req.valid('param');
            return c.json(sets.create(c.var.user.id, id, c.req.valid('json')), 201);
        });
}
