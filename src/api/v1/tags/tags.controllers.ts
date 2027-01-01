import type { Request, Response } from '../../api.types.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import * as TagsQueries from './tags.queries.ts';
import logger from '../../../utils/logger.ts';
import CustomError from '../../api.errors.ts';

export async function postTag(req: Request, res: Response) {
  const body = req.body;
  const created = await TagsQueries.createATag(body);

  if (!created.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while creating a set for  User ID: ${body.user_id}!`,
    ); // prettier-ignore

  logger.info(`User id: ${body.user_id} has created a tag id: ${created[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}
