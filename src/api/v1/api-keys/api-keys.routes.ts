import { authorizeAccountOwner, validator, catchAsyncErrors } from '../../api.middlewares.ts';

import * as ApiKeysController from './api-keys.controller.ts';
import * as ApiKeysValidation from './api-keys.validation.ts';

import express from 'express';
const apiKeys = express.Router();

apiKeys.get(
  '/user/:user_id',
  authorizeAccountOwner('user_id'),
  validator(ApiKeysValidation.getApiKeysOfAUser),
  catchAsyncErrors(ApiKeysController.getApiKeysOfAUser),
);

apiKeys.delete(
  '/:api_key_id',
  validator(ApiKeysValidation.deleteApiKey),
  catchAsyncErrors(ApiKeysController.deleteApiKey),
);

apiKeys.post(
  '/',
  validator(ApiKeysValidation.postGenerateApiKey),
  catchAsyncErrors(ApiKeysController.postGenerateApiKey),
);

export default apiKeys;
