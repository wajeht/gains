import type { Log, Write } from '../../../db/tables.ts';
import type { Request, Response } from '../../api.types.ts';
import * as LogsQueries from './logs.queries.ts';
import * as VideosQueries from '../videos/videos.queries.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import CustomError from '../../api.errors.ts';
import logger from '../../../utils/logger.ts';
import { uploadToYouTube } from '../../../utils/youtube.ts';
import { pick } from 'lodash-es';

export async function createLogs(req: Request, res: Response) {
  const body = req.body;
  const created = await LogsQueries.createLog(body);

  if (!created.length) throw new CustomError.BadRequestError(`Something went wrong while creating a log for for log id: ${body.user_id}!`); // prettier-ignore

  logger.info(`user id: ${body.user_id} has created a log id: ${created[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}

export async function uploadAVideo(req: Request, res: Response) {
  const { user_id, session_id, exercise_name } = req.body;
  const { log_id } = req.params;

  if (!req.file) {
    throw new CustomError.BadRequestError('Please choose a video to upload!');
  }

  // The video goes to this user's YouTube channel, so it has to be their own.
  if (Number(user_id) !== Number(req.user.user_id)) {
    throw new CustomError.UnauthorizedError('Unauthorized to upload for this user');
  }

  const [log] = await LogsQueries.getLogById(log_id);
  if (log.user_id !== Number(user_id) || log.session_id !== Number(session_id)) {
    throw new CustomError.NotFoundError('Log does not exist!');
  }

  const title = exercise_name ? `${exercise_name} - Workout` : 'Workout Video';
  const youtubeData = await uploadToYouTube(user_id, req.file.path, title);

  const inserted = await VideosQueries.insertVideo({
    user_id,
    log_id,
    session_id,
    youtube_video_id: youtubeData.youtube_video_id,
    youtube_url: youtubeData.youtube_url,
    youtube_embed_url: youtubeData.youtube_embed_url,
    youtube_thumbnail: youtubeData.youtube_thumbnail,
  });

  logger.info(`User id ${user_id} uploaded video to YouTube: ${youtubeData.youtube_video_id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: inserted,
  });
}

export async function updatePrivateState(req: Request, res: Response) {
  const { log_id } = req.params;
  const value = req.body.private;

  const updated = await LogsQueries.updatePrivateState(log_id, value);

  logger.info(`User id: ${updated[0].user_id} has updated log id ${log_id} into ${JSON.stringify(req.body)}!`);

  return res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: updated,
  });
}

export async function postMultipleLogs(req: Request, res: Response) {
  const { user_id, session_id } = req.body;

  const logs = req.body.logs.map((log: Write<Log>) => ({
    ...pick(log, ['name', 'notes', 'exercise_id', 'collapsed', 'private', 'sets_notes_visibility']),
    user_id,
    session_id,
  }));

  const created = await LogsQueries.createMultipleLogs(logs);

  logger.info(`User id: ${user_id} has created multiple logs to ${JSON.stringify(logs)}!`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}

export async function deleteALog(req: Request, res: Response) {
  const id = req.params.id;

  const deleted = await LogsQueries.deleteALog(id);

  logger.info(`User id: ${deleted[0].user_id} has deleted a log id: ${deleted[0].id})}`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was deleted successfully!',
    data: deleted,
  });
}
