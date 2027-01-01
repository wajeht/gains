import { Hono } from 'hono';
import { apiKey } from '../../../contracts/account.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createApiKeysRoutes({ apiKeys }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(apiKeys.list(c.var.user.id)))
        .post('/', jsonBody(apiKey), (c) =>
            c.json(apiKeys.create(c.var.user.id, c.req.valid('json').name), 201),
        )
        .delete('/:id', idParam(), (c) => {
            const row = apiKeys.remove(c.var.user.id, c.req.valid('param').id);
            return row ? c.json(row) : c.json({ error: 'This key no longer exists.' }, 404);
        });
}
