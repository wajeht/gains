import type { Request, Response } from '../api.types.ts';
import type { Id } from '../../db/tables.ts';
import { StatusCodes } from '../../config/status-codes.ts';
import logger from '../../utils/logger.ts';
import { env, jwt_secret, admin } from '../../config/env.ts';
import jwt from 'jsonwebtoken';
import pkg from '../../utils/pkg.ts';
import db from '../../db/db.ts';
import crypto from 'crypto';
import * as authService from './auth.service.ts';
import generateDefaultExercises from '../../utils/generate-default-exercises.ts';

const OAUTH_COOKIE = {
  httpOnly: true,
  secure: env === 'production',
  maxAge: 10 * 60 * 1000, // 10 minutes
  signed: true,
};

function setOAuthCookies(req: Request, res: Response) {
  const state = authService.generateOAuthState();
  res.cookie('oauth_state', state, OAUTH_COOKIE);

  const origin = req.get('Referer') || req.get('Origin') || '';
  if (origin) res.cookie('oauth_origin', origin, OAUTH_COOKIE);

  return state;
}

export function getGoogleOAuth(req: Request, res: Response) {
  const state = setOAuthCookies(req, res);
  res.clearCookie('oauth_youtube_user');
  res.redirect(authService.getGoogleOAuthURL(state));
}

/** Asks the signed-in user to let Gains upload to their YouTube channel. */
export function getYouTubeOAuth(req: Request, res: Response) {
  const state = setOAuthCookies(req, res);
  res.cookie('oauth_youtube_user', req.user.user_id, OAUTH_COOKIE);
  res.redirect(authService.getYouTubeOAuthURL(state));
}

async function connectYouTube(user_id: Id, code: string) {
  const { access_token, refresh_token, expires_in, scope } = await authService.getGoogleOAuthToken({
    code,
  });

  // Users can leave the box for YouTube unticked.
  if (!refresh_token || !scope?.split(' ').includes(authService.YOUTUBE_SCOPE)) {
    throw new Error('YouTube access was not granted');
  }

  await db('user_details')
    .update({
      google_access_token: access_token,
      google_refresh_token: refresh_token,
      google_token_expires_at: new Date(Date.now() + expires_in * 1000),
    })
    .where({ user_id });

  logger.info(`User id ${user_id} has connected YouTube!`);
}

export async function getGoogleOAuthRedirect(req: Request, res: Response) {
  const { code = '', state } = req.query;

  const origin = req.signedCookies.oauth_origin || '';
  const getRedirectUrl = (path: string) => {
    if (origin && env !== 'production') {
      try {
        const originUrl = new URL(origin);
        return `${originUrl.protocol}//${originUrl.host}${path}`;
      } catch (e) {}
    }
    return path;
  };

  const storedState = req.signedCookies.oauth_state;
  if (
    !state ||
    !storedState ||
    !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(storedState))
  ) {
    logger.warn('OAuth state mismatch - possible CSRF attempt');
    res.clearCookie('oauth_origin');
    return res.redirect(getRedirectUrl('/login?error=invalid_state'));
  }

  res.clearCookie('oauth_state');

  const youtubeUser = req.signedCookies.oauth_youtube_user;
  if (youtubeUser) {
    res.clearCookie('oauth_youtube_user');
    res.clearCookie('oauth_origin');
    try {
      await connectYouTube(youtubeUser, code);
      return res.redirect(getRedirectUrl('/oauth/callback?youtube=connected'));
    } catch (error) {
      logger.error('connecting youtube failed', { error: (error as Error).message });
      return res.redirect(getRedirectUrl('/oauth/callback?youtube=failed'));
    }
  }

  try {
    const { id_token, access_token } = await authService.getGoogleOAuthToken({ code });

    const googleUser = await authService.getGoogleUser({ id_token, access_token });

    if (!googleUser.verified_email) {
      logger.warn(`Unverified Google email attempted login: ${googleUser.email}`);
      res.clearCookie('oauth_origin');
      return res.redirect(getRedirectUrl('/login?error=unverified_email'));
    }

    let [user] = await db.select('*').from('users').where({ email: googleUser.email });
    const isAdmin = admin.email && googleUser.email.toLowerCase() === admin.email.toLowerCase();

    if (user?.deleted && !isAdmin) {
      logger.warn(`Deleted user attempted login: ID ${user.id}`);
      res.clearCookie('oauth_origin');
      return res.redirect(getRedirectUrl('/login?error=account_deleted'));
    }

    if (!user) {
      const username = googleUser.email.split('@')[0] + '_' + crypto.randomBytes(4).toString('hex');

      const [newUser] = await db('users')
        .insert({
          email: googleUser.email,
          username: username,
        })
        .returning('*');

      user = newUser;

      await db('user_details').insert({
        user_id: user.id,
        first_name: googleUser.given_name || null,
        last_name: googleUser.family_name || null,
        profile_picture_url: googleUser.picture || null,
        role: isAdmin ? 'admin' : 'user',
        verified: true,
        verified_at: new Date(),
      });

      if (isAdmin) {
        logger.info(`Admin privileges granted to: ${user.email}`);
      }

      logger.info(`New user created via Google OAuth: ${user.email} (ID: ${user.id})`);

      generateDefaultExercises(user.id);
      logger.info(`Generated default exercises for User id ${user.id}!`);
    } else {
      if (isAdmin) {
        // The admin from the environment can't be locked out.
        await db('users').update({ deleted: false }).where({ id: user.id });
        const [userDetails] = await db('user_details').where({ user_id: user.id });
        if (userDetails && userDetails.role !== 'admin') {
          await db('user_details').update({ role: 'admin' }).where({ user_id: user.id });
          logger.info(`Admin privileges granted to existing user: ${user.email}`);
        }
      }
      logger.info(`User logged in via Google OAuth: ${user.email} (ID: ${user.id})`);
    }

    const [userWithDetails] = await db
      .select('*', 'users.id as id')
      .from('users')
      .leftJoin('user_details', 'users.id', 'user_details.user_id')
      .where({ 'users.id': user.id });

    const tokenPayload = {
      user_id: user.id,
      role: userWithDetails.role,
    };

    const tokenOptions: jwt.SignOptions = {
      issuer: 'AllKindsOfGains',
      expiresIn: '7d',
    };

    const token = jwt.sign(tokenPayload, jwt_secret, tokenOptions);

    res.cookie('token', token, {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      httpOnly: true,
      secure: env === 'production',
      signed: true,
    });

    const userData = encodeURIComponent(
      JSON.stringify({
        id: userWithDetails.id,
        role: userWithDetails.role,
        email: userWithDetails.email,
        username: userWithDetails.username,
        first_name: userWithDetails.first_name,
        last_name: userWithDetails.last_name,
        weight: userWithDetails.weight,
        profile_picture_url: userWithDetails.profile_picture_url,
        bio: userWithDetails.bio,
      }),
    );

    res.clearCookie('oauth_origin');
    res.redirect(getRedirectUrl(`/oauth/callback?user=${userData}&appVersion=${pkg.version}`));
  } catch (error) {
    logger.error('google oauth error', { error: (error as Error).message });
    res.clearCookie('oauth_origin');
    res.redirect(getRedirectUrl('/login?error=oauth_failed'));
  }
}

export function getLogout(req: Request, res: Response) {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(Date.now()),
  });

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [{}],
  });
}
