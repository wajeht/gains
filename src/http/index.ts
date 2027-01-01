import { join } from 'path';
import { devApiPort, serverConfig } from './config.ts';
import { createContext } from './context.ts';
import { createGoogle } from './google.ts';
import { createLogger } from './logger.ts';
import { createMailer } from './mailer.ts';
import { createHttpServer } from './server.ts';

process.umask(0o077);
const logger = createLogger();
const parsed = serverConfig.safeParse(Bun.env);
if (!parsed.success) {
    logger.error('server.configuration.invalid', {
        fields: parsed.error.issues.map((issue) => issue.path.join('.')).join(','),
    });
    process.exit(1);
}
const config = parsed.data;
const production = Bun.env.NODE_ENV === 'production';
const context = createContext({
    databaseFile: config.DATABASE_FILE,
    logger,
    adminEmail: config.ADMIN_EMAIL,
    secureCookies: config.APP_URL.startsWith('https:'),
    google: createGoogle({
        clientId: config.GOOGLE_CLIENT_ID,
        clientSecret: config.GOOGLE_CLIENT_SECRET,
        redirectUrl: new URL('/api/auth/google/redirect', config.APP_URL).href,
    }),
    mailer: createMailer({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        user: config.SMTP_USER,
        password: config.SMTP_PASSWORD,
        from: config.SMTP_FROM,
        logger,
    }),
});
context.birthdays.start();
const server = createHttpServer({
    context,
    logger,
    hostname: config.HOST,
    port: production ? 80 : devApiPort,
    clientDirectory: production ? join(import.meta.dirname, '../client') : undefined,
});
server.start();

async function stopServer() {
    await server.stop();
}

process.once('SIGINT', stopServer);
process.once('SIGTERM', stopServer);
