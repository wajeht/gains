import Logger from '../../utils/logger.ts';

import EmailServices from '../email.service.ts';
import * as UsersServices from '../../api/v1/users/users.queries.ts';

export default async function sendHappyBirthdayEmailCron() {
  try {
    Logger.info('***** sendHappyBirthdayEmailCron() cron has started! *****');

    const users = await UsersServices.getAllUsersWhoseBirthdayIsToday();

    await Promise.all(
      users.map((user) => {
        Logger.info(`Happy birthday email was sent to ${user.email}!`);
        return EmailServices.send({
          to: user.email,
          subject: 'Happy Birthday',
          template: 'happy-birthday',
          data: {
            username: user.username,
          },
        });
      }),
    );

    Logger.info('***** sendHappyBirthdayEmailCron() cron has finished! *****');
  } catch (e) {
    Logger.error((e as Error).message);
  }
}
