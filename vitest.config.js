import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['./src/tests/setup.js'],
    env: {
      APP_ENV: 'testing',
      APP_ADMIN_EMAIL: 'admin@example.com',
      APP_COOKIE_SECRET: 'test-cookie-secret',
      APP_JWT_SECRET: 'test-jwt-secret',
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      GOOGLE_OAUTH_REDIRECT_URL: 'http://localhost/api/auth/google/redirect',
      LOG_LEVEL: 'silent',
    },
  },
});
