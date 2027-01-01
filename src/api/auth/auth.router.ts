import express from 'express';
import * as AuthController from './auth.controller.ts';
import { authenticateUser, catchAsyncErrors } from '../api.middlewares.ts';

const auth = express.Router();

auth.get('/logout', AuthController.getLogout);
auth.get('/google', AuthController.getGoogleOAuth);
auth.get(
  '/google/youtube',
  (req, res, next) => authenticateUser(req, res, next, true),
  AuthController.getYouTubeOAuth,
);
auth.get('/google/redirect', catchAsyncErrors(AuthController.getGoogleOAuthRedirect));

export default auth;
