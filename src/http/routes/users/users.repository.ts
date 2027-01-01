import { eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/index.ts';
import { categories, exercises, users } from '../../db/schema.ts';
import { starterExercises } from '../exercises/starter.ts';

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

/** What everyone may see of a user, for nested queries and for plain ones. */
export const publicColumns = {
    id: true,
    username: true,
    firstName: true,
    lastName: true,
    pictureUrl: true,
} as const;
export const publicUser = {
    id: users.id,
    username: users.username,
    firstName: users.firstName,
    lastName: users.lastName,
    pictureUrl: users.pictureUrl,
};

export function createUsersRepository(db: Database) {
    return {
        get: (id: number) => db.select().from(users).where(eq(users.id, id)).get(),
        findByEmail: (email: string) => db.select().from(users).where(eq(users.email, email)).get(),
        findByUsername: (username: string) =>
            db.select().from(users).where(eq(users.username, username)).get(),
        create: (value: NewUser) =>
            db.transaction((tx) => {
                const user = tx.insert(users).values(value).returning().get();
                for (const [category, names] of Object.entries(starterExercises)) {
                    const { id: categoryId } = tx
                        .insert(categories)
                        .values({ userId: user.id, name: category })
                        .returning()
                        .get();
                    tx.insert(exercises)
                        .values(names.map((name) => ({ userId: user.id, categoryId, name })))
                        .run();
                }
                return user;
            }),
        /** `birthday` is a month and a day, such as 12-31. */
        bornOn: (birthday: string) =>
            db
                .select()
                .from(users)
                .where(sql`substr(${users.birthDate}, 6) = ${birthday}`)
                .all(),
        remove: (id: number) => db.delete(users).where(eq(users.id, id)).run(),
        update: (id: number, value: Partial<NewUser>) =>
            db.update(users).set(value).where(eq(users.id, id)).returning().get(),
    };
}

export type UsersRepository = ReturnType<typeof createUsersRepository>;
