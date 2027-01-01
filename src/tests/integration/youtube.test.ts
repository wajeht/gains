import { google, type youtube_v3 } from 'googleapis';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import db from '../../db/db.ts';
import type { User } from '../../db/tables.ts';
import { uploadToYouTube } from '../../utils/youtube.ts';

describe('uploading to YouTube', () => {
  const video = import.meta.filename; // any file will do
  const insert = vi.fn();
  let user: User;

  beforeAll(async () => {
    await db.migrate.latest();
    vi.spyOn(google, 'youtube').mockReturnValue({
      videos: { insert },
    } as unknown as youtube_v3.Youtube);
    [user] = await db('users').insert({ email: 'a@example.com', username: 'a' }).returning('*');
    await db('user_details').insert({ user_id: user.id });
  });

  beforeEach(() =>
    db('user_details').update({
      google_access_token: 'access-token',
      google_refresh_token: 'refresh-token',
    }),
  );

  afterAll(() => vi.restoreAllMocks());

  it('should return where the video is', async () => {
    insert.mockResolvedValue({ data: { id: 'abc' } });

    expect(await uploadToYouTube(user.id, video, 'Squat')).toMatchObject({
      youtube_video_id: 'abc',
      youtube_url: 'https://www.youtube.com/watch?v=abc',
    });
  });

  it('should ask to connect YouTube first', async () => {
    await db('user_details').update({ google_refresh_token: null });

    await expect(uploadToYouTube(user.id, video, 'Squat')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('should ask to connect again once the user took the access away', async () => {
    insert.mockRejectedValue(
      Object.assign(new Error('invalid_grant'), { response: { data: { error: 'invalid_grant' } } }),
    );

    await expect(uploadToYouTube(user.id, video, 'Squat')).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(await db('user_details').first()).toMatchObject({ google_refresh_token: null });
  });

  it('should keep the access when YouTube fails for another reason', async () => {
    insert.mockRejectedValue(new Error('quotaExceeded'));

    await expect(uploadToYouTube(user.id, video, 'Squat')).rejects.toThrow('quotaExceeded');
    expect(await db('user_details').first()).toMatchObject({
      google_refresh_token: 'refresh-token',
    });
  });
});
