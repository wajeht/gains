import { Hono } from 'hono';
import { goodbye, profileChange } from '../../../contracts/account.ts';
import type { AppContext } from '../../context.ts';
import type { UserEnv } from '../middleware.ts';
import { jsonBody } from '../validate.ts';

export function createAccountRoutes({ account }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', (c) => c.json(account.get(c.var.user)))
        .patch('/', jsonBody(profileChange), (c) =>
            c.json(account.update(c.var.user, c.req.valid('json'))),
        )
        .delete('/', jsonBody(goodbye), (c) => {
            account.remove(c.var.user, c.req.valid('json'));
            return c.json({ user: null });
        })
        .delete('/data', (c) => {
            account.removeData(c.var.user.id);
            return c.json({ id: c.var.user.id });
        })
        .get('/export', (c) => {
            const day = new Date().toISOString().slice(0, 10);
            c.header('Content-Type', 'application/zip');
            c.header('Content-Disposition', `attachment; filename="gains-${day}.zip"`);
            return c.body(Uint8Array.from(account.export(c.var.user)).buffer);
        });
}
