import type { Request, Response } from '../../api.types.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import jwt from 'jsonwebtoken';
import { jwt_secret } from '../../../config/env.ts';
import CustomError from '../../api.errors.ts';
import logger from '../../../utils/logger.ts';
import * as ApiKeysQueries from './api-keys.queries.ts';
import * as UsersQueries from '../users/users.queries.ts';

export async function getApiKeysOfAUser(req: Request, res: Response) {
  const user_id = req.params.user_id;
  const apiKeys = await ApiKeysQueries.getApiKey(user_id);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: apiKeys,
  });
}

export async function postGenerateApiKey(req: Request, res: Response) {
  const user_id = req.body.user_id;

  // A key gives full access to its account, so users can only create their own.
  if (Number(user_id) !== Number(req.user.user_id)) {
    throw new CustomError.UnauthorizedError('Unauthorized to create a key for this user');
  }

  const apiKeys = await ApiKeysQueries.getApiKey(user_id);
  const [user] = await UsersQueries.findUserById(user_id);

  const role = user.role !== 'admin' ? 'api-user' : 'api-admin-user';

  if (apiKeys.length === 5) {
    throw new CustomError.BadRequestError(`You've reached the maximum number of API key requests!`);
  }

  const plainApiKey = jwt.sign(
    {
      user_id: user_id,
      role,
    },
    jwt_secret,
    {
      issuer: 'AllKindsOfGains',
    },
  );

  const data = {
    key: plainApiKey,
    user_id,
  };

  const created = await ApiKeysQueries.saveApiKeys(data);

  logger.info(`User id ${user_id} has created API keys id: ${created[0].user_id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}

export async function deleteApiKey(req: Request, res: Response) {
  const user_id = req.user.user_id;
  const api_key_id = req.params.api_key_id;

  const deleted = await ApiKeysQueries.deleteApiKey(user_id, api_key_id);

  logger.info(`User id ${user_id} has deleted API key id: ${deleted[0].user_id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: deleted,
  });
}
