import { Request, Response } from 'express';

/** Liveness/readiness probe — cheap, dependency-free status payload. */
export function handleHealth(_req: Request, res: Response): void {
  res.status(200).json({
    status: 'ok',
    service: 'weather-forecast-bot-webhook',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
}
