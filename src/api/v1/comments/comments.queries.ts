import type { Comment, Id, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function createComment(body: Write<Comment>) {
  return db.insert(body).into('comments').returning('*');
}

export function getCommentsBySessionId(session_id: Id) {
  return db
    .select('comments.*', 'users.username')
    .from('comments')
    .innerJoin('users', 'users.id', 'comments.user_id')
    .where({ session_id: session_id })
    .andWhere({ 'comments.deleted': false })
    .orderBy('comments.created_at', 'asc');
}

export function getCommentByCommentId(comment_id: Id) {
  return db.select('*').from('comments').where({ id: comment_id }).andWhere({ deleted: false });
}

export function deleteAComment(comment_id: Id) {
  return db.update({ deleted: true }).from('comments').where({ id: comment_id }).returning('*');
}
