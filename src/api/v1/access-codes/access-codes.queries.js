import db from '../../../db/db.js';

export function getAccessCodesByUserId(user_id) {
  return db
    .select('*')
    .from('access_codes')
    .where({ user_id, deleted: false })
    .orderBy('id', 'desc');
}

export function createAccessCode({ user_id, name, code }) {
  return db.insert({ user_id, name, code }).into('access_codes').returning('*');
}

export function deleteAccessCode(id) {
  return db.update({ deleted: true }).from('access_codes').where({ id }).returning('*');
}
