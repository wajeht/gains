import type { Id } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

const LIMIT = 10;

/** Finds the user's own exercises, sessions or blocks by name. */
export function searchOwn(table: 'exercises' | 'sessions' | 'blocks', user_id: Id, text: string) {
  return db
    .select('id', 'name')
    .from(table)
    .where({ user_id, deleted: false })
    .whereLike('name', `%${text}%`)
    .orderBy('id', 'desc')
    .limit(LIMIT);
}

export function searchUsers(text: string) {
  const term = `%${text}%`;

  return db
    .select('users.id', 'users.username', 'user_details.first_name', 'user_details.last_name')
    .from('users')
    .innerJoin('user_details', 'user_details.user_id', 'users.id')
    .where('users.deleted', false)
    .andWhere((query) => {
      query
        .whereLike('users.username', term)
        .orWhereLike('user_details.first_name', term)
        .orWhereLike('user_details.last_name', term);
    })
    .orderBy('users.username')
    .limit(LIMIT);
}
