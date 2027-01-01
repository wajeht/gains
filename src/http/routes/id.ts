import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { rejectInvalid } from '../errors.ts';

const id = z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().positive());

export function idParam() {
    return zValidator('param', z.object({ id }), (result) => {
        if (!result.success) rejectInvalid('Invalid ID.');
    });
}

export function usernameParam() {
    return zValidator(
        'param',
        z.object({ username: z.string().toLowerCase().max(30) }),
        (result) => {
            if (!result.success) rejectInvalid('Invalid username.');
        },
    );
}
