#!/usr/bin/env node

import app from './app.ts';
import { port, env, vue_port } from './config/env.ts';
import logger from './utils/logger.ts';
import db from './db/db.ts';
import CronsServices from './services/cron.services.ts';

app.listen(port, () => {
  logger.warn(`Server is on ${env} mode!`);
  logger.info(`Server is running on http://localhost:${port}!`);
  if (process.env.HMR === 'true') logger.warn(`But use http://localhost:${vue_port} for hmr!`);
});

async function gracefulShutdown() {
  logger.info('**** Received kill signal, shutting down gracefully. ****');

  try {
    await db.destroy();

    logger.info('**** Closed out remaining connections. ****');
    process.exit(0);
  } catch (err) {
    logger.error('error during shutdown', { error: (err as Error).message });
    process.exit(1);
  }
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

(async () => {
  try {
    const version = await db.migrate.currentVersion();
    logger.info(`Current database version: ${version}`);

    const upgrade = await db.migrate.latest();

    if (!upgrade[1].length) {
      logger.info('Database is up to date');
    } else {
      const list = upgrade[1].map((cur: string) => cur.split('_')[1].split('.')[0]).join(', ');
      logger.info(`Database migrations applied: ${list}`);
    }
  } catch (e) {
    logger.error('database migration failed', { error: (e as Error).message });
  }
})();

CronsServices.start();
