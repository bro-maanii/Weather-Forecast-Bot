import { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger';

/** Logs each request's method, path, status and duration once the response finishes. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
  });
  next();
}
