import type { AnyRequest, NextFunction, Request, Response } from './api/api.types.ts';
import { StatusCodes } from './config/status-codes.ts';
import path from 'path';
import fs from 'fs';
import { env } from './config/env.ts';
import logger from './utils/logger.ts';

export function getHealthCheck(_req: Request, res: Response) {
  res.status(200).json({
    msg: 'ok',
  });
}

export function vueHandler(req: AnyRequest, res: Response, next: NextFunction) {
  try {
    const vue = path.resolve(path.join(process.cwd(), 'public', 'index.html'));

    if (!fs.existsSync(vue)) {
      if (env === 'development' || env === 'dev') {
        return res.redirect(`http://localhost:3000${req.originalUrl}`);
      }
      throw new Error('index.html not found');
    }

    res.setHeader('Content-Type', 'text/html');
    return res.status(StatusCodes.OK).sendFile(vue);
  } catch (e) {
    next(e);
  }
}

export function notFoundHandler(req: Request, res: Response, _next: NextFunction) {
  res.status(StatusCodes.NOT_FOUND).json({
    status: 'fail',
    request_url: req.originalUrl,
    message: 'The resource does not exist!',
    data: [],
  });
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (err.name === 'CustomAPIError') {
    return res.status(err.statusCode).json({
      status: 'fail',
      request_url: req.originalUrl,
      errors: err?.errors,
      message: env === 'development' ? err.stack : err.message,
      data: [],
    });
  }

  logger.error('server error', { error: err.message, ip: req.ip });

  res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
    status: 'fail',
    request_url: req.originalUrl,
    errors: err?.errors,
    message:
      env === 'development'
        ? err.stack
        : 'The server encountered an internal error or misconfiguration and was unable to complete your request.',
    data: [],
  });
}
