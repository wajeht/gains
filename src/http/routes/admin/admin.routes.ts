import { Hono } from 'hono';
import { adminQuery, newUser, userChange } from '../../../contracts/account.ts';
import type { AppContext } from '../../context.ts';
import { idParam } from '../id.ts';
import { requireAdmin, type UserEnv } from '../middleware.ts';
import { jsonBody, queryInput } from '../validate.ts';

export function createAdminRoutes({ admin }: AppContext) {
    return new Hono<UserEnv>()
        .use(requireAdmin)
        .get('/stats', (c) => c.json(admin.stats()))
        .get('/users', queryInput(adminQuery), (c) => {
            const { q, page } = c.req.valid('query');
            return c.json(admin.users(q, page));
        })
        .post('/users', jsonBody(newUser), (c) =>
            c.json(admin.createUser(c.req.valid('json')), 201),
        )
        .patch('/users/:id', idParam(), jsonBody(userChange), (c) => {
            const { id } = c.req.valid('param');
            return c.json(admin.updateUser(c.var.user.id, id, c.req.valid('json')));
        })
        .delete('/users/:id', idParam(), (c) =>
            c.json(admin.removeUser(c.var.user.id, c.req.valid('param').id)),
        )
        .get('/sessions', queryInput(adminQuery), (c) => {
            const { q, page } = c.req.valid('query');
            return c.json(admin.sessions(q, page));
        })
        .get('/videos', queryInput(adminQuery), (c) => {
            const { q, page } = c.req.valid('query');
            return c.json(admin.videos(q, page));
        });
}
