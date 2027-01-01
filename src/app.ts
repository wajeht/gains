import path from 'path';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import express from 'express';
import cookieParser from 'cookie-parser';
import apiRoutes from './api/api.routes.ts';
import * as AppRoutes from './app.routes.ts';
import { regularLimiter, apiLimiter } from './config/rate-limiter.config.ts';
import { jwt_secret } from './config/env.ts';
import CustomError from './api/api.errors.ts';

const app = express();

// Requests come through Cloudflare and then Traefik, so the client is two proxies away.
app.set('trust proxy', 2);

// Google tokens are for the server only, so they never go out in a response.
const PRIVATE_FIELDS = ['google_access_token', 'google_refresh_token', 'google_token_expires_at'];
app.set('json replacer', (key: string, value: unknown) =>
  PRIVATE_FIELDS.includes(key) ? undefined : value,
);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'default-src': ["'self'"],
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          'gains.jaw.dev',
          'localhost',
          'static.cloudflareinsights.com',
          'umami.jaw.dev',
          'www.youtube.com',
        ],
        'img-src': [
          "'self'",
          'data:',
          'i.ytimg.com',
          'img.youtube.com',
          'dummyimage.com',
          '*.googleusercontent.com',
        ],
        'frame-src': ["'self'", 'www.youtube.com', 'youtube.com'],
        'connect-src': [
          "'self'",
          'umami.jaw.dev',
          'www.youtube.com',
          'youtube.com',
          '*.youtube.com',
          '*.googlevideo.com',
        ],
        'manifest-src': ["'self'"],
      },
    },
  }),
);

app.use(cors());
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(jwt_secret));
app.use(
  express.static(path.resolve(path.join(process.cwd(), 'public')), {
    maxAge: 2592000000,
  }),
);

app.use('/api', apiLimiter, apiRoutes);
app.use('/healthz', AppRoutes.getHealthCheck);

app.use((req, _res, next) => {
  if (req.url.match(/\/api\/v\d\//g)) {
    throw new CustomError.BadRequestError('The resource does not exist!');
  }
  next();
});

app.use('/{*splat}', regularLimiter, AppRoutes.vueHandler);

app.use(AppRoutes.notFoundHandler);
app.use(AppRoutes.errorHandler);

export default app;
