import * as TagsValidations from './tags.validations.ts';
import * as TagsControllers from './tags.controllers.ts';

import { authorizeRowOwner, validator, catchAsyncErrors } from '../../api.middlewares.ts';

import express from 'express';
const tags = express.Router();

tags.post(
  '/',
  validator(TagsValidations.postTag),
  authorizeRowOwner('body', { log_id: 'logs' }),
  catchAsyncErrors(TagsControllers.postTag),
);

export default tags;
