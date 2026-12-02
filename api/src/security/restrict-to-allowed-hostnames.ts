/** @file Rejects requests whose Host header is not one of ours, which blocks DNS rebinding attacks on the local app. */
import { HTTP_STATUS } from '@actwise/shared/http';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

export function restrictToAllowedHostnames(allowedHostnames: readonly string[]): RequestHandler {
  const allowedHostnameSet = new Set(allowedHostnames.map((hostname) => hostname.toLowerCase()));

  return (request: Request, response: Response, next: NextFunction) => {
    const isAllowedHostname = allowedHostnameSet.has(request.hostname.toLowerCase());

    if (isAllowedHostname) {
      next();
      return;
    }
    response.status(HTTP_STATUS.MISDIRECTED_REQUEST).json({ error: 'unknown_hostname' });
  };
}
