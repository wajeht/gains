import { validator } from 'hono/validator';
import { z } from 'zod';

export const recordId = z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().positive());

export function idParam(error = 'Invalid ID.') {
    return validator('param', (value, c) => {
        const id = recordId.safeParse(value.id);
        return id.success ? { id: id.data } : c.json({ error }, 400);
    });
}
