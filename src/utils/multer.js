import fs from 'fs';
import os from 'os';
import multer from 'multer';
import { env } from '../config/env.js';
import logger from './logger.js';

function mb(value) {
  return value * 1024 * 1024;
}

// Production has a read-only file system apart from the temp folder.
const videoMulter = multer({
  dest: os.tmpdir(),
  limits: { fileSize: env === 'production' ? mb(10) : mb(1000) },
}).single('video');

/** Keeps the video on disk until the response is done, however the request ends. */
export function uploadVideo(req, res, next) {
  videoMulter(req, res, (err) => {
    if (req.file) {
      res.on('close', () => {
        fs.unlink(req.file.path, (e) => {
          if (e) logger.error('failed to delete temp video file', { error: e.message });
        });
      });
    }
    next(err);
  });
}
