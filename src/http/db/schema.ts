import { sql } from 'drizzle-orm';
import {
    check,
    index,
    integer,
    primaryKey,
    real,
    sqliteTable,
    text,
    unique,
} from 'drizzle-orm/sqlite-core';

const id = () => integer('id').primaryKey({ autoIncrement: true });
const now = (name: string) =>
    integer(name)
        .notNull()
        .default(sql`(unixepoch('subsec') * 1000)`);
const dates = () => ({
    createdAt: now('created_at'),
    updatedAt: now('updated_at').$onUpdate(() => Date.now()),
});
const userId = (name = 'user_id') =>
    integer(name)
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' });
const notes = () => text('notes').notNull().default('');

export const users = sqliteTable(
    'users',
    {
        id: id(),
        email: text('email').notNull().unique(),
        username: text('username').notNull().unique(),
        role: text('role', { enum: ['user', 'admin'] })
            .notNull()
            .default('user'),
        firstName: text('first_name').notNull().default(''),
        lastName: text('last_name').notNull().default(''),
        bio: text('bio').notNull().default(''),
        birthDate: text('birth_date'),
        weight: real('weight'),
        pictureUrl: text('picture_url'),
        // Encrypted. Google only hands it out once, when the user connects YouTube.
        youtubeToken: text('youtube_token'),
        ...dates(),
    },
    (t) => [check('role_known', sql`${t.role} in ('user', 'admin')`)],
);

/** Signed-in browsers. Training sessions have their own table. */
export const logins = sqliteTable(
    'logins',
    {
        tokenHash: text('token_hash').primaryKey(),
        userId: userId(),
        expiresAt: integer('expires_at').notNull(),
        createdAt: now('created_at'),
    },
    (t) => [index('logins_user').on(t.userId)],
);

export const apiKeys = sqliteTable(
    'api_keys',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        keyHash: text('key_hash').notNull().unique(),
        ending: text('ending').notNull(),
        lastUsedAt: integer('last_used_at'),
        createdAt: now('created_at'),
    },
    (t) => [index('api_keys_user').on(t.userId)],
);

export const blocks = sqliteTable(
    'blocks',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        description: text('description').notNull().default(''),
        startsOn: text('starts_on').notNull(),
        endsOn: text('ends_on'),
        ...dates(),
    },
    (t) => [
        index('blocks_user').on(t.userId, t.startsOn),
        check('block_period', sql`${t.endsOn} is null or ${t.endsOn} >= ${t.startsOn}`),
    ],
);

export const categories = sqliteTable(
    'categories',
    { id: id(), userId: userId(), name: text('name').notNull(), ...dates() },
    (t) => [unique().on(t.userId, t.name)],
);

export const exercises = sqliteTable(
    'exercises',
    {
        id: id(),
        userId: userId(),
        categoryId: integer('category_id')
            .notNull()
            .references(() => categories.id),
        name: text('name').notNull(),
        ...dates(),
    },
    (t) => [unique().on(t.categoryId, t.name), index('exercises_user').on(t.userId, t.name)],
);

export const sessions = sqliteTable(
    'sessions',
    {
        id: id(),
        userId: userId(),
        blockId: integer('block_id').references(() => blocks.id, { onDelete: 'set null' }),
        name: text('name').notNull(),
        notes: notes(),
        startedAt: integer('started_at').notNull(),
        // Empty while the user is still training.
        endedAt: integer('ended_at'),
        rpe: real('rpe'),
        ...dates(),
    },
    (t) => [
        index('sessions_user').on(t.userId, t.startedAt),
        index('sessions_block').on(t.blockId),
        index('sessions_feed').on(t.endedAt),
        check('session_period', sql`${t.endedAt} is null or ${t.endedAt} >= ${t.startedAt}`),
    ],
);

/** One exercise within a session. */
export const logs = sqliteTable(
    'logs',
    {
        id: id(),
        sessionId: integer('session_id')
            .notNull()
            .references(() => sessions.id, { onDelete: 'cascade' }),
        exerciseId: integer('exercise_id')
            .notNull()
            .references(() => exercises.id),
        notes: notes(),
        private: integer('private', { mode: 'boolean' }).notNull().default(true),
        ...dates(),
    },
    (t) => [index('logs_session').on(t.sessionId), index('logs_exercise').on(t.exerciseId)],
);

export const sets = sqliteTable(
    'sets',
    {
        id: id(),
        logId: integer('log_id')
            .notNull()
            .references(() => logs.id, { onDelete: 'cascade' }),
        reps: integer('reps').notNull(),
        weight: real('weight').notNull(),
        rpe: real('rpe'),
        notes: notes(),
        ...dates(),
    },
    (t) => [
        index('sets_log').on(t.logId),
        check('set_numbers', sql`${t.reps} > 0 and ${t.weight} >= 0`),
    ],
);

export const tags = sqliteTable(
    'tags',
    {
        id: id(),
        logId: integer('log_id')
            .notNull()
            .references(() => logs.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
    },
    (t) => [unique().on(t.logId, t.name)],
);

export const videos = sqliteTable(
    'videos',
    {
        id: id(),
        logId: integer('log_id')
            .notNull()
            .references(() => logs.id, { onDelete: 'cascade' }),
        youtubeId: text('youtube_id').notNull().unique(),
        createdAt: now('created_at'),
    },
    (t) => [index('videos_log').on(t.logId)],
);

/** How the user felt and what they ate, on its own or as part of a session. */
export const checkIns = sqliteTable(
    'check_ins',
    {
        id: id(),
        userId: userId(),
        sessionId: integer('session_id')
            .unique()
            .references(() => sessions.id, { onDelete: 'cascade' }),
        recordedAt: integer('recorded_at').notNull(),
        bodyWeight: real('body_weight'),
        sleepHours: real('sleep_hours'),
        stress: integer('stress'),
        caffeine: integer('caffeine'),
        calories: integer('calories'),
        preWorkoutCalories: integer('pre_workout_calories'),
        ...dates(),
    },
    (t) => [index('check_ins_user').on(t.userId, t.recordedAt)],
);

export const comments = sqliteTable(
    'comments',
    {
        id: id(),
        sessionId: integer('session_id')
            .notNull()
            .references(() => sessions.id, { onDelete: 'cascade' }),
        userId: userId(),
        body: text('body').notNull(),
        createdAt: now('created_at'),
    },
    (t) => [index('comments_session').on(t.sessionId), index('comments_user').on(t.userId)],
);

export const follows = sqliteTable(
    'follows',
    {
        followerId: userId('follower_id'),
        followingId: userId('following_id'),
        createdAt: now('created_at'),
    },
    (t) => [
        primaryKey({ columns: [t.followerId, t.followingId] }),
        index('follows_following').on(t.followingId),
        check('not_yourself', sql`${t.followerId} <> ${t.followingId}`),
    ],
);

export const messages = sqliteTable(
    'messages',
    {
        id: id(),
        senderId: userId('sender_id'),
        recipientId: userId('recipient_id'),
        body: text('body').notNull(),
        readAt: integer('read_at'),
        createdAt: now('created_at'),
    },
    (t) => [
        index('messages_sent').on(t.senderId, t.recipientId, t.id),
        index('messages_received').on(t.recipientId, t.senderId, t.id),
    ],
);

/** Door codes of gyms and the like. */
export const accessCodes = sqliteTable(
    'access_codes',
    {
        id: id(),
        userId: userId(),
        name: text('name').notNull(),
        code: text('code').notNull(),
        ...dates(),
    },
    (t) => [index('access_codes_user').on(t.userId)],
);
