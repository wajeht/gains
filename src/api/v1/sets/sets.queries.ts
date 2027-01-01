import type { Id, WorkoutSet, Write } from '../../../db/tables.ts';
import { omit } from 'lodash-es';
import db from '../../../db/db.ts';

export function createSet(body: Write<WorkoutSet>) {
  return db.insert(body).into('sets').returning('*');
}

export function getSetById(setId: Id) {
  return db.select('*').from('sets').where({ id: setId });
}

export function updateSetById(body: Write<WorkoutSet>, id: Id) {
  const withoutId = omit(body, ['id']);
  return db.update(withoutId).from('sets').where({ id }).returning('*');
}

export function getAllSetsByUserId(user_id: Id) {
  return db.select('*').from('sets').where({ deleted: false }).andWhere({ user_id });
}

export function deleteSetById(id: Id, body: Partial<WorkoutSet>) {
  return db
    .update({ deleted: true })
    .from('sets')
    .where({ id })
    .andWhere({ ...body })
    .returning('*');
}
