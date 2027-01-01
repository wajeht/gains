import { z } from 'zod';

export const devApiPort = 8080;

const required = z.string().trim().min(1);

export const serverConfig = z.object({
    HOST: required.default('127.0.0.1'),
    DATABASE_FILE: required.default('./data/gains.sqlite'),
    APP_URL: z.url({ protocol: /^https?$/ }).default('http://localhost'),
    ADMIN_EMAIL: z.string().trim().toLowerCase().default(''),
    GOOGLE_CLIENT_ID: z.string().trim().default(''),
    GOOGLE_CLIENT_SECRET: z.string().trim().default(''),
    SMTP_HOST: z.string().trim().default(''),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: z.string().trim().default(''),
    SMTP_PASSWORD: z.string().default(''),
    SMTP_FROM: required.default('gains@localhost'),
});
