import type { ApiKey, Id, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function getApiKey(user_id: Id) {
  return db.select('*').from('api_keys').where({ user_id }).andWhere({ deleted: false });
}

export function getApiKeyByApiId(api_key_id: Id) {
  return db.select('*').from('api_keys').where({ id: api_key_id }).andWhere({ deleted: false });
}

export function saveApiKeys(data: Write<ApiKey>) {
  return db.insert(data).into('api_keys').returning('*');
}

export function deleteApiKey(user_id: Id, api_key_id: Id) {
  return db
    .update({ deleted: true })
    .from('api_keys')
    .where({ user_id: user_id })
    .andWhere({ id: api_key_id })
    .returning('*');
}
