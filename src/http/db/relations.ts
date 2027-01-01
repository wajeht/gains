import { relations } from 'drizzle-orm';
import {
    blocks,
    checkIns,
    comments,
    exercises,
    logs,
    sessions,
    sets,
    tags,
    users,
    videos,
} from './schema.ts';

export const sessionRelations = relations(sessions, ({ one, many }) => ({
    user: one(users, { fields: [sessions.userId], references: [users.id] }),
    block: one(blocks, { fields: [sessions.blockId], references: [blocks.id] }),
    checkIn: one(checkIns, { fields: [sessions.id], references: [checkIns.sessionId] }),
    logs: many(logs),
    comments: many(comments),
}));

export const commentRelations = relations(comments, ({ one }) => ({
    session: one(sessions, { fields: [comments.sessionId], references: [sessions.id] }),
}));

export const logRelations = relations(logs, ({ one, many }) => ({
    session: one(sessions, { fields: [logs.sessionId], references: [sessions.id] }),
    exercise: one(exercises, { fields: [logs.exerciseId], references: [exercises.id] }),
    sets: many(sets),
    tags: many(tags),
    videos: many(videos),
}));

export const setRelations = relations(sets, ({ one }) => ({
    log: one(logs, { fields: [sets.logId], references: [logs.id] }),
}));

export const tagRelations = relations(tags, ({ one }) => ({
    log: one(logs, { fields: [tags.logId], references: [logs.id] }),
}));

export const videoRelations = relations(videos, ({ one }) => ({
    log: one(logs, { fields: [videos.logId], references: [logs.id] }),
}));
