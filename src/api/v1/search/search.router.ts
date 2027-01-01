import { validator, catchAsyncErrors } from '../../api.middlewares.ts';
import * as SearchController from './search.controller.ts';
import * as SearchValidation from './search.validation.ts';

import express from 'express';
const search = express.Router();

search.get(
  '/',
  validator(SearchValidation.getSearch),
  catchAsyncErrors(SearchController.getSearch),
);

export default search;
