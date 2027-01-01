import { z } from 'zod';

export const pageSize = 20;

export const pageQuery = z.object({ page: z.coerce.number().int().min(1).default(1) });
export type PageQuery = z.input<typeof pageQuery>;

export interface Page<T> {
    readonly rows: T[];
    readonly total: number;
    readonly pages: number;
}

export function createPage<T>(rows: T[], total: number): Page<T> {
    return { rows, total, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function pageOffset(page: number) {
    return (page - 1) * pageSize;
}
