import nodemailer, { type SendMailOptions } from 'nodemailer';
import { email } from '../config/env.ts';
import logger from '../utils/logger.ts';
import { templates, type Templates } from './emails/templates.ts';
import emailConfig from '../config/mail.config.ts';

const transporter = nodemailer.createTransport(emailConfig);

transporter.verify((error, _success) => {
  if (error) {
    logger.error('email service failed', { error: error.message });
  } else {
    logger.info('email service started');
  }
});

interface Email<T extends keyof Templates> {
  to: string;
  subject: string;
  template: T;
  data: Parameters<Templates[T]>[0];
  files?: SendMailOptions['attachments'];
}

export default class EmailService {
  static async send<T extends keyof Templates>({ to, subject, template, data, files }: Email<T>) {
    try {
      const templateFn = templates[template] as (data: Email<T>['data']) => string;
      if (!templateFn) throw new Error(`Template "${template}" not found`);

      const mail = {
        from: `"Gains" <${email.from}>`,
        to,
        subject,
        text: templateFn(data),
        attachments: files,
      };

      const sent = await transporter.sendMail(mail);

      if (!sent) throw new Error('Something went wrong while sending email!');

      logger.info(`${template} email sent to ${to}`);

      return sent;
    } catch (e) {
      logger.error('email send failed', { error: (e as Error).message });
    }
  }
}
