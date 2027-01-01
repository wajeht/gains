import fs from 'fs';
import os from 'os';
import path from 'path';
import AdmZip from 'adm-zip';
import type { Test } from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import db from '../../db/db.ts';
import type { Log, User } from '../../db/tables.ts';
import EmailService from '../../services/email.service.ts';
import { uploadToYouTube } from '../../utils/youtube.ts';
import { as, mockGoogle, signIn, waitForDefaultExercises } from './helpers.ts';

vi.mock('../../utils/youtube.ts', () => ({ uploadToYouTube: vi.fn() }));

const YOUTUBE_VIDEO = {
  youtube_video_id: 'abc',
  youtube_url: 'https://www.youtube.com/watch?v=abc',
  youtube_embed_url: 'https://www.youtube.com/embed/abc',
  youtube_thumbnail: null,
};

// Production only has a writable temp folder.
describe('files', () => {
  let user: User;
  let log: Log;
  let sent: { video_path: string; [field: string]: unknown };

  beforeAll(async () => {
    await db.migrate.latest();
    mockGoogle();
    await signIn();
    [user] = await db('users');
    const [exercise] = await waitForDefaultExercises(user.id);
    const session = await as(user.id)
      .post('/api/v1/sessions')
      .send({ user_id: user.id, name: 'Session', start_date: '2026-12-31T10:00' });
    [log] = await db('logs')
      .insert({
        user_id: user.id,
        session_id: session.body.data[0].id,
        exercise_id: exercise.id,
        name: 'Bench',
      })
      .returning('*');
  });

  afterAll(() => db.destroy());

  beforeEach(async () => {
    await db('videos').del();
    vi.mocked(uploadToYouTube).mockReset();
    vi.mocked(uploadToYouTube).mockImplementation(async (user_id, video_path, title) => {
      sent = { user_id, video_path, title, content: fs.readFileSync(video_path, 'utf8') };
      return YOUTUBE_VIDEO;
    });
  });

  const upload = (fields = {}) =>
    as(user.id)
      .post(`/api/v1/logs/${log.id}/upload-a-video`)
      .field({ user_id: user.id, session_id: log.session_id, exercise_name: 'Bench', ...fields });
  const attach = (request: Test) =>
    request.attach('video', Buffer.from('video'), { filename: 'a.mp4', contentType: 'video/mp4' });
  const expectDeleted = (file: fs.PathLike) =>
    vi.waitFor(() => expect(fs.existsSync(file)).toBe(false));

  it('should send a video to YouTube from the temp folder and delete it', async () => {
    const response = await attach(upload());

    expect(response.status).toBe(201);
    expect(response.body.data[0]).toMatchObject({ log_id: log.id, ...YOUTUBE_VIDEO });
    expect(sent).toMatchObject({ user_id: user.id, title: 'Bench - Workout', content: 'video' });
    expect(path.dirname(sent.video_path)).toBe(os.tmpdir());
    await expectDeleted(sent.video_path);
  });

  it('should delete the video when YouTube or validation rejects it', async () => {
    const unlink = vi.spyOn(fs, 'unlink');
    vi.mocked(uploadToYouTube).mockRejectedValue(new Error('YouTube said no'));

    expect((await attach(upload())).status).toBe(500);
    expect((await attach(upload({ session_id: 'x' }))).status).toBeGreaterThanOrEqual(400);

    await vi.waitFor(() => expect(unlink).toHaveBeenCalledTimes(2));
    for (const [file] of unlink.mock.calls) await expectDeleted(file);
    expect(await db('videos')).toHaveLength(0);
    unlink.mockRestore();
  });

  it('should ask for a video when there is none', async () => {
    const response = await upload();

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('choose a video');
  });

  it('should email users their data as a zip', async () => {
    const send = vi.spyOn(EmailService, 'send').mockResolvedValue(undefined);

    const response = await as(user.id).get(`/api/v1/users/${user.id}/download-user-data`);
    expect(response.status).toBe(200);
    await vi.waitFor(() => expect(send).toHaveBeenCalled());

    const { to, files } = send.mock.calls[0][0];
    const entries = new AdmZip(files![0].content as Buffer).getEntries();
    expect(to).toBe(user.email);
    expect(entries.map((entry) => entry.entryName.split(`-user-id-${user.id}-`)[1])).toEqual([
      'access-codes.csv',
      'blocks.csv',
      'bodyweight.csv',
      'calories.csv',
      'exercise-categories.csv',
      'exercises.csv',
      'logs.csv',
      'recovery.csv',
      'sessions.csv',
      'sets.csv',
    ]);
    expect(entries[6].getData().toString()).toContain('Bench');
    send.mockRestore();
  });
});
