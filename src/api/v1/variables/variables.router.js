import {
  authorizeAccountOwner,
  authorizeRowOwner,
  validator,
  catchAsyncErrors,
} from '../../api.middlewares.js';

import * as VariablesValidation from './variables.validation.js';
import * as VariablesController from './variables.controller.js';

import express from 'express';
const variables = express.Router();

variables.delete(
  '/:variable_id',
  validator(VariablesValidation.deleteAVariable),
  authorizeRowOwner('params', { variable_id: 'variables' }),
  catchAsyncErrors(VariablesController.deleteAVariable),
);

variables.post(
  '/',
  validator(VariablesValidation.postAVariable),
  authorizeRowOwner('body', { session_id: 'sessions' }),
  catchAsyncErrors(VariablesController.postAVariable),
);

variables.get(
  '/bodyweight/:user_id',
  validator(VariablesValidation.getBodyweight),
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(VariablesController.getBodyweight),
);

variables.get(
  '/calories/:user_id',
  validator(VariablesValidation.getCalories),
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(VariablesController.getCalories),
);

variables.get(
  '/weekly-weight-in/:user_id',
  validator(VariablesValidation.getWeeklyWeightIn),
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(VariablesController.getWeeklyWeightIn),
);

variables.get(
  '/recent-prs/:user_id',
  validator(VariablesValidation.getRecentPrs),
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(VariablesController.getRecentPrs),
);

variables.get(
  '/recovery/:user_id',
  validator(VariablesValidation.getRecovery),
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(VariablesController.getRecovery),
);

export default variables;
