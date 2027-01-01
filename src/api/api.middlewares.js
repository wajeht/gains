import jwt from 'jsonwebtoken';
import db from '../db/db.js';
import { jwt_secret } from '../config/env.js';
import { validationResult } from 'express-validator';
import CustomError from './api.errors.js';

/** Deleting an account or an API key has to end the access its tokens give. */
async function isActive({ user_id, role }, token) {
  const user = await db('users').where({ id: user_id, deleted: false }).first();
  if (!user || !role?.startsWith('api-')) return Boolean(user);
  return Boolean(await db('api_keys').where({ key: token, user_id, deleted: false }).first());
}

export async function authenticateUser(req, res, next, ui = false) {
  try {
    let token = null;

    if (req.signedCookies['token']) {
      token = req.signedCookies['token'];
    } else if (req.headers.authorization) {
      if (req.headers.authorization.split(' ').length != 2)
        throw new CustomError.UnauthorizedError('Must use bearer token authentication!');
      if (!req.headers.authorization.startsWith('Bearer'))
        throw new CustomError.UnauthorizedError('Must use bearer token authentication!');
      token = req.headers.authorization.split(' ')[1];
    } else if (req.headers['x-api-key']) {
      token = req.headers['x-api-key'];
    } else {
      throw new CustomError.UnauthorizedError('Invalid authentication!');
    }

    try {
      const verified = jwt.verify(token, jwt_secret);
      if (!(await isActive(verified, token))) throw new Error('No longer active');
      req.user = {
        user_id: verified.user_id,
        role: verified.role,
      };
    } catch (error) {
      throw new CustomError.UnauthenticatedError('Invalid signature!');
    }

    next();
  } catch (error) {
    if (ui) {
      return res.redirect('/dashboard/login');
    } else {
      next(error);
    }
  }
}

export const catchAsyncErrors = (fn) => {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      next(err);
    }
  };
};

export const authorizePermissions = (...roles) => {
  return (req, res, next) => {
    try {
      if (!roles.includes(req.user.role)) {
        throw new CustomError.UnauthorizedError('Unauthorized to access this route');
      }
      next();
    } catch (e) {
      next(e);
    }
  };
};

export const isAdmin = (user) => ['admin', 'api-admin-user'].includes(user.role);

/** Only lets users through to their own account, unless they are an admin. */
export const authorizeAccountOwner = (param) => {
  return (req, res, next) => {
    if (Number(req.params[param]) === Number(req.user.user_id) || isAdmin(req.user)) return next();
    next(new CustomError.UnauthorizedError('Unauthorized to access this account'));
  };
};

/** Rejects requests that name another user in any of these query or body fields. */
export const authorizeUserFields = (...fields) => {
  return (req, res, next) => {
    for (const source of [req.query, req.body]) {
      for (const field of fields) {
        const user_id = source?.[field];
        if (user_id !== undefined && Number(user_id) !== Number(req.user.user_id)) {
          return next(new CustomError.UnauthorizedError('Unauthorized to act as another user'));
        }
      }
    }
    next();
  };
};

/**
 * Only lets users through to rows they own, e.g. `authorizeRowOwner('params', { id: 'sets' })`.
 * Goes after the validator. Responds as if the row doesn't exist, because the web app signs
 * users out on a 403.
 */
export const authorizeRowOwner = (source, tables) => {
  return catchAsyncErrors(async (req, res, next) => {
    for (const [field, table] of Object.entries(tables)) {
      const id = req[source]?.[field];
      if (id === undefined) continue;
      const row = await db(table)
        .where({ id: Number(id), user_id: req.user.user_id })
        .first();
      if (!row) throw new CustomError.NotFoundError(`${field} does not exist!`);
    }
    next();
  });
};

export const validator = (schemas) => {
  return async (req, res, next) => {
    try {
      // Express parses the query again on every read, which drops what the schemas convert.
      Object.defineProperty(req, 'query', { value: req.query, writable: true });
      await Promise.all(schemas.map((schema) => schema.run(req)));
      const result = validationResult(req);
      if (result.isEmpty()) return next();
      const { errors } = result;
      throw new CustomError.ValidationError('Validation errors within your requests!', errors);
    } catch (err) {
      next(err);
    }
  };
};
