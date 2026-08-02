import dotenv from 'dotenv';

// Load variables from .env into process.env (no-op if the file is absent).
dotenv.config();

/**
 * Read an environment variable, falling back to a default when provided.
 * Throws when a variable is required (no fallback) but missing — this fails
 * fast at boot instead of surfacing a confusing error later.
 */
function getEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const port = Number(getEnv('PORT', '3000'));
if (Number.isNaN(port)) {
  throw new Error('PORT must be a valid number');
}

/**
 * Centralised, typed access to configuration.
 * Server values are validated now (Milestone 1). OpenWeather values are read
 * eagerly but only *validated/consumed* in Milestone 2 when weather logic lands.
 */
export const env = {
  nodeEnv: getEnv('NODE_ENV', 'development'),
  port,
  isProduction: process.env.NODE_ENV === 'production',
  openWeather: {
    apiKey: process.env.OPENWEATHER_API_KEY ?? '',
    baseUrl: process.env.OPENWEATHER_BASE_URL ?? 'https://api.openweathermap.org',
    defaultUnits: process.env.DEFAULT_UNITS ?? 'metric',
  },
} as const;
