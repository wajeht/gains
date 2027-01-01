import { zValidator } from '@hono/zod-validator';
import type { Context } from 'hono';
import type { z } from 'zod';

interface Result {
    readonly success: boolean;
    readonly error?: { readonly issues: readonly z.core.$ZodIssue[] };
}

/** Says which field to look at, as zod's own messages are for developers. */
function rejectInvalid({ success, error }: Result, c: Context) {
    if (success) return;
    const issue = error?.issues[0];
    const field = issue?.path.join('.');
    const message = field ? `Check the ${field}.` : 'Invalid request.';
    return c.json({ error: issue?.code === 'custom' ? issue.message : message }, 400);
}

export function jsonBody<T extends z.ZodType>(schema: T) {
    return zValidator('json', schema, rejectInvalid);
}

export function queryInput<T extends z.ZodType>(schema: T) {
    return zValidator('query', schema, rejectInvalid);
}
