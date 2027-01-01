import type { Request, Response } from '../../api.types.ts';
import CustomError from '../../api.errors.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import * as BlocksQueries from './blocks.queries.ts';
import logger from '../../../utils/logger.ts';
import { summarizeSets } from '../../../utils/helpers.ts';

export async function getBlocks(req: Request, res: Response) {
  const blocks = await BlocksQueries.getBlocksByUserId(req.user.user_id);

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: blocks,
  });
}

export async function getBlock(req: Request, res: Response) {
  const bid = req.params.bid;
  const block = await BlocksQueries.getBlockByBlockId(bid);

  if (!block.length)
    throw new CustomError.BadRequestError(`There is no block available for block id ${bid}!`); // prettier-ignore

  const [sessions, sets] = await Promise.all([
    BlocksQueries.getSessionsByBlockId(bid),
    BlocksQueries.getSetsByBlockId(bid),
  ]);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [{ ...block[0], sessions, exercises: summarizeSets(sets) }],
  });
}

export async function postBlock(req: Request, res: Response) {
  const body = req.body;
  const block = await BlocksQueries.createBlock(body);

  if (!block.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while creating a block for for  User ID: ${body.user_id}!`,
    ); // prettier-ignore

  logger.info(`UserID: ${body.user_id} has created a BlockID: ${block[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: block,
  });
}
