import { validator } from 'hono/validator';
import type { z } from 'zod';

export function jsonBody<T>(schema: z.ZodType<T>) {
    return validator('json', (value, c) => {
        const result = schema.safeParse(value);
        return result.success ? result.data : c.json({ error: 'Invalid request.' }, 400);
    });
}

export function queryInput<T>(schema: z.ZodType<T>) {
    return validator('query', (value, c) => {
        const result = schema.safeParse(value);
        return result.success ? result.data : c.json({ error: 'Invalid request.' }, 400);
    });
}
