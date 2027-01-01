import type { Request, Response } from '../../api.types.ts';
import * as ReportsQueries from './reports.queries.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import { calculateE1RM, summarizeSets } from '../../../utils/helpers.ts';

export async function getAverageIntensity(req: Request, res: Response) {
  const { user_id } = req.params;

  const sets = await ReportsQueries.getRecentSets(user_id);

  // Intensity is the weight of a set as a percentage of the best e1RM of its exercise.
  const data = summarizeSets(sets).map(({ exercise_id, name, sets, reps, volume, e1rm }) => ({
    exercise_id,
    name,
    sets,
    average_weight: Math.round(volume / reps),
    e1rm,
    intensity: Math.round((volume / reps / e1rm) * 100),
  }));

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data,
  });
}

export async function getMaxesOverTime(req: Request, res: Response) {
  const { user_id } = req.params;

  const [recent, earlier] = await Promise.all([
    ReportsQueries.getRecentSets(user_id),
    ReportsQueries.getEarlierSets(user_id),
  ]);
  const previous = new Map(summarizeSets(earlier).map((e) => [e.exercise_id, e.e1rm]));

  const data = summarizeSets(recent)
    .map(({ exercise_id, name, e1rm }) => ({
      exercise_id,
      name,
      previous: previous.get(exercise_id),
      current: e1rm,
      gain: e1rm - (previous.get(exercise_id) ?? e1rm),
    }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain);

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data,
  });
}

export async function getHighRpe(req: Request, res: Response) {
  const { user_id } = req.params;

  const sets = await ReportsQueries.getRecentHighRpeSets(user_id);

  const data = sets.map((set) => ({ ...set, e1rm: calculateE1RM(set.weight, set.rpe, set.reps) }));

  return res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data,
  });
}
