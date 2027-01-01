import logger from '../../../utils/logger.js';
import * as UsersQueries from './users.queries.js';
import { StatusCodes } from '../../../config/status-codes.js';
import CustomError from '../../api.errors.js';
import { isAdmin } from '../../api.middlewares.js';
import { omit } from 'lodash-es';
import { admin } from '../../../config/env.js';
import EmailService from '../../../services/email.service.js';
import generateDefaultExercises from '../../../utils/generate-default-exercises.js';
import * as JobsServices from '../../../services/job.services.js';
import db from '../../../db/db.js';

const PRIVATE_COLUMNS = ['email', 'birth_date', 'profile_picture_path', 'verified_at'];

/** Hides personal details from everyone but the user themselves and admins. */
function visibleTo(viewer) {
  return (user) => {
    if (user.id === Number(viewer.user_id) || isAdmin(viewer)) return user;
    return omit(user, PRIVATE_COLUMNS);
  };
}

export async function getCheckAuthentication(req, res) {
  const details = await db('user_details').where({ user_id: req.user.user_id }).first();

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [{ youtube_connected: Boolean(details?.google_refresh_token) }],
  });
}

export async function postUser(req, res) {
  const user = await UsersQueries.createUser(req.body);
  await generateDefaultExercises(user[0].id);

  logger.info(`User ${user[0].id} was created!`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was created successfully!',
    data: user,
  });
}

export async function getUsers(req, res) {
  let search = '';

  if (req.query.search) {
    search = req.query.search;
  }

  const { perPage, currentPage } = req.query;

  const pagination = {
    perPage: perPage ?? null,
    currentPage: currentPage ?? null,
  };

  const users = await UsersQueries.getAllUsers({
    pagination,
    search,
    asAdmin: isAdmin(req.user),
  });

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: users.data.map(visibleTo(req.user)),
    pagination: users.pagination,
  });
}

export async function getUser(req, res) {
  const { id } = req.params;
  const user = await UsersQueries.findUserById(id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: user.map(visibleTo(req.user)),
  });
}

export async function patchUser(req, res) {
  const { id } = req.params;
  const user = await UsersQueries.updateUserById(id, req.body, { asAdmin: isAdmin(req.user) });

  logger.info(`User id ${id} has updated user details to ${JSON.stringify(req.body)}!`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: user,
  });
}

export async function deleteUser(req, res) {
  const { id } = req.params;
  const { reason, feedback } = req.body ?? {};
  const user = await UsersQueries.deleteUser(id);

  logger.info(`UserID: ${id} has disabled their account!`);

  if (admin.email && (reason || feedback)) {
    EmailService.send({
      to: admin.email,
      subject: 'Someone deleted their account',
      template: 'account-deleted',
      data: { reason, feedback },
    });
  }

  if (user[0].id === Number(req.user.user_id)) {
    await UsersQueries.deleteUserData(id);

    res.cookie('token', '', {
      httpOnly: true,
      expires: new Date(Date.now()),
    });
  }

  const withoutDeleted = omit(user[0], ['deleted']);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was deleted successfully!',
    data: [withoutDeleted],
  });
}

export async function patchUpdatePersonalInformation(req, res) {
  const { id } = req.params;
  const body = req.body;
  const updated = await UsersQueries.updatePersonalInformation(id, body);

  if (!updated.length)
    throw new CustomError.BadRequestError(
      `Something went wrong while updating personal info for  User ID: ${id}!`,
    ); // prettier-ignore

  logger.info(`User id ${id} has updated personal information to ${JSON.stringify(body)}!`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: updated,
  });
}

export async function patchUpdateAccountInformation(req, res) {
  const { id } = req.params;
  const body = req.body;
  const updated = await UsersQueries.updateAccountInformation(id, body);

  logger.info(`User id ${id} has updated account information to ${JSON.stringify(body)}!`);

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: updated,
  });
}

export async function postUpdateProfilePicture(req, res, _next) {
  const { path: profile_picture_path } = req.file;
  const profile_picture_url = req.file.path.split('public')[1];
  const { user_id } = req.body;

  const updated = await UsersQueries.updateProfilePicture({
    profile_picture_path,
    profile_picture_url,
    user_id,
  });

  logger.info(`User id ${user_id} was updated profile picture !`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: updated,
  });
}

export async function postDeleteUserData(req, res) {
  const { user_id } = req.params;
  const deleted = await UsersQueries.deleteUserData(user_id);

  logger.info(
    `User id ${user_id} has deleted all of comments, videos, variables, sets, logs, sessions and blocks`,
  );

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: deleted,
  });
}

export async function postRestoreUserData(req, res) {
  const { user_id } = req.params;

  await UsersQueries.restoreUserData(user_id);

  logger.info(`User id ${user_id} has restore all of their data!`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: [],
  });
}

export async function postRestoreUser(req, res) {
  const { user_id } = req.params;

  const restore = await UsersQueries.postRestoreUser(user_id);

  logger.info(`User id ${user_id} has been restored!`);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was updated successfully!',
    data: restore,
  });
}

export async function getDownloadUserData(req, res) {
  const { user_id } = req.params;

  JobsServices.downloadUserData(user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [],
  });
}

export async function postFollowUser(req, res) {
  const { follower_id } = req.body;
  const { following_id } = req.params;

  const user_id = Number(req.user.user_id);

  // Besides following others, users can remove someone who follows them.
  if (Number(follower_id) !== user_id && Number(following_id) !== user_id) {
    throw new CustomError.UnauthorizedError('Unauthorized to act as another user');
  }

  const existing = await db('follows').where({ follower_id, following_id }).first();

  if (!existing && Number(follower_id) !== user_id) {
    throw new CustomError.NotFoundError('This user does not follow you!');
  }

  if (existing) {
    await db('follows').where({ follower_id, following_id }).del();
    return res.status(StatusCodes.OK).json({
      status: 'success',
      request_url: req.originalUrl,
      message: 'Unfollowed successfully!',
      data: { following: false },
    });
  }

  const data = await db.insert({ follower_id, following_id }).into('follows').returning('*');

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Followed successfully!',
    data: { ...data[0], following: true },
  });
}

export async function getCheckFollowing(req, res) {
  const { follower_id, following_id } = req.query;

  const existing = await db('follows').where({ follower_id, following_id }).first();

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    data: { following: !!existing },
  });
}

export async function getUserFollowers(req, res) {
  const [user] = await db
    .select('*', 'users.id as id')
    .from('users')
    .rightJoin('user_details', 'users.id', '=', 'user_details.user_id')
    .where({ 'users.id': req.params.user_id });

  const followings = await db('follows')
    .join('users', 'follows.following_id', '=', 'users.id')
    .join('user_details', 'users.id', '=', 'user_details.user_id')
    .select('users.*', 'user_details.*', 'users.id as id')
    .where('follows.follower_id', req.params.user_id);

  const followers = await db('follows')
    .join('users', 'follows.follower_id', '=', 'users.id')
    .join('user_details', 'users.id', '=', 'user_details.user_id')
    .select('users.*', 'user_details.*', 'users.id as id')
    .where('follows.following_id', req.params.user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [
      {
        user: {
          ...visibleTo(req.user)(user),
          followers: followers.map(visibleTo(req.user)),
          followings: followings.map(visibleTo(req.user)),
        },
      },
    ],
  });
}
