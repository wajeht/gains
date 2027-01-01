import AdmZip from 'adm-zip';
import dayjs from 'dayjs';
import Papa from 'papaparse';

import * as AccessCodesQueries from '../../api/v1/access-codes/access-codes.queries.js';
import * as BlocksQueries from '../../api/v1/blocks/blocks.queries.js';
import * as ExerciseCategoriesQueries from '../../api/v1/exercise-categories/exercise-categories.queries.js';
import * as ExercisesQueries from '../../api/v1/exercises/exercises.queries.js';
import * as LogsQueries from '../../api/v1/logs/logs.queries.js';
import * as SessionsQueries from '../../api/v1/sessions/sessions.queries.js';
import * as SetsQueries from '../../api/v1/sets/sets.queries.js';
import * as UsersQueries from '../../api/v1/users/users.queries.js';
import * as VariablesQueries from '../../api/v1/variables/variables.queries.js';
import Logger from '../../utils/logger.js';
import EmailService from '../email.service.js';

async function getUserData(user_id) {
  return {
    sessions: (await SessionsQueries.getSessionsByUserId(user_id)).data,
    'exercise-categories':
      await ExerciseCategoriesQueries.getAllExerciseCategoriesByUserId(user_id),
    exercises: await ExercisesQueries.getExerciseByUserId(user_id),
    blocks: await BlocksQueries.getBlocksByUserId(user_id),
    calories: (await VariablesQueries.getAllCaloriesOfAUser(user_id)).data,
    recovery: (await VariablesQueries.getRecovery(user_id)).data,
    bodyweight: (await VariablesQueries.getAllBodyweightOfAUser(user_id)).data,
    sets: await SetsQueries.getAllSetsByUserId(user_id),
    logs: await LogsQueries.getAllLogsByUserId(user_id),
    'access-codes': await AccessCodesQueries.getAccessCodesByUserId(user_id),
  };
}

/** Emails users a zip of their data. It's built in memory, as production can't write to disk. */
async function emailUserData(user_id) {
  const name = `${dayjs().format('YYYY-MM-DD-HH-mm-ss-A')}-user-id-${user_id}`;
  const zip = new AdmZip();

  for (const [table, rows] of Object.entries(await getUserData(user_id))) {
    zip.addFile(`${name}-${table}.csv`, Buffer.from(Papa.unparse(rows)));
  }

  const [user] = await UsersQueries.findUserById(user_id);

  await EmailService.send({
    to: user.email,
    subject: 'Your Gains data is ready to download',
    template: 'download-user-data',
    data: { username: user.username },
    files: [{ filename: `${name}.zip`, content: zip.toBuffer() }],
  });
}

// Runs in the background, so the request doesn't wait for it.
export default function InitiateDownloadUserDataJob(user_id) {
  emailUserData(user_id).catch((err) => {
    Logger.error(`Download user data job failed: ${err.message}`);
  });
}
