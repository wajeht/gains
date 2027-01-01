import type { Request } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';

const options: Partial<Options> = {
  windowMs: 1 * 60 * 1000,
  max: 300,
  statusCode: 429,
  message: (request: Request) => ({
    status: 'fail',
    request_url: request.originalUrl,
    message: 'Too many requests, please try again later.',
  }),
  standardHeaders: true,
  legacyHeaders: false,
};

export const regularLimiter = rateLimit(options);

export const apiLimiter = rateLimit(options);
