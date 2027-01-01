import { authorizeRowOwner, validator, catchAsyncErrors } from '../../api.middlewares.ts';
import * as AccessCodesController from './access-codes.controller.ts';
import * as AccessCodesValidation from './access-codes.validation.ts';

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
