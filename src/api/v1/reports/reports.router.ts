import { authorizeAccountOwner, catchAsyncErrors } from '../../api.middlewares.ts';
import * as ReportsController from './reports.controller.ts';

import express from 'express';
const reports = express.Router();

reports.get(
  '/average-intensity/:user_id',
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(ReportsController.getAverageIntensity),
);

reports.get(
  '/maxes-over-time/:user_id',
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(ReportsController.getMaxesOverTime),
);

reports.get(
  '/high-rpe/:user_id',
  authorizeAccountOwner('user_id'),
  catchAsyncErrors(ReportsController.getHighRpe),
);

export default reports;
