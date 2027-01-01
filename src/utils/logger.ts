import type { NextFunction, Request, Response } from '../api/api.types.ts';
import crypto from 'crypto';
import { styleText } from 'node:util';
import { AsyncLocalStorage } from 'async_hooks';

type Data = Record<string, unknown>;

const store = new AsyncLocalStorage<Data>();
const levelColors = { debug: 'magenta', info: 'cyan', warn: 'yellow', error: 'red' } as const;

export function createLogger(service = 'app') {
  const ctx = () => store.getStore() || {};

  const set = (data: Data) => Object.assign(ctx(), data);

  const withContext = <T>(data: Data, fn: () => T) => store.run({ ...ctx(), ...data }, fn);

  const log = (level: keyof typeof levelColors, msg: string, data: Data = {}) => {
    if (process.env?.LOG_LEVEL === 'silent') return;
    const output = JSON.stringify({
      ts: new Date().toISOString(),
      level,
      service,
      msg,
      ...ctx(),
      ...data,
    });
    process.stdout.write(styleText(levelColors[level], output) + '\n');
  };

  const middleware = () => (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    const init = {
      request_id: req.get('x-request-id') || 'req_' + crypto.randomBytes(8).toString('hex'),
      method: req.method,
      path: req.path,
    };

    res.on('finish', () =>
      log('info', 'request', { status: res.statusCode, ms: Date.now() - start }),
    );

    store.run(init, next);
  };

  return {
    middleware,
    set,
    withContext,
    info: (msg: string, data?: Data) => log('info', msg, data),
    warn: (msg: string, data?: Data) => log('warn', msg, data),
    error: (msg: string, data?: Data) => log('error', msg, data),
    debug: (msg: string, data?: Data) => log('debug', msg, data),
  };
}

const logger = createLogger('gains');
export default logger;
