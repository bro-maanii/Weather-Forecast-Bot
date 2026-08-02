import axios, { AxiosInstance } from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { WeatherServiceError } from '../utils/errors';
import { GeoLocation, GeoResult, OneCallResponse } from '../types/openweather';

// Keep well under Dialogflow's ~5s fulfillment timeout.
const REQUEST_TIMEOUT_MS = 4000;

const client: AxiosInstance = axios.create({
  baseURL: env.openWeather.baseUrl,
  timeout: REQUEST_TIMEOUT_MS,
});

function ensureApiKey(): void {
  if (!env.openWeather.apiKey) {
    throw new WeatherServiceError(
      'API_AUTH',
      'The weather service is not configured yet (missing OpenWeather API key).',
    );
  }
}

/**
 * A 401 means different things on different endpoints, and conflating them
 * costs real debugging time:
 *
 *  - Geocoding is on the free tier. A 401 there means the key itself is not
 *    usable — wrong, revoked, or newly created and still activating (OpenWeather
 *    takes a couple of hours). A subscription cannot be the cause.
 *  - One Call 3.0 additionally requires the "One Call by Call" plan, so a 401
 *    there can mean an inactive key OR an active key with no subscription.
 */
const AUTH_MESSAGES = {
  geocoding:
    'The weather service rejected our API key, so I could not look up that city. ' +
    'The key may be wrong or still activating — a newly created OpenWeather key ' +
    'can take a couple of hours before it works.',
  oneCall:
    'The weather service rejected the request. The API key may be inactive, or not ' +
    'yet subscribed to One Call API 3.0 (a new subscription can take a while to ' +
    'take effect).',
} as const;

/**
 * Resolve a free-text city name to coordinates via the OpenWeather Geocoding API.
 * Throws CITY_NOT_FOUND when the API returns no matches.
 */
export async function geocodeCity(city: string): Promise<GeoLocation> {
  ensureApiKey();

  let results: GeoResult[];
  try {
    const res = await client.get<GeoResult[]>('/geo/1.0/direct', {
      params: { q: city, limit: 1, appid: env.openWeather.apiKey },
    });
    results = res.data;
  } catch (err) {
    throw normalizeAxiosError(err, `geocoding "${city}"`, AUTH_MESSAGES.geocoding);
  }

  if (!Array.isArray(results) || results.length === 0) {
    throw new WeatherServiceError(
      'CITY_NOT_FOUND',
      `I couldn't find a city called "${city}". Please check the spelling and try again.`,
    );
  }

  const top = results[0];
  return { name: top.name, country: top.country, state: top.state, lat: top.lat, lon: top.lon };
}

/**
 * Fetch current + 8-day daily forecast for a coordinate via One Call API 3.0.
 * `minutely`, `hourly` and `alerts` are excluded — this flow only needs
 * `current` and `daily`.
 */
export async function fetchOneCall(lat: number, lon: number): Promise<OneCallResponse> {
  ensureApiKey();

  try {
    const res = await client.get<OneCallResponse>('/data/3.0/onecall', {
      params: {
        lat,
        lon,
        appid: env.openWeather.apiKey,
        units: env.openWeather.defaultUnits,
        exclude: 'minutely,hourly,alerts',
      },
    });
    return res.data;
  } catch (err) {
    throw normalizeAxiosError(err, 'fetching weather data', AUTH_MESSAGES.oneCall);
  }
}

/**
 * Map transport/HTTP errors to user-safe WeatherServiceErrors (and log the detail).
 *
 * `authMessage` is the endpoint-specific wording used for a 401 — see AUTH_MESSAGES.
 */
function normalizeAxiosError(
  err: unknown,
  context: string,
  authMessage: string,
): WeatherServiceError {
  if (err instanceof WeatherServiceError) return err;

  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    // Note: params (which include the API key) are never logged.
    logger.error(`OpenWeather error while ${context}`, {
      status,
      code: err.code,
      body: err.response?.data,
    });

    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return new WeatherServiceError(
        'API_TIMEOUT',
        'The weather service took too long to respond. Please try again.',
        err,
      );
    }
    if (status === 401) {
      return new WeatherServiceError('API_AUTH', authMessage, err);
    }
    if (status === 429) {
      return new WeatherServiceError(
        'API_RATE_LIMIT',
        'The weather service is busy right now (rate limit reached). Please try again shortly.',
        err,
      );
    }
    return new WeatherServiceError(
      'API_UNAVAILABLE',
      'The weather service is temporarily unavailable. Please try again later.',
      err,
    );
  }

  logger.error(`Unexpected error while ${context}`, err);
  return new WeatherServiceError('UNKNOWN', 'Something went wrong while getting the weather.', err);
}
