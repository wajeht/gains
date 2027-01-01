import { apiError } from '../../api.ts';

/** Sends a video to a log. Unlike fetch, this request tells how far it is. */
export function uploadVideo(logId: number, file: File, showProgress: (percent: number) => void) {
    return new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open('POST', `/api/logs/${logId}/videos`);
        request.setRequestHeader('Content-Type', file.type);
        request.responseType = 'json';
        request.upload.onprogress = ({ loaded, total }) => {
            showProgress(Math.round((loaded / total) * 100));
        };
        request.onload = () => {
            if (request.status === 201) return resolve();
            const message = request.response?.error ?? 'The video couldn’t be uploaded. Try again.';
            reject(apiError(message, request.status));
        };
        request.onerror = () => {
            reject(apiError('The upload was interrupted. Check your connection and try again.'));
        };
        request.send(file);
    });
}
