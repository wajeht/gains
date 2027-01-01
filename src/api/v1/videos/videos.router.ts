import { validator, catchAsyncErrors } from '../../api.middlewares.ts';

import * as VideosController from './videos.controller.ts';
import * as VideosValidation from './videos.validation.ts';

import express from 'express';
const videos = express.Router();

videos.get(
  '/:id',
  validator(VideosValidation.getVideo),
  catchAsyncErrors(VideosController.getVideo),
);

export default videos;
