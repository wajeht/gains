import type { Request, Response } from '../api.types.ts';
import { StatusCodes } from '../../config/status-codes.ts';
import dayjs from 'dayjs';
import db from '../../db/db.ts';
import * as AdminQueries from './admin.queries.ts';

export async function getStats(req: Request, res: Response) {
  const today = dayjs().endOf('day').toISOString();
  const sevenDaysAgo = dayjs().subtract(7, 'day').startOf('day').toISOString();

  const users = await db
    .select('id')
    .from('users')
    .whereBetween('users.created_at', [sevenDaysAgo, today]);

  const videos = await db
    .select('id')
    .from('videos')
    .whereBetween('videos.created_at', [sevenDaysAgo, today]);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [{ users, videos }],
  });
}

export async function getRefreshIndex(req: Request, res: Response) {
  const dropPromises = [
    db.schema.raw('DROP INDEX IF EXISTS sessions_id_user_id_deleted_end_date_idx'),
    db.schema.raw('DROP INDEX IF EXISTS videos_id_user_id_log_id_session_id_deleted_idx'),
    db.schema.raw(
      'DROP INDEX IF EXISTS logs_id_user_id_session_id_exercise_id_deleted_private_idx',
    ),
    db.schema.raw('DROP INDEX IF EXISTS sets_id_user_id_session_id_exercise_id_deleted_idx'),
    db.schema.raw('DROP INDEX IF EXISTS variables_id_user_id_session_id_idx'),
  ];

  await Promise.allSettled(dropPromises);

  const createPromises = [
    db.schema.raw(
      'CREATE INDEX IF NOT EXISTS sessions_id_user_id_deleted_end_date_idx ON sessions (id, user_id, deleted, end_date)',
    ),
    db.schema.raw(
      'CREATE INDEX IF NOT EXISTS videos_id_user_id_log_id_session_id_deleted_idx ON videos (id, user_id, log_id, session_id, deleted)',
    ),
    db.schema.raw(
      'CREATE INDEX IF NOT EXISTS logs_id_user_id_session_id_exercise_id_deleted_private_idx ON logs (id, user_id, session_id, exercise_id, deleted, private)',
    ),
    db.schema.raw(
      'CREATE INDEX IF NOT EXISTS sets_id_user_id_session_id_exercise_id_deleted_idx ON sets (id, user_id, session_id, exercise_id, deleted)',
    ),
    db.schema.raw(
      'CREATE INDEX IF NOT EXISTS variables_id_user_id_session_id_idx ON variables (id, user_id, session_id)',
    ),
  ];

  await Promise.allSettled(createPromises);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [],
  });
}

export async function getSessions(req: Request, res: Response) {
  const { search = '', perPage = 10, currentPage = 1 } = req.query;

  const sessions = await AdminQueries.getSessions({ search, pagination: { perPage, currentPage } });

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: sessions.data,
    pagination: sessions.pagination,
  });
}

export async function getVideos(req: Request, res: Response) {
  const { search = '', perPage = 10, currentPage = 1 } = req.query;

  const videos = await AdminQueries.getVideos({ search, pagination: { perPage, currentPage } });

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: videos.data,
    pagination: videos.pagination,
  });
}
