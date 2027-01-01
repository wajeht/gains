import * as ExerciseCategoriesController from './exercise-categories.controller.ts';
import * as ExerciseCategoriesValidation from './exercise-categories.validation.ts';
import { catchAsyncErrors, validator } from '../../api.middlewares.ts';

import express from 'express';
const exerciseCategory = express.Router();

exerciseCategory.get(
  '/',
  validator(ExerciseCategoriesValidation.getExerciseCategories),
  catchAsyncErrors(ExerciseCategoriesController.getExerciseCategories),
);

exerciseCategory.post(
  '/',
  validator(ExerciseCategoriesValidation.postExerciseCategory),
  catchAsyncErrors(ExerciseCategoriesController.postExerciseCategory),
);

export default exerciseCategory;
