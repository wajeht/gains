import {
  authorizeAccountOwner,
  authorizePermissions,
  validator,
  catchAsyncErrors,
} from '../../api.middlewares.js';
import * as UsersController from './users.controller.js';
import * as UsersValidation from './users.validation.js';

import express from 'express';
const users = express.Router();

users.get('/check-authentication', catchAsyncErrors(UsersController.getCheckAuthentication));

users.get(
  '/check-following',
  validator(UsersValidation.getCheckFollowing),
  catchAsyncErrors(UsersController.getCheckFollowing),
);

users.get('/', validator(UsersValidation.getUsers), catchAsyncErrors(UsersController.getUsers));

users.post(
  '/',
  authorizePermissions('admin', 'api-admin-user'),
  validator(UsersValidation.postUser),
  catchAsyncErrors(UsersController.postUser),
);

users.get('/:id', validator(UsersValidation.getUser), catchAsyncErrors(UsersController.getUser));

users.get(
  '/:user_id/download-user-data',
  authorizeAccountOwner('user_id'),
  validator(UsersValidation.getDownloadUserData),
  catchAsyncErrors(UsersController.getDownloadUserData),
);

users.patch(
  '/:id',
  authorizeAccountOwner('id'),
  validator(UsersValidation.patchUser),
  catchAsyncErrors(UsersController.patchUser),
);

users.patch(
  '/:id/update-personal-information',
  authorizeAccountOwner('id'),
  validator(UsersValidation.patchUpdatePersonalInformation),
  catchAsyncErrors(UsersController.patchUpdatePersonalInformation),
);

users.patch(
  '/:id/update-account-information',
  authorizeAccountOwner('id'),
  validator(UsersValidation.patchUpdateAccountInformation),
  catchAsyncErrors(UsersController.patchUpdateAccountInformation),
);

users.delete(
  '/:user_id/data',
  authorizeAccountOwner('user_id'),
  validator(UsersValidation.postDeleteUserData),
  catchAsyncErrors(UsersController.postDeleteUserData),
);

users.post(
  '/:user_id/restore-data',
  authorizeAccountOwner('user_id'),
  validator(UsersValidation.postRestoreUserData),
  catchAsyncErrors(UsersController.postRestoreUserData),
);

users.post(
  '/:user_id/restore-user',
  authorizeAccountOwner('user_id'),
  validator(UsersValidation.postRestoreUser),
  catchAsyncErrors(UsersController.postRestoreUser),
);

users.delete(
  '/:id',
  authorizeAccountOwner('id'),
  validator(UsersValidation.deleteUser),
  catchAsyncErrors(UsersController.deleteUser),
);

users.post(
  '/:following_id/follow',
  validator(UsersValidation.postFollowUser),
  catchAsyncErrors(UsersController.postFollowUser),
);

users.get(
  '/:user_id/followers',
  validator(UsersValidation.getUserFollowers),
  catchAsyncErrors(UsersController.getUserFollowers),
);

export default users;
