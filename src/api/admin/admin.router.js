import { validator, catchAsyncErrors } from '../api.middlewares.js';

import * as AdminController from './admin.controller.js';
import * as AdminValidation from './admin.validation.js';

import express from 'express';
const admin = express.Router();

admin.get('/stats', catchAsyncErrors(AdminController.getStats));

admin.get('/refresh-index', catchAsyncErrors(AdminController.getRefreshIndex));

admin.get(
  '/sessions',
  validator(AdminValidation.getSessions),
  catchAsyncErrors(AdminController.getSessions),
);

admin.get(
  '/videos',
  validator(AdminValidation.getVideos),
  catchAsyncErrors(AdminController.getVideos),
);

export default admin;
