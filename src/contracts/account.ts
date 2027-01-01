import { z } from 'zod';
import { username } from './community.ts';
import { pageQuery } from './page.ts';

export const apiKey = z.strictObject({ name: z.string().trim().min(1).max(80) });

export const accessCode = z.strictObject({
    name: z.string().trim().min(1).max(80),
    code: z.string().trim().min(1).max(80),
});
export type AccessCode = z.infer<typeof accessCode>;

const personName = z.string().trim().max(80);

export const profileChange = z
    .strictObject({
        username,
        firstName: personName,
        lastName: personName,
        bio: z.string().trim().max(500),
        birthDate: z.iso.date().nullable(),
        weight: z.number().positive().max(2000).nullable(),
    })
    .partial();
export type ProfileChange = z.infer<typeof profileChange>;

export const goodbye = z.strictObject({
    reason: z.string().trim().max(200),
    feedback: z.string().trim().max(1000),
});
export type Goodbye = z.infer<typeof goodbye>;

const email = z.email().trim().toLowerCase();
export const newUser = z.strictObject({
    email,
    username,
    firstName: personName,
    lastName: personName,
});
export type NewUser = z.infer<typeof newUser>;

export const userChange = profileChange
    .extend({ email, role: z.enum(['user', 'admin']) })
    .partial()
    .refine((value) => Object.keys(value).length > 0);
export type UserChange = z.infer<typeof userChange>;

export const adminQuery = pageQuery.extend({ q: z.string().trim().max(100).default('') });
