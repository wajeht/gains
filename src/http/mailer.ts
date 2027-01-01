import { createTransport } from 'nodemailer';
import type { Logger } from './logger.ts';

interface Options {
    readonly host: string;
    readonly port: number;
    readonly user: string;
    readonly password: string;
    readonly from: string;
    readonly logger: Logger;
}

interface Mail {
    readonly to: string;
    readonly subject: string;
    readonly text: string;
}

export function createMailer({ host, port, user, password, from, logger }: Options) {
    const transport =
        host &&
        createTransport({
            host,
            port,
            secure: port === 465,
            auth: user ? { user, pass: password } : undefined,
        });
    return {
        /** Nothing waits for an email, so a failure is only logged. */
        async send(mail: Mail) {
            if (!transport) return logger.info('mail.disabled', { subject: mail.subject });
            try {
                await transport.sendMail({ ...mail, from: { name: 'Gains', address: from } });
                logger.info('mail.sent', { subject: mail.subject });
            } catch (error) {
                logger.error('mail.failed', { subject: mail.subject, reason: String(error) });
            }
        },
    };
}

export type Mailer = ReturnType<typeof createMailer>;
