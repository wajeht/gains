import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

const id = z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().positive());

export function idParam() {
    return zValidator('param', z.object({ id }), (result, c) => {
        if (!result.success) return c.json({ error: 'Invalid ID.' }, 400);
    });
}

export function usernameParam() {
    return zValidator('param', z.object({ username: z.string().toLowerCase().max(30) }));
}
