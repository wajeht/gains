import type { AccessCode, Id, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function getAccessCodesByUserId(user_id: Id) {
  return db
    .select('*')
    .from('access_codes')
    .where({ user_id, deleted: false })
    .orderBy('id', 'desc');
}

export function createAccessCode({ user_id, name, code }: Write<AccessCode>) {
  return db.insert({ user_id, name, code }).into('access_codes').returning('*');
}

export function deleteAccessCode(id: Id) {
  return db.update({ deleted: true }).from('access_codes').where({ id }).returning('*');
}
