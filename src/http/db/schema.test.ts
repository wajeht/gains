import { expect, onTestFinished, test } from 'bun:test';
import { getTableName, is } from 'drizzle-orm';
import { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { openDatabase } from './index.ts';
import * as schema from './schema.ts';

function openTestDatabase() {
    const db = openDatabase(':memory:');
    onTestFinished(() => db.$client.close());
    return db;
}

test('the migrations create every table', () => {
    const db = openTestDatabase();
    for (const table of Object.values(schema)) {
        if (is(table, SQLiteTable)) expect(db.select().from(table).all()).toEqual([]);
    }
});

test('deleting a user deletes everything they own', () => {
    const db = openTestDatabase();
    const row = { userId: 1, name: 'x' };
    db.insert(schema.users)
        .values([
            { email: 'a@example.com', username: 'a' },
            { email: 'b@example.com', username: 'b' },
        ])
        .run();
    db.insert(schema.logins).values({ tokenHash: 'x', userId: 1, expiresAt: 1 }).run();
    db.insert(schema.apiKeys)
        .values({ ...row, keyHash: 'x', ending: 'x' })
        .run();
    db.insert(schema.blocks)
        .values({ ...row, startsOn: '2026-01-01' })
        .run();
    db.insert(schema.categories).values(row).run();
    db.insert(schema.exercises)
        .values({ ...row, categoryId: 1 })
        .run();
    db.insert(schema.sessions)
        .values({ ...row, blockId: 1, startedAt: 1 })
        .run();
    db.insert(schema.logs).values({ sessionId: 1, exerciseId: 1 }).run();
    db.insert(schema.sets).values({ logId: 1, reps: 5, weight: 100 }).run();
    db.insert(schema.tags).values({ logId: 1, name: 'x' }).run();
    db.insert(schema.videos).values({ logId: 1, youtubeId: 'x' }).run();
    db.insert(schema.checkIns).values({ userId: 1, sessionId: 1, recordedAt: 1 }).run();
    db.insert(schema.comments).values({ userId: 2, sessionId: 1, body: 'x' }).run();
    db.insert(schema.follows).values({ followerId: 2, followingId: 1 }).run();
    db.insert(schema.messages).values({ senderId: 2, recipientId: 1, body: 'x' }).run();
    db.insert(schema.accessCodes)
        .values({ ...row, code: 'x' })
        .run();

    db.$client.run('DELETE FROM users WHERE id = 1');

    for (const table of Object.values(schema)) {
        if (!is(table, SQLiteTable)) continue;
        expect(db.select().from(table).all(), getTableName(table)).toHaveLength(
            table === schema.users ? 1 : 0,
        );
    }
});

test('an exercise with logs stays', () => {
    const db = openTestDatabase();
    db.insert(schema.users).values({ email: 'a@example.com', username: 'a' }).run();
    db.insert(schema.categories).values({ userId: 1, name: 'x' }).run();
    db.insert(schema.exercises).values({ userId: 1, categoryId: 1, name: 'x' }).run();
    db.insert(schema.sessions).values({ userId: 1, name: 'x', startedAt: 1 }).run();
    db.insert(schema.logs).values({ sessionId: 1, exerciseId: 1 }).run();
    expect(() => db.$client.run('DELETE FROM exercises')).toThrow('FOREIGN KEY');
});
