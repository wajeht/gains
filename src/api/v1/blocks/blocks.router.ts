import * as BlocksController from './blocks.controller.ts';
import * as BlocksValidation from './blocks.validation.ts';
import { authorizeRowOwner, catchAsyncErrors, validator } from '../../api.middlewares.ts';

import express from 'express';
const blocks = express.Router();

blocks.get(
  '/',
  validator(BlocksValidation.getBlocks),
  catchAsyncErrors(BlocksController.getBlocks),
);

blocks.post(
  '/',
  validator(BlocksValidation.postBlock),
  catchAsyncErrors(BlocksController.postBlock),
);

blocks.get(
  '/:bid',
  validator(BlocksValidation.getBlock),
  authorizeRowOwner('params', { bid: 'blocks' }),
  catchAsyncErrors(BlocksController.getBlock),
);

export default blocks;
