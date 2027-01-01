import type { Id, UserDetails } from '../db/tables.ts';
import * as google from '@googleapis/youtube';
import fs from 'fs';
import logger from './logger.ts';
import db from '../db/db.ts';
import CustomError from '../api/api.errors.ts';

const CONNECT_MESSAGE = 'Connect your YouTube account to upload videos!';

function createOAuth2Client(tokens: { access_token: string | null; refresh_token: string | null }) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2Client.setCredentials({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
  });
  return oauth2Client;
}

async function refreshTokenIfNeeded(userId: Id, tokens: UserDetails) {
  const expiresAt = tokens.google_token_expires_at;
  if (!expiresAt || new Date(expiresAt) > new Date(Date.now() + 5 * 60 * 1000)) {
    return tokens;
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2Client.setCredentials({ refresh_token: tokens.google_refresh_token });

  const { credentials } = await oauth2Client.refreshAccessToken();

  const refreshed = {
    google_access_token: credentials.access_token ?? null,
    google_token_expires_at: credentials.expiry_date ?? null,
  };

  await db('user_details').update(refreshed).where({ user_id: userId });

  logger.info(`Refreshed Google token for user ${userId}`);

  return { ...tokens, ...refreshed };
}

/** Google answers `invalid_grant` once the user has taken the access away. */
async function forgetRevokedAccess(userId: Id, error: any) {
  if (error.response?.data?.error !== 'invalid_grant') return error;

  await db('user_details')
    .update({
      google_access_token: null,
      google_refresh_token: null,
      google_token_expires_at: null,
    })
    .where({ user_id: userId });

  return new CustomError.BadRequestError(CONNECT_MESSAGE);
}

export async function uploadToYouTube(
  userId: Id,
  videoPath: string,
  title?: string,
  description = '',
) {
  const [userDetails] = await db('user_details').where({ user_id: userId });

  if (!userDetails?.google_refresh_token) {
    throw new CustomError.BadRequestError(CONNECT_MESSAGE);
  }

  try {
    return await upload(userId, userDetails, videoPath, title, description);
  } catch (error) {
    throw await forgetRevokedAccess(userId, error);
  }
}

async function upload(
  userId: Id,
  userDetails: UserDetails,
  videoPath: string,
  title: string | undefined,
  description: string,
) {
  const tokens = await refreshTokenIfNeeded(userId, userDetails);

  const oauth2Client = createOAuth2Client({
    access_token: tokens.google_access_token,
    refresh_token: tokens.google_refresh_token,
  });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  const fileSize = fs.statSync(videoPath).size;

  const res = await youtube.videos.insert(
    {
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title: title || 'Workout Video',
          description: description || 'Uploaded via Gains app',
          categoryId: '17',
        },
        status: {
          privacyStatus: 'unlisted',
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(videoPath),
      },
    },
    {
      onUploadProgress: (evt) => {
        const progress = (evt.bytesRead / fileSize) * 100;
        logger.info(`YouTube upload progress: ${Math.round(progress)}%`);
      },
    },
  );

  logger.info(`YouTube video uploaded: ${res.data.id}`);

  return {
    youtube_video_id: res.data.id,
    youtube_url: `https://www.youtube.com/watch?v=${res.data.id}`,
    youtube_embed_url: `https://www.youtube.com/embed/${res.data.id}`,
    youtube_thumbnail: res.data.snippet?.thumbnails?.default?.url || null,
  };
}

export async function deleteFromYouTube(userId: Id, videoId: string) {
  const [userDetails] = await db('user_details').where({ user_id: userId });

  if (!userDetails?.google_access_token) {
    throw new Error('User not authenticated with Google');
  }

  const tokens = await refreshTokenIfNeeded(userId, userDetails);

  const oauth2Client = createOAuth2Client({
    access_token: tokens.google_access_token,
    refresh_token: tokens.google_refresh_token,
  });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  await youtube.videos.delete({ id: videoId });
  logger.info(`YouTube video deleted: ${videoId}`);
}
