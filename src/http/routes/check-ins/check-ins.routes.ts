import { Hono } from 'hono';
import { checkIn, checkInKind, checkInQuery } from '../../../contracts/check-ins.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody, queryInput } from '../validate.ts';

export function createCheckInsRoutes({ checkIns }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', queryInput(checkInQuery), (c) => {
            const { kind, page } = c.req.valid('query');
            return c.json(checkIns.list(c.var.user.id, kind, page));
        })
        .get('/csv', queryInput(checkInKind), (c) => {
            const { kind } = c.req.valid('query');
            c.header('Content-Type', 'text/csv; charset=utf-8');
            c.header('Content-Disposition', `attachment; filename="gains-${kind}.csv"`);
            return c.body(checkIns.csv(c.var.user.id, kind));
        })
        .post('/', jsonBody(checkIn), (c) =>
            c.json(checkIns.create(c.var.user.id, c.req.valid('json')), 201),
        )
        .delete('/:id', idParam(), (c) =>
            c.json(checkIns.remove(c.var.user.id, c.req.valid('param').id)),
        );
}
