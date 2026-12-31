import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

// Every test file gets its own empty database, never the development one.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gains-test-'));
process.env.APP_DB_PATH = path.join(directory, 'db.sqlite');

afterAll(async () => {
  const { default: db } = await import('../db/db.js');
  await db.destroy();
  fs.rmSync(directory, { recursive: true, force: true });
});
