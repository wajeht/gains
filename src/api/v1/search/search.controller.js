import * as SearchQueries from './search.queries.js';
import { StatusCodes } from '../../../config/status-codes.js';

export async function getSearch(req, res) {
  const { q } = req.query;
  const { user_id } = req.user;

  const [exercises, sessions, blocks, users] = await Promise.all([
    SearchQueries.searchOwn('exercises', user_id, q),
    SearchQueries.searchOwn('sessions', user_id, q),
    SearchQueries.searchOwn('blocks', user_id, q),
    SearchQueries.searchUsers(q),
  ]);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: [{ exercises, sessions, blocks, users }],
  });
}
