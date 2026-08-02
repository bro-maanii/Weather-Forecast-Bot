import { DialogflowParameters, WebhookRequest } from '../types/dialogflow';
import { normalizeDateParam } from '../utils/date';

/** Intent display names this webhook fulfils (must match the Dialogflow agent, built in M3). */
export const INTENTS = {
  CURRENT: 'weather.current',
  FORECAST: 'weather.forecast',
} as const;

/** Result of parsing a Dialogflow WebhookRequest into the fields we care about. */
export interface ParsedRequest {
  intent: string;
  city: string | null;
  date: string | null; // normalised YYYY-MM-DD, or null
  queryText: string;
}

// Parameter aliases — resilient to how the agent names its @sys.geo-city / @sys.date params.
const CITY_KEYS = ['geo-city', 'city', 'geo-city-generic', 'location', 'address'];
const DATE_KEYS = ['date', 'date-time', 'datetime', 'date_time', 'date-period'];

function pickParam(params: DialogflowParameters, keys: string[]): unknown {
  for (const key of keys) {
    const value = params[key];
    if (value === undefined || value === null) continue;
    if (typeof value === 'string' && value.trim() === '') continue;
    return value;
  }
  return null;
}

function toCity(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Parse the raw Dialogflow request body using the typed contract and extract
 * the intent name, city, and (normalised) date. Defensive against malformed or
 * partial payloads — always returns a well-formed ParsedRequest.
 */
export function parseWebhookRequest(body: unknown): ParsedRequest {
  const req = (body ?? {}) as Partial<WebhookRequest>;
  const queryResult = req.queryResult ?? {};
  const params = (queryResult.parameters ?? {}) as DialogflowParameters;

  return {
    intent: queryResult.intent?.displayName ?? '',
    city: toCity(pickParam(params, CITY_KEYS)),
    date: normalizeDateParam(pickParam(params, DATE_KEYS)),
    queryText: queryResult.queryText ?? '',
  };
}
