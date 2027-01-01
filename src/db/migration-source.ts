import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Knex } from 'knex';

/**
 * Existing databases recorded their migrations as `.js` files, and knex refuses to start when a
 * recorded one is missing. So the files are TypeScript, but keep their `.js` names.
 */
export class MigrationSource implements Knex.MigrationSource<string> {
  readonly directory: string;

  constructor(directory: string) {
    this.directory = directory;
  }

  async getMigrations(): Promise<string[]> {
    return (await fs.readdir(this.directory)).filter((file) => file.endsWith('.ts')).sort();
  }

  getMigrationName(file: string): string {
    return file.replace(/\.ts$/, '.js');
  }

  async getMigration(file: string): Promise<Knex.Migration> {
    return import(pathToFileURL(path.join(this.directory, file)).href);
  }
}
