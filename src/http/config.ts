import { z } from 'zod';

export const devApiPort = 8080;

export const serverConfig = z.object({
    HOST: z.string().trim().min(1).default('127.0.0.1'),
    DATABASE_FILE: z.string().trim().min(1).default('./data/gains.sqlite'),
});
