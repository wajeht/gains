import { Hono } from 'hono';
import { z } from 'zod';
import { rowId } from '../../../contracts/library.ts';
import { pageQuery } from '../../../contracts/page.ts';
import { videoLimit } from '../../../contracts/videos.ts';
import type { AppContext } from '../../context.ts';
import { rejectInvalid } from '../../errors.ts';
import { idParam } from '../id.ts';
import type { UserEnv } from '../middleware.ts';
import { queryInput } from '../validate.ts';

const listQuery = pageQuery.extend({ userId: z.coerce.number().pipe(rowId) });

export function createVideosRoutes({ videos }: AppContext) {
    return new Hono<UserEnv>()
        .get('/', queryInput(listQuery), (c) => {
            const { userId, page } = c.req.valid('query');
            return c.json(videos.list(c.var.user.id, userId, page));
        })
        .delete('/:id', idParam(), (c) =>
            c.json(videos.remove(c.var.user.id, c.req.valid('param').id)),
        );
}

/** The request body is the video file itself. */
export function createUploadRoutes({ videos }: AppContext) {
    return new Hono<UserEnv>().post('/:id/videos', idParam(), async (c) => {
        const type = c.req.header('Content-Type') ?? '';
        const size = Number(c.req.header('Content-Length'));
        const body = c.req.raw.body;
        if (!type.startsWith('video/') || !size || !body) rejectInvalid('Choose a video.');
        if (size > videoLimit) rejectInvalid('Choose a video under 95 MB.');
        const { id } = c.req.valid('param');
        return c.json(await videos.upload(c.var.user, id, { type, size, body }), 201);
    });
}
