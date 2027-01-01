import type { Id, Log, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function createLog(body: Write<Log>) {
  return db.insert(body).into('logs').returning('*');
}

export function getLogById(log_id: Id) {
  return db.select('*').from('logs').where({ id: log_id });
}

export function updatePrivateState(log_id: Id, private_state: boolean) {
  return db.update({ private: private_state }).from('logs').where({ id: log_id }).returning('*');
}

export function createMultipleLogs(logs: Write<Log>[]) {
  return db.insert(logs).into('logs').returning('*');
}

export function deleteALog(id: Id) {
  return db.update({ deleted: true }).from('logs').where({ id }).returning('*');
}

export function getAllLogsByUserId(user_id: Id) {
  return db.select('*').from('logs').where({ deleted: false }).andWhere({ user_id });
}
