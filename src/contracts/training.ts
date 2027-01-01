import { z } from 'zod';
import { name, notes, rowId } from './library.ts';

const time = z.int().positive();
const rpe = z.number().min(1).max(10).nullable();

/** How the user feels and what they ate. Everything is optional. */
export const checkInValues = z.strictObject({
    bodyWeight: z.number().positive().max(2000).nullable().optional(),
    sleepHours: z.number().min(0).max(24).nullable().optional(),
    stress: z.int().min(1).max(10).nullable().optional(),
    caffeine: z.int().min(0).max(5000).nullable().optional(),
    calories: z.int().min(0).max(50000).nullable().optional(),
    preWorkoutCalories: z.int().min(0).max(50000).nullable().optional(),
});
export type CheckInValues = z.infer<typeof checkInValues>;

export const newSession = z.strictObject({
    name,
    blockId: rowId.nullable(),
    startedAt: time,
    checkIn: checkInValues,
});
export type NewSession = z.infer<typeof newSession>;

export const sessionChange = newSession
    .extend({ notes, endedAt: time.nullable(), rpe })
    .partial()
    .refine((value) => Object.keys(value).length > 0);
export type SessionChange = z.infer<typeof sessionChange>;

export const newLogs = z.strictObject({ exerciseIds: z.array(rowId).min(1).max(50) });

const tag = z.string().trim().toLowerCase().min(1).max(40);
export const logChange = z
    .strictObject({ notes, private: z.boolean(), tags: z.array(tag).max(20) })
    .partial()
    .refine((value) => Object.keys(value).length > 0);
export type LogChange = z.infer<typeof logChange>;

export const workoutSet = z.strictObject({
    reps: z.int().min(1).max(1000),
    weight: z.number().min(0).max(5000),
    rpe,
    notes,
});
export type WorkoutSet = z.infer<typeof workoutSet>;
