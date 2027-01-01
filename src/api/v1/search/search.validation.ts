import { query } from 'express-validator';

export const getSearch = [
  query('q')
    .trim()
    .notEmpty()
    .withMessage('q must not be empty!')
    .bail()
    .isString()
    .isLength({ max: 100 })
    .withMessage('q must be less than 100 characters long'),
];
