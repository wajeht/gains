import { and, asc, count, eq } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { categories, exercises } from '../../db/schema.ts';

export function createCategoriesRepository(db: Database) {
    const own = (userId: number, id: number) =>
        and(eq(categories.id, id), eq(categories.userId, userId));
    return {
        list: (userId: number) =>
            db
                .select({
                    id: categories.id,
                    name: categories.name,
                    exercises: count(exercises.id),
                })
                .from(categories)
                .leftJoin(exercises, eq(exercises.categoryId, categories.id))
                .where(eq(categories.userId, userId))
                .groupBy(categories.id)
                .orderBy(asc(categories.name))
                .all(),
        find: (userId: number, name: string) =>
            db
                .select({ id: categories.id })
                .from(categories)
                .where(and(eq(categories.userId, userId), eq(categories.name, name)))
                .get(),
        create: (userId: number, name: string) =>
            db.insert(categories).values({ userId, name }).returning().get(),
        update: (userId: number, id: number, name: string) =>
            db.update(categories).set({ name }).where(own(userId, id)).returning().get(),
        remove: (userId: number, id: number) =>
            db.delete(categories).where(own(userId, id)).returning({ id: categories.id }).get(),
        has: (userId: number, id: number) =>
            !!db.select({ id: categories.id }).from(categories).where(own(userId, id)).get(),
        isUsed: (id: number) =>
            !!db
                .select({ id: exercises.id })
                .from(exercises)
                .where(eq(exercises.categoryId, id))
                .get(),
    };
}

export type CategoriesRepository = ReturnType<typeof createCategoriesRepository>;
