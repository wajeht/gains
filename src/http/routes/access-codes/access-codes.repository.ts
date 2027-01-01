import { and, asc, eq } from 'drizzle-orm';
import type { AccessCode } from '../../../contracts/account.ts';
import type { Database } from '../../db/index.ts';
import { accessCodes } from '../../db/schema.ts';

export function createAccessCodesRepository(db: Database) {
    return {
        list: (userId: number) =>
            db
                .select()
                .from(accessCodes)
                .where(eq(accessCodes.userId, userId))
                .orderBy(asc(accessCodes.name))
                .all(),
        create: (userId: number, value: AccessCode) =>
            db
                .insert(accessCodes)
                .values({ ...value, userId })
                .returning()
                .get(),
        remove: (userId: number, id: number) =>
            db
                .delete(accessCodes)
                .where(and(eq(accessCodes.id, id), eq(accessCodes.userId, userId)))
                .returning({ id: accessCodes.id })
                .get(),
    };
}
