import type { Request, Response } from '../../api.types.ts';
import * as SetsQueries from './sets.queries.ts';
import logger from '../../../utils/logger.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import CustomError from '../../api.errors.ts';

export async function postSet(req: Request, res: Response) {
  const body = req.body;
  const created = await SetsQueries.createSet(body);

  if (!created.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while creating a set for  User ID: ${body.user_id}!`,
    ); // prettier-ignore

  logger.info(`User id: ${body.user_id} has created a set id: ${created[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}

export async function patchSet(req: Request, res: Response) {
  const id = req.params.id;
  const body = req.body;
  const updated = await SetsQueries.updateSetById(body, id);

  if (!updated.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while updating a set for user id ${body.user_id} and set id ${body.id}!`,
    ); // prettier-ignore

  logger.info(
    `User id: ${body.user_id} has updated a set id: ${updated[0].id} to ${JSON.stringify(updated[0])}`,
  );

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: updated,
  });
}

export async function deleteSet(req: Request, res: Response) {
  const id = req.params.id;
  const body = req.body;
  const deleted = await SetsQueries.deleteSetById(id, body);

  if (!deleted.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while deleting a  set id ${body.id} for user id ${body.user_id} !`,
    ); // prettier-ignore

  logger.info(`User id: ${body.user_id} has deleted a set id: ${deleted[0].id})}`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was deleted successfully!',
    data: deleted,
  });
}
