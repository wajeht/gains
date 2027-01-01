import { query } from 'express-validator';

const pagination = [
  query('perPage')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('perPage must not be empty!')
    .bail()
    .isInt({ min: 1, max: 100 })
    .withMessage('perPage must be a number between 1 and 100!')
    .bail()
    .toInt(),
  query('currentPage')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('currentPage must not be empty!')
    .bail()
    .isInt({ min: 1 })
    .withMessage('currentPage must be a number!')
    .bail()
    .toInt(),
];

export const getSessions = pagination;

export const getVideos = pagination;
