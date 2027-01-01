import * as ExerciseCategoriesQueries from './exercise-categories.queries.js';
import { StatusCodes } from '../../../config/status-codes.js';
import logger from '../../../utils/logger.js';
import CustomError from '../../api.errors.js';

export async function getExerciseCategories(req, res) {
  const uid = req.user.user_id;
  let result = null;

  if (Object.hasOwn(req.query, 'all')) {
    result = await ExerciseCategoriesQueries.getAllExerciseCategoriesByUserId(uid);
  } else {
    result = await ExerciseCategoriesQueries.getExerciseCategoriesByUserId(uid);
  }

  if (!result.length)
    throw new CustomError.BadRequestError(`There are no exercise categories for user id ${uid}!`); // prettier-ignore

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: result,
  });
}

export async function postExerciseCategory(req, res) {
  const body = req.body;
  const ec = req.body.name;
  const uid = req.body.user_id;

  const data = ec
    .split(',')
    .filter((curr) => curr.length != 0)
    .map((curr) => {
      return {
        name: curr.trim(),
        user_id: uid,
      };
    });

  const created = await ExerciseCategoriesQueries.createExerciseCategory(data);

  if (!created.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while creating a exercise categories for  User ID: ${body.user_id}!`,
    ); // prettier-ignore

  logger.info(`user id: ${body.user_id} has created a exercise category id: ${created[0].id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: created,
  });
}
