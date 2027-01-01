import { expect, test } from 'bun:test';
import { videoLimit } from '../../../contracts/videos.ts';
import { setupApp, type TestClient } from '../../../test/helpers/app.ts';
import { logSession } from '../../../test/helpers/training.ts';

function upload(client: TestClient, logId: number, type = 'video/mp4', size = 5) {
    return client.upload(`logs/${logId}/videos`, new Blob(['video'], { type }), size);
}

test('a video goes to the owner’s YouTube channel', async () => {
    const { signIn, google } = setupApp();
    const ana = await signIn();
    const { id, logId } = await logSession(ana);
    await ana.visitGoogle('youtube');
    google.uploadVideo.mockImplementationOnce(async (_token, { body }) => {
        expect(await new Response(body).text()).toBe('video');
        return 'youtube-id';
    });

    const response = await upload(ana, logId);
    expect(response.status).toBe(201);
    const video = await response.json();
    expect(video).toEqual({ id: expect.any(Number), youtubeId: 'youtube-id' });
    expect(google.createAccessToken).toHaveBeenCalledWith('refresh-token');
    expect(google.uploadVideo).toHaveBeenCalledWith(
        'access-token',
        expect.objectContaining({
            title: 'Medium grip bench press - Workout',
            type: 'video/mp4',
            size: 5,
        }),
    );
    expect((await ana.get('sessions/' + id)).logs).toMatchObject([{ videos: [video] }]);

    await ana.remove('videos/' + video.id);
    expect((await ana.get('sessions/' + id)).logs).toMatchObject([{ videos: [] }]);
});

test('uploading needs a YouTube connection that still works', async () => {
    const { signIn, google } = setupApp();
    const ana = await signIn();
    const { logId } = await logSession(ana);
    expect((await upload(ana, logId)).status).toBe(409);
    expect(google.createAccessToken).not.toHaveBeenCalled();

    await ana.visitGoogle('youtube');
    google.createAccessToken.mockResolvedValueOnce(undefined);
    const response = await upload(ana, logId);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
        error: 'Connect your YouTube account to upload videos.',
    });
    expect((await ana.get('auth/me')).user.youtubeConnected).toBe(false);
});

test('only videos of a sensible size are accepted', async () => {
    const { signIn, google } = setupApp();
    const ana = await signIn();
    const { logId } = await logSession(ana);
    await ana.visitGoogle('youtube');
    expect((await upload(ana, logId, 'text/plain')).status).toBe(400);
    expect((await upload(ana, logId, 'video/mp4', videoLimit + 1)).status).toBe(400);
    google.uploadVideo.mockRejectedValueOnce(new Error('YouTube answered with 403'));
    expect((await upload(ana, logId)).status).toBe(500);
    expect((await ana.get('videos?userId=' + ana.user.id)).rows).toEqual([]);
});

test('videos follow the privacy of their log', async () => {
    const { signIn } = setupApp();
    const ana = await signIn('ana');
    const ben = await signIn('ben');
    await ana.visitGoogle('youtube');
    await ben.visitGoogle('youtube');
    const { id, logId } = await logSession(ana, { shared: false });
    const video = await (await upload(ana, logId)).json();
    const list = (client: TestClient) => client.get('videos?userId=' + ana.user.id);

    expect(await list(ana)).toMatchObject({ total: 1, rows: [{ id: video.id, sessionId: id }] });
    expect(await list(ben)).toMatchObject({ total: 0, rows: [] });
    await ana.patch('logs/' + logId, { private: false });
    expect(await list(ben)).toMatchObject({ total: 1 });
    await ana.patch('sessions/' + id, { endedAt: null });
    expect(await list(ben)).toMatchObject({ total: 0 });

    expect((await upload(ben, logId)).status).toBe(404);
    expect(await ben.status('videos/' + video.id, 'DELETE')).toBe(404);
});
