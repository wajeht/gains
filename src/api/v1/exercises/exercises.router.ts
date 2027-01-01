import * as ExercisesController from './exercises.controller.ts';
import * as ExercisesValidation from './exercises.validation.ts';
import { authorizeRowOwner, catchAsyncErrors, validator } from '../../api.middlewares.ts';

import express from 'express';
const exercises = express.Router();

exercises.get(
  '/',
  validator(ExercisesValidation.getExercises),
  authorizeRowOwner('query', { exercise_category_id: 'exercise_categories' }),
  catchAsyncErrors(ExercisesController.getExercises),
);

exercises.get(
  '/:eid',
  validator(ExercisesValidation.getExercise),
  authorizeRowOwner('params', { eid: 'exercises' }),
  catchAsyncErrors(ExercisesController.getExercise),
);

exercises.get(
  '/:exercise_id/history',
  validator(ExercisesValidation.getExerciseHistory),
  authorizeRowOwner('params', { exercise_id: 'exercises' }),
  catchAsyncErrors(ExercisesController.getExerciseHistory),
);

exercises.post(
  '/',
  validator(ExercisesValidation.postExercise),
  authorizeRowOwner('body', { exercise_category_id: 'exercise_categories' }),
  catchAsyncErrors(ExercisesController.postExercise),
);

exercises.patch(
  '/:eid/sessions/:sid/update-exercise-note/:lid',
  validator(ExercisesValidation.patchExerciseNote),
  authorizeRowOwner('params', { lid: 'logs' }),
  catchAsyncErrors(ExercisesController.patchExerciseNote),
);

export default exercises;
