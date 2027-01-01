import path from 'path';
import type { Database } from 'better-sqlite3';
import type { Knex } from 'knex';
import { MigrationSource } from '../db/migration-source.ts';

const __dirname = import.meta.dirname;

const config: Knex.Config = {
  client: 'better-sqlite3',
  useNullAsDefault: true,
  connection: {
    filename: process.env.APP_DB_PATH || path.resolve(__dirname, '..', 'db', 'sqlite', 'db.sqlite'),
  },
  pool: {
    min: 1,
    max: 3,
    acquireTimeoutMillis: 30000,
    createTimeoutMillis: 30000,
    idleTimeoutMillis: 600000,
    destroyTimeoutMillis: 5000,
    reapIntervalMillis: 1000,
    afterCreate: (conn: Database, done: () => void) => {
      conn.pragma('foreign_keys = ON');
      conn.pragma('journal_mode = WAL');
      conn.pragma('synchronous = NORMAL');
      conn.pragma('cache_size = 10000');
      conn.pragma('temp_store = MEMORY');
      conn.pragma('busy_timeout = 5000');
      done();
    },
  },
  migrations: {
    tableName: 'knex_migrations',
    migrationSource: new MigrationSource(path.resolve(__dirname, '..', 'db', 'migrations')),
  },
  seeds: {
    directory: path.resolve(__dirname, '..', 'db', 'seeds'),
  },
};

export default config;
