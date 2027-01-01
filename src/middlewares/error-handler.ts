import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/app-error';

export const notFoundHandler: RequestHandler = (req) => {
  throw new AppError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.path} does not exist`);
};

/** Maps errors raised by Express itself (bad JSON, oversized body, bad URL encoding) to AppError. */
function fromExpressError(error: unknown): AppError | undefined {
  if (!(error instanceof Error) || !('status' in error)) return undefined;
  const status = Number(error.status);
  if (!(status >= 400 && status < 500)) return undefined;
  const type = 'type' in error ? error.type : undefined;
  if (type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  return new AppError(status, 'BAD_REQUEST', 'The request could not be processed');
}

// Express recognises error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  const known = error instanceof AppError ? error : fromExpressError(error);
  if (!known) console.error(error);

  const { status, code, message, details } =
    known ?? new AppError(500, 'INTERNAL_ERROR', 'Something went wrong');
  res.status(status).json({ error: { code, message, ...(details && { details }) } });
};
