import { createApp } from './app';
import { env } from './config/env';
import { logger } from './utils/logger';

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`Weather webhook server listening on http://localhost:${env.port} [${env.nodeEnv}]`);
  logger.info(`  Health:  GET  http://localhost:${env.port}/health`);
  logger.info(`  Webhook: POST http://localhost:${env.port}/webhook`);
});

// Graceful shutdown so nodemon/tsx restarts and container stops close cleanly.
function shutdown(signal: string): void {
  logger.warn(`${signal} received — shutting down gracefully.`);
  server.close(() => {
    logger.info('Server closed.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
