import type { Request, Response } from '../../api.types.ts';
import * as MessagesQueries from './messages.queries.ts';
import { StatusCodes } from '../../../config/status-codes.ts';
import logger from '../../../utils/logger.ts';

export async function getConversations(req: Request, res: Response) {
  const { user_id } = req.query;
  const conversations = await MessagesQueries.getConversations(user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Conversations retrieved successfully!',
    data: conversations,
  });
}

export async function getMessages(req: Request, res: Response) {
  const { user_id, perPage, currentPage } = req.query;
  const { other_user_id } = req.params;

  const pagination = {
    perPage: perPage || 50,
    currentPage: currentPage || 1,
  };

  const messages = await MessagesQueries.getMessagesBetweenUsers(
    user_id,
    other_user_id,
    pagination,
  );

  await MessagesQueries.markConversationAsRead(user_id, other_user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Messages retrieved successfully!',
    data: messages.data,
    pagination: messages.pagination,
  });
}

export async function postMessage(req: Request, res: Response) {
  const { sender_id, recipient_id, content } = req.body;

  const [message] = await MessagesQueries.createMessage(sender_id, recipient_id, content);

  logger.info(`User ${sender_id} sent message to ${recipient_id}`);

  res.status(StatusCodes.CREATED).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Message sent successfully!',
    data: message,
  });
}

export async function markAsRead(req: Request, res: Response) {
  const { message_id } = req.params;
  const { recipient_id } = req.body;

  const [message] = await MessagesQueries.markAsRead(message_id, recipient_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Message marked as read!',
    data: message,
  });
}

export async function markConversationAsRead(req: Request, res: Response) {
  const { user_id } = req.body;
  const { other_user_id } = req.params;

  await MessagesQueries.markConversationAsRead(user_id, other_user_id);

  res.status(StatusCodes.OK).json({
    status: 'success',
    request_url: req.originalUrl,
    message: 'Conversation marked as read!',
  });
}
