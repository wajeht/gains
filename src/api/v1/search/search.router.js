import { validator, catchAsyncErrors } from '../../api.middlewares.js';
import * as SearchController from './search.controller.js';
import * as SearchValidation from './search.validation.js';

import express from 'express';
const search = express.Router();

search.get(
  '/',
  validator(SearchValidation.getSearch),
  catchAsyncErrors(SearchController.getSearch),
);

export default search;
