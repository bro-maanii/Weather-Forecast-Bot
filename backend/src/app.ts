import express, { Application } from 'express';
import routes from './routes';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

/**
 * Builds and configures the Express application.
 * Kept separate from `server.ts` (which owns process/server lifecycle) so the
 * app can be imported and exercised in isolation — e.g. by tests or a smoke script.
 */
export function createApp(): Application {
  const app = express();

  // Parse JSON bodies (Dialogflow sends application/json).
  app.use(express.json());
  app.use(requestLogger);

  // Root info route — handy sanity check in a browser.
  app.get('/', (_req, res) => {
    res.json({
      service: 'weather-forecast-bot-webhook',
      message: 'Dialogflow ES fulfillment webhook. Try GET /health or POST /webhook.',
    });
  });

  // Feature routes: /health, /webhook
  app.use('/', routes);

  // Fallbacks (order matters: 404 first, then the error handler last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
