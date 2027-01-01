import { authorizeRowOwner, validator, catchAsyncErrors } from '../../api.middlewares.js';
import * as AccessCodesController from './access-codes.controller.js';
import * as AccessCodesValidation from './access-codes.validation.js';

import express from 'express';
const accessCodes = express.Router();

accessCodes.get('/', catchAsyncErrors(AccessCodesController.getAccessCodes));

accessCodes.post(
  '/',
  validator(AccessCodesValidation.postAccessCode),
  catchAsyncErrors(AccessCodesController.postAccessCode),
);

accessCodes.delete(
  '/:access_code_id',
  validator(AccessCodesValidation.deleteAccessCode),
  authorizeRowOwner('params', { access_code_id: 'access_codes' }),
  catchAsyncErrors(AccessCodesController.deleteAccessCode),
);

export default accessCodes;
