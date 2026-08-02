/** Categories of failure the weather flow can produce. */
export type WeatherErrorCode =
  | 'MISSING_CITY'
  | 'CITY_NOT_FOUND'
  | 'DATE_OUT_OF_RANGE'
  | 'API_AUTH'
  | 'API_RATE_LIMIT'
  | 'API_TIMEOUT'
  | 'API_UNAVAILABLE'
  | 'UNKNOWN';

/**
 * Error carrying a machine-readable `code` and a user-safe `userMessage`.
 * Services throw these; the webhook controller maps `userMessage` straight into
 * the Dialogflow reply, so end users never see stack traces or raw API errors.
 */
export class WeatherServiceError extends Error {
  public readonly code: WeatherErrorCode;
  public readonly userMessage: string;

  constructor(code: WeatherErrorCode, userMessage: string, cause?: unknown) {
    super(userMessage, cause !== undefined ? { cause } : undefined);
    this.name = 'WeatherServiceError';
    this.code = code;
    this.userMessage = userMessage;
  }
}
