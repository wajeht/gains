import type { Request, Response } from '../../api.types.ts';
import * as AccessCodesQueries from './access-codes.queries.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import logger from '../../../utils/logger.ts';

export async function getAccessCodes(req: Request, res: Response) {
  const data = await AccessCodesQueries.getAccessCodesByUserId(req.user.user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data,
  });
}

export async function postAccessCode(req: Request, res: Response) {
  const { user_id } = req.user;
  const { name, code } = req.body;
  const data = await AccessCodesQueries.createAccessCode({ user_id, name, code });

  logger.info(`User id: ${user_id} has created an access code id: ${data[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data,
  });
}

export async function deleteAccessCode(req: Request, res: Response) {
  const { access_code_id } = req.params;
  const data = await AccessCodesQueries.deleteAccessCode(access_code_id);

  logger.info(`User id: ${req.user.user_id} has deleted access code id: ${access_code_id}`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was deleted successfully!',
    data,
  });
}
