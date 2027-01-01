import type { AnyRequest, NextFunction, Response } from '../api/api.types.ts';
import fs from 'fs';
import os from 'os';
import multer from 'multer';
import { env } from '../config/env.ts';
import logger from './logger.ts';

function mb(value: number) {
  return value * 1024 * 1024;
}

// Production has a read-only file system apart from the temp folder.
const videoMulter = multer({
  dest: os.tmpdir(),
  limits: { fileSize: env === 'production' ? mb(10) : mb(1000) },
}).single('video');

/** Keeps the video on disk until the response is done, however the request ends. */
export function uploadVideo(req: AnyRequest, res: Response, next: NextFunction) {
  videoMulter(req, res, (err) => {
    const { file } = req;
    if (file) {
      res.on('close', () => {
        fs.unlink(file.path, (e) => {
          if (e) logger.error('failed to delete temp video file', { error: e.message });
        });
      });
    }
    next(err);
  });
}
