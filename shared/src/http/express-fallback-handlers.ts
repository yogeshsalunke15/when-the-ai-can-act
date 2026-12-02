/** @file Last handlers of every Express app: JSON 404 for unknown routes and a logged JSON 500 for errors. */
import type { ErrorRequestHandler, Request, Response } from 'express';
import type { Logger } from '../logging/create-service-logger.ts';
import { HTTP_STATUS } from './http-status.ts';

export function handleUnknownRoute(_request: Request, response: Response): void {
  response.status(HTTP_STATUS.NOT_FOUND).json({ error: 'not_found' });
}

export function createUnexpectedErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, request, response, _next) => {
    logger.error({ err: error, method: request.method, path: request.path }, 'unexpected request error');
    response.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ error: 'internal_error' });
  };
}
