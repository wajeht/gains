import { z } from 'zod';
import { pageQuery } from './page.ts';

export const username = z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => /^[a-z0-9_.-]{3,30}$/.test(value), {
        error: 'A username has 3 to 30 letters, numbers, dots, dashes or underscores.',
    });

export const feedQuery = pageQuery.extend({
    people: z.enum(['everyone', 'following']).default('everyone'),
});
export const comment = z.strictObject({ body: z.string().trim().min(1).max(1000) });
export const message = z.strictObject({ body: z.string().trim().min(1).max(2000) });
