import { z } from 'zod';

export const name = z.string().trim().min(1).max(160);
export const notes = z.string().trim().max(5000);
export const rowId = z.int().positive();

export const category = z.strictObject({ name });

export const exercise = z.strictObject({ name, categoryId: rowId });
export type Exercise = z.infer<typeof exercise>;

export const block = z
    .strictObject({
        name,
        description: notes,
        startsOn: z.iso.date(),
        endsOn: z.iso.date().nullable(),
    })
    .refine((value) => !value.endsOn || value.endsOn >= value.startsOn, {
        error: 'A block can’t end before it starts.',
    });
export type Block = z.infer<typeof block>;
