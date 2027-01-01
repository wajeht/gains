import { Hono } from 'hono';
import { workoutSet } from '../../../contracts/training.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createSetsRoutes({ sets }: AppContext) {
    return new Hono<UserEnv>()
        .put('/:id', idParam(), jsonBody(workoutSet), (c) => {
            const { id } = c.req.valid('param');
            return c.json(sets.update(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(sets.remove(c.var.user.id, c.req.valid('param').id)),
        );
}
