import { Hono } from 'hono';
import { pageQuery } from '../../../contracts/page.ts';
import { newLogs, newSession, sessionChange } from '../../../contracts/training.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody, queryInput } from '../validate.ts';

export function createSessionsRoutes({ sessions, logs }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', queryInput(pageQuery), (c) =>
            c.json(sessions.list(c.var.user.id, c.req.valid('query').page)),
        )
        .get('/:id', idParam(), (c) => c.json(sessions.get(c.var.user.id, c.req.valid('param').id)))
        .post('/', jsonBody(newSession), (c) =>
            c.json(sessions.create(c.var.user.id, c.req.valid('json')), 201),
        )
        .patch('/:id', idParam(), jsonBody(sessionChange), (c) => {
            const { id } = c.req.valid('param');
            return c.json(sessions.update(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(sessions.remove(c.var.user.id, c.req.valid('param').id)),
        )
        .post('/:id/logs', idParam(), jsonBody(newLogs), (c) => {
            const { id } = c.req.valid('param');
            const { exerciseIds } = c.req.valid('json');
            return c.json(logs.create(c.var.user.id, id, exerciseIds), 201);
        });
}
