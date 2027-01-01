import type { Id, Video, Write } from '../../../db/tables.ts';
import db from '../../../db/db.ts';

export function insertVideo(details: Write<Video>) {
  return db.insert(details).into('videos').returning('*');
}

/** Finds a video its viewer may see: their own, or one from a public log of a finished session. */
export function findVideoById(video_id: Id, viewer_id: Id) {
  return db
    .select('videos.*')
    .from('videos')
    .innerJoin('logs', 'logs.id', 'videos.log_id')
    .innerJoin('sessions', 'sessions.id', 'videos.session_id')
    .where('videos.id', video_id)
    .andWhere('videos.deleted', false)
    .andWhere((query) => {
      query
        .where('videos.user_id', viewer_id)
        .orWhere((other) => other.where('logs.private', false).whereNotNull('sessions.end_date'));
    });
}
