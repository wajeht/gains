import type { Pagination } from '../api.types.ts';
import db from '../../db/db.ts';

interface AdminSearch {
  search: string;
  pagination: Pagination;
}

export function getSessions({ search, pagination }: AdminSearch) {
  const term = `%${search}%`;

  return db
    .select(
      'ss.id',
      'ss.name',
      'ss.start_date',
      'ss.end_date',
      'ss.deleted',
      'ss.created_at',
      'u.username',
      db('logs').count('*').whereRaw('session_id = ss.id').andWhere({ deleted: false }).as('logs'),
      db('videos')
        .count('*')
        .whereRaw('session_id = ss.id')
        .andWhere({ deleted: false })
        .as('videos'),
    )
    .from('sessions as ss')
    .innerJoin('users as u', 'u.id', 'ss.user_id')
    .where((query) => query.whereLike('ss.name', term).orWhereLike('u.username', term))
    .orderBy('ss.id', 'desc')
    .paginate({ ...pagination, isLengthAware: true });
}

export function getVideos({ search, pagination }: AdminSearch) {
  const term = `%${search}%`;

  return db
    .select(
      'v.id',
      'v.session_id',
      'v.youtube_url',
      'v.youtube_thumbnail',
      'v.deleted',
      'v.created_at',
      'l.name',
      'l.private',
      'u.username',
    )
    .from('videos as v')
    .innerJoin('logs as l', 'l.id', 'v.log_id')
    .innerJoin('users as u', 'u.id', 'v.user_id')
    .where((query) => query.whereLike('l.name', term).orWhereLike('u.username', term))
    .orderBy('v.id', 'desc')
    .paginate({ ...pagination, isLengthAware: true });
}
