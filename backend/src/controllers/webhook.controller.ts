import { Request, Response } from 'express';
import { WebhookResponse } from '../types/dialogflow';
import { INTENTS, ParsedRequest, parseWebhookRequest } from '../services/dialogflow.service';
import { getCurrentWeather, getForecast } from '../services/weather.service';
import { formatCurrentSentence, formatForecastSentence } from '../utils/format';
import { textResponse } from '../utils/response';
import { WeatherServiceError } from '../utils/errors';
import { logger } from '../utils/logger';

/**
 * Fulfillment webhook entry point.
 *
 * Thin by design: parse → route to a service → format the result. All weather
 * logic (API calls, date maths, clamping) lives in the services layer. Always
 * responds 200 with a friendly message so Dialogflow renders it to the user.
 */
export async function handleWebhook(req: Request, res: Response): Promise<void> {
  const parsed = parseWebhookRequest(req.body);
  logger.info(
    `Webhook intent="${parsed.intent}" city="${parsed.city ?? ''}" date="${parsed.date ?? ''}"`,
  );

  try {
    const response = await route(parsed);
    res.status(200).json(response);
  } catch (err) {
    if (!(err instanceof WeatherServiceError)) {
      logger.error('Unexpected webhook error', err);
    }
    res.status(200).json(textResponse(toUserMessage(err)));
  }
}

/** Map a Dialogflow intent to the matching weather flow. */
async function route(parsed: ParsedRequest): Promise<WebhookResponse> {
  switch (parsed.intent) {
    case INTENTS.CURRENT: {
      const current = await getCurrentWeather(parsed.city);
      return textResponse(formatCurrentSentence(current));
    }

    case INTENTS.FORECAST: {
      // Spec: if no date is provided, current weather is the relevant answer.
      if (!parsed.date) {
        const current = await getCurrentWeather(parsed.city);
        return textResponse(formatCurrentSentence(current));
      }
      const forecast = await getForecast(parsed.city, parsed.date);
      return textResponse(formatForecastSentence(forecast));
    }

    default:
      return textResponse(
        'I can tell you the current weather or the forecast for a city. ' +
          'Try asking, for example, "What is the weather in London?"',
      );
  }
}

/** Known service errors carry a user-safe message; everything else gets a generic one. */
function toUserMessage(err: unknown): string {
  if (err instanceof WeatherServiceError) return err.userMessage;
  return 'Sorry, something went wrong while getting the weather. Please try again in a moment.';
}
