import { authorizeRowOwner, validator, catchAsyncErrors } from '../../api.middlewares.ts';
import * as SessionsController from './sessions.controller.ts';
import * as SessionsValidation from './sessions.validation.ts';

import express from 'express';
const sessions = express.Router();

sessions.get(
  '/community-sessions',
  validator(SessionsValidation.getAllSessions),
  catchAsyncErrors(SessionsController.getAllSessions),
);

sessions.post(
  '/',
  validator(SessionsValidation.postCreateSession),
  authorizeRowOwner('body', { block_id: 'blocks' }),
  catchAsyncErrors(SessionsController.postCreateSession),
);

sessions.get(
  '/:sid',
  validator(SessionsValidation.getSession),
  catchAsyncErrors(SessionsController.getSession),
);

sessions.patch(
  '/:sid',
  validator(SessionsValidation.patchSession),
  authorizeRowOwner('params', { sid: 'sessions' }),
  authorizeRowOwner('body', { block_id: 'blocks' }),
  catchAsyncErrors(SessionsController.patchSession),
);

sessions.get(
  '/',
  validator(SessionsValidation.getUserSessions),
  catchAsyncErrors(SessionsController.getUserSessions),
);

sessions.delete(
  '/:sid',
  validator(SessionsValidation.deleteSession),
  authorizeRowOwner('params', { sid: 'sessions' }),
  catchAsyncErrors(SessionsController.deleteSession),
);

sessions.get(
  '/sessions-with-videos/:user_id',
  validator(SessionsValidation.getSessionsWithVideos),
  catchAsyncErrors(SessionsController.getSessionsWithVideos),
);

export default sessions;
