import { Request, Response } from 'express';
import { getCurrentWeather, getForecast } from '../services/weather.service';
import { WeatherServiceError, WeatherErrorCode } from '../utils/errors';
import { logger } from '../utils/logger';

/**
 * REST controllers for the web frontend (and any other HTTP client).
 *
 * These reuse the SAME weather service as the Dialogflow webhook — the business
 * logic lives in one place. The only difference from the webhook is the shape of
 * the response: proper JSON + HTTP status codes (REST style) rather than the
 * webhook's always-200 Dialogflow envelope.
 */

/** Read a query param as a trimmed non-empty string, else null. */
function queryString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Map a domain error code to the most appropriate HTTP status. */
const STATUS_BY_CODE: Record<WeatherErrorCode, number> = {
  MISSING_CITY: 400, // Bad Request — caller omitted ?city
  CITY_NOT_FOUND: 404, // Not Found — no such city
  DATE_OUT_OF_RANGE: 422, // Unprocessable — date beyond the 8-day window
  API_AUTH: 502, // Bad Gateway — upstream rejected our key
  API_RATE_LIMIT: 429, // Too Many Requests — upstream rate limit
  API_TIMEOUT: 504, // Gateway Timeout — upstream too slow
  API_UNAVAILABLE: 502, // Bad Gateway — upstream unavailable
  UNKNOWN: 500, // Internal Server Error
};

function sendError(res: Response, err: unknown): void {
  if (err instanceof WeatherServiceError) {
    res.status(STATUS_BY_CODE[err.code]).json({ error: err.userMessage, code: err.code });
    return;
  }
  logger.error('Unexpected error in weather REST controller', err);
  res.status(500).json({ error: 'Something went wrong while getting the weather.', code: 'UNKNOWN' });
}

/** GET /api/weather/current?city=London */
export async function getCurrentWeatherHandler(req: Request, res: Response): Promise<void> {
  try {
    const weather = await getCurrentWeather(queryString(req.query.city));
    res.status(200).json(weather);
  } catch (err) {
    sendError(res, err);
  }
}

/** GET /api/weather/forecast?city=London&date=2026-08-05  (date optional) */
export async function getForecastHandler(req: Request, res: Response): Promise<void> {
  try {
    const forecast = await getForecast(queryString(req.query.city), queryString(req.query.date));
    res.status(200).json(forecast);
  } catch (err) {
    sendError(res, err);
  }
}
