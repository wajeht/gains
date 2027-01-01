import { Hono } from 'hono';
import { accessCode } from '../../../contracts/account.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createAccessCodesRoutes({ accessCodes }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(accessCodes.list(c.var.user.id)))
        .post('/', jsonBody(accessCode), (c) =>
            c.json(accessCodes.create(c.var.user.id, c.req.valid('json')), 201),
        )
        .delete('/:id', idParam(), (c) => {
            const row = accessCodes.remove(c.var.user.id, c.req.valid('param').id);
            return row ? c.json(row) : c.json({ error: 'This code no longer exists.' }, 404);
        });
}
