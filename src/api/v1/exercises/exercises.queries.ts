import type { Pagination } from '../../api.types.ts';
import type { Exercise, Id, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function getExerciseById(id: Id) {
  return db.select('*').from('exercises').where({ id }).andWhere({ deleted: false });
}

export async function getExerciseHistoryByExerciseId(
  id: Id,
  pagination: Pagination = { perPage: null, currentPage: null },
) {
  return db
    .select(
      's.reps',
      's.weight',
      's.rpe as rpe',
      's.notes as notes',
      's.created_at as created_at',
      'e.name as exercise_name',
      'ec.name as category_name',
      'e.id as exercise_id',
      'ec.id as category_id',
      's.id as set_id',
      's.session_id as session_id',
      's.log_id as log_id',
      'e.user_id as user_id',
    )
    .from('exercises as e')
    .innerJoin('sets as s', 's.exercise_id', 'e.id')
    .innerJoin('exercise_categories as ec', 'ec.id', 'e.exercise_category_id')
    .where({ 'e.deleted': false })
    .andWhere({ 'e.id': id })
    .orderBy('s.created_at', 'desc')
    .paginate({
      ...pagination,
      isLengthAware: true,
    });
}

export function getExerciseByUserId(uid: Id, options = { orderBy: 'id', direction: 'desc' }) {
  return db
    .select('e.*', 'ec.name as category_name')
    .from('exercises as e')
    .leftJoin('exercise_categories as ec', 'ec.id', 'e.exercise_category_id')
    .where({ 'e.user_id': uid })
    .andWhere({ 'e.deleted': false })
    .andWhere({ 'ec.deleted': false })
    .orderBy(`e.${options.orderBy}`, options.direction);
}

export function searchExerciseName(name: string, uid: Id, ecid: Id) {
  return db
    .select('*')
    .from('exercises')
    .where({ user_id: uid })
    .andWhere({ exercise_category_id: ecid })
    .andWhereLike('name', name);
}

export function createExercise(data: Write<Exercise>[]) {
  return db.insert(data).into('exercises').returning('*');
}

export async function updateExerciseNote({
  notes,
  lid,
  user_id,
  session_id,
}: {
  notes: string;
  lid: Id;
  user_id: Id;
  session_id: Id;
}) {
  return db
    .update({ notes: notes })
    .from('logs')
    .where({ id: lid })
    .andWhere({ session_id })
    .andWhere({ user_id })
    .returning('*');
}
