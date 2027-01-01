import { z } from 'zod';

export const apiKey = z.strictObject({ name: z.string().trim().min(1).max(80) });

export const accessCode = z.strictObject({
    name: z.string().trim().min(1).max(80),
    code: z.string().trim().min(1).max(80),
});
export type AccessCode = z.infer<typeof accessCode>;
