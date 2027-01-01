import { Hono } from 'hono';
import type { AppContext } from '../../context.ts';
import type { UserEnv } from '../middleware.ts';

export function createReportsRoutes({ reports }: AppContext) {
    return new Hono<UserEnv>()
        .get('/intensity', (c) => c.json(reports.intensity(c.var.user.id)))
        .get('/progress', (c) => c.json(reports.progress(c.var.user.id)))
        .get('/hard-sets', (c) => c.json(reports.hardSets(c.var.user.id)))
        .get('/records', (c) => c.json(reports.records(c.var.user.id)))
        .get('/weigh-ins', (c) => c.json(reports.weighIns(c.var.user.id)));
}
