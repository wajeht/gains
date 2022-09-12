import Logger from '../../../utils/logger.js';

export default function help(args) {
  try {
    console.log(args, 'help() function has not been implemented yet!');
    process.exit(0);
  } catch (e) {
    Logger.error(e.message);
    process.exit(1);
  }
}
