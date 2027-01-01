import { z } from 'zod';
import { pageQuery } from './page.ts';
import { checkInValues } from './training.ts';

export const checkInKinds = ['weight', 'calories', 'recovery'] as const;
export type CheckInKind = (typeof checkInKinds)[number];

export const checkIn = checkInValues
    .extend({ recordedAt: z.int().positive() })
    .refine(
        (value) =>
            Object.entries(value).some(([key, entry]) => key !== 'recordedAt' && entry !== null),
        { error: 'Fill in at least one value.' },
    );
export type CheckIn = z.infer<typeof checkIn>;

export const checkInKind = z.object({ kind: z.enum(checkInKinds) });
export const checkInQuery = pageQuery.extend(checkInKind.shape);
