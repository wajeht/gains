import Knex from 'knex';
import options from '../config/knexfile.ts';
import logger from '../utils/logger.ts';
import { attachPaginate } from 'knex-paginate';

const db = Knex(options);

// Test connection
try {
  db.raw('SELECT 1');
  logger.info('database connection started');
} catch (error) {
  logger.error('database connection failed', { error: (error as Error).message });
  process.exit(1);
}

attachPaginate();

export default db;
