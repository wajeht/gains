import type { Request, Response } from '../../api.types.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import * as VideosQueries from './videos.queries.ts';

export async function getVideo(req: Request, res: Response) {
  const id = req.params.id;
  const video = await VideosQueries.findVideoById(id, req.user.user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'The resource was returned successfully!',
    data: video,
  });
}
