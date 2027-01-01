import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import db from '../../db/db.ts';

const TABLES = [
  'access_codes',
  'activities',
  'api_keys',
  'blocks',
  'comments',
  'exercise_categories',
  'exercises',
  'follows',
  'logs',
  'messages',
  'sessions',
  'sets',
  'subscriptions',
  'tags',
  'user_details',
  'users',
  'variables',
  'videos',
];

async function getTables() {
  const rows = await db('sqlite_master')
    .select('name')
    .where({ type: 'table' })
    .whereNot('name', 'like', 'sqlite_%')
    .whereNot('name', 'like', 'knex_%')
    .orderBy('name');
  return rows.map((row) => row.name);
}

describe('migrations', () => {
  it('should build the whole schema on an empty database', async () => {
    expect(await getTables()).toEqual([]);

    const [, applied] = await db.migrate.latest();

    const files = fs.readdirSync(path.resolve('src/db/migrations')).sort();
    // Databases from before TypeScript know the migrations by their .js names.
    expect(applied).toEqual(files.map((file) => file.replace(/\.ts$/, '.js')));
    expect(await getTables()).toEqual(TABLES);
    expect(await db('videos').columnInfo()).toHaveProperty('youtube_video_id');
    expect(await db('user_details').columnInfo()).toHaveProperty('google_refresh_token');
  });

  it('should have nothing left to apply on a second run', async () => {
    const [, applied] = await db.migrate.latest();
    expect(applied).toEqual([]);
  });

  it('should enforce foreign keys', async () => {
    await expect(db('user_details').insert({ user_id: 999 })).rejects.toThrow(/FOREIGN KEY/);
  });

  it('should roll back to an empty database and migrate again', async () => {
    await db.migrate.rollback(undefined, true);
    expect(await getTables()).toEqual([]);

    await db.migrate.latest();
    expect(await getTables()).toEqual(TABLES);
  });
});
