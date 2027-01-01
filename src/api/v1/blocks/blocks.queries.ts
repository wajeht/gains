import type { Block, Id, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function createBlock(body: Write<Block>) {
  return db.insert(body).into('blocks').returning('*');
}

export function getBlockByBlockId(bid: Id) {
  return db.select('*').from('blocks').where({ id: bid, deleted: false });
}

export function getSessionsByBlockId(bid: Id) {
  return db
    .select('id', 'name', 'start_date', 'end_date', 'session_rpe')
    .from('sessions')
    .where({ block_id: bid, deleted: false })
    .orderBy('start_date', 'desc');
}

export function getSetsByBlockId(bid: Id) {
  return db
    .select('s.reps', 's.weight', 's.rpe', 's.exercise_id', 'e.name')
    .from('sets as s')
    .innerJoin('logs as l', 'l.id', 's.log_id')
    .innerJoin('sessions as ss', 'ss.id', 'l.session_id')
    .innerJoin('exercises as e', 'e.id', 's.exercise_id')
    .where({ 'ss.block_id': bid, 'ss.deleted': false, 'l.deleted': false, 's.deleted': false });
}

export function getBlocksByUserId(uid: Id) {
  return db
    .select('*')
    .from('blocks')
    .where({ user_id: uid, deleted: false })
    .orderBy('id', 'desc');
}
