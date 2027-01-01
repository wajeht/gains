import * as SetsValidation from './sets.validation.js';
import * as SetsController from './sets.controller.js';

import { authorizeRowOwner, validator, catchAsyncErrors } from '../../api.middlewares.js';

import express from 'express';
const sets = express.Router();

sets.post(
  '/',
  validator(SetsValidation.postSet),
  authorizeRowOwner('body', { log_id: 'logs', session_id: 'sessions', exercise_id: 'exercises' }),
  catchAsyncErrors(SetsController.postSet),
);

sets.patch(
  '/:id',
  validator(SetsValidation.patchSet),
  authorizeRowOwner('params', { id: 'sets' }),
  authorizeRowOwner('body', { log_id: 'logs', session_id: 'sessions', exercise_id: 'exercises' }),
  catchAsyncErrors(SetsController.patchSet),
);

sets.delete(
  '/:id',
  validator(SetsValidation.deleteSet),
  authorizeRowOwner('params', { id: 'sets' }),
  catchAsyncErrors(SetsController.deleteSet),
);

export default sets;
