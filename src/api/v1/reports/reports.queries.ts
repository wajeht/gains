import type { Id } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

const DAYS = 30;

function getSets(user_id: Id) {
  return db
    .select(
      's.id',
      's.exercise_id',
      'e.name',
      's.reps',
      's.weight',
      's.rpe',
      's.created_at as date',
    )
    .from('sets as s')
    .innerJoin('exercises as e', 'e.id', 's.exercise_id')
    .innerJoin('logs as l', 'l.id', 's.log_id')
    .innerJoin('sessions as ss', 'ss.id', 'l.session_id')
    .where({ 's.user_id': user_id, 's.deleted': false, 'l.deleted': false, 'ss.deleted': false })
    .andWhere('s.reps', '>', 0)
    .andWhere('s.weight', '>', 0);
}

export function getRecentSets(user_id: Id) {
  return getSets(user_id).andWhereRaw(`s.created_at >= datetime('now', ?)`, [`-${DAYS} days`]);
}

export function getEarlierSets(user_id: Id) {
  return getSets(user_id).andWhereRaw(`s.created_at < datetime('now', ?)`, [`-${DAYS} days`]);
}

export function getRecentHighRpeSets(user_id: Id) {
  return getRecentSets(user_id).andWhere('s.rpe', '>=', 8).orderBy('s.created_at', 'desc');
}
