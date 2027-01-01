import type { Tag, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function createATag(body: Write<Tag>) {
  return db.insert(body).into('tags').returning('*');
}
