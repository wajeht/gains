import { body, param } from 'express-validator';

const text = (field: string) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${field} must not be empty!`)
    .bail()
    .isLength({ max: 250 })
    .withMessage(`${field} must be less than 250 characters long`);

export const postAccessCode = [text('name'), text('code')];

export const deleteAccessCode = [
  param('access_code_id')
    .trim()
    .notEmpty()
    .withMessage('access_code_id must not be empty!')
    .bail()
    .isInt()
    .withMessage('access_code_id must be an ID!')
    .bail()
    .toInt(),
];
