import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app.ts';
import logger from '../../utils/logger.ts';

async function getLoggedIp(forwardedFor: string) {
  const error = vi.spyOn(logger, 'error');
  const response = await request(app)
    .post('/api/v1/sessions')
    .set('X-Forwarded-For', forwardedFor)
    .set('Content-Type', 'application/json')
    .send('{ not json');
  expect(response.status).toBe(500);
  return error.mock.calls.find(([message]) => message === 'server error')?.[1]?.ip;
}

describe('client IP', () => {
  afterEach(() => vi.restoreAllMocks());

  it('should be the address Cloudflare saw, not one the client made up', async () => {
    expect(await getLoggedIp('198.51.100.1, 203.0.113.7, 172.68.0.1')).toBe('203.0.113.7');
  });

  it('should be the address Traefik saw on the local network', async () => {
    expect(await getLoggedIp('192.168.4.20')).toBe('192.168.4.20');
  });
});
