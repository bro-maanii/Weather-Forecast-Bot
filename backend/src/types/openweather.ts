/**
 * Typed models for the OpenWeather API responses this service consumes.
 *
 * Geocoding API:   https://openweathermap.org/api/geocoding-api
 * One Call API 3.0: https://openweathermap.org/api/one-call-3
 *
 * Only the fields actually used are modelled; the payloads contain more.
 */

/** Raw item from the Geocoding API (`/geo/1.0/direct`). */
export interface GeoResult {
  name: string;
  local_names?: Record<string, string>;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

/** Normalised location used internally. */
export interface GeoLocation {
  name: string;
  country: string;
  state?: string;
  lat: number;
  lon: number;
}

export interface WeatherCondition {
  id: number;
  main: string;
  description: string;
  icon: string;
}

/** `current` block of the One Call response. */
export interface CurrentBlock {
  dt: number;
  temp: number;
  feels_like: number;
  pressure: number;
  humidity: number;
  wind_speed: number;
  wind_deg?: number;
  clouds?: number;
  uvi?: number;
  visibility?: number;
  weather: WeatherCondition[];
}

export interface DailyTemp {
  day: number;
  min: number;
  max: number;
  night: number;
  eve: number;
  morn: number;
}

/** One entry of the `daily` array (One Call returns 8: today + 7 days). */
export interface DailyBlock {
  dt: number;
  summary?: string;
  temp: DailyTemp;
  pressure: number;
  humidity: number;
  wind_speed: number;
  wind_deg?: number;
  weather: WeatherCondition[];
  clouds?: number;
  pop?: number;
  rain?: number;
  uvi?: number;
}

/** One Call API 3.0 response (`/data/3.0/onecall`). */
export interface OneCallResponse {
  lat: number;
  lon: number;
  timezone: string;
  timezone_offset: number;
  current: CurrentBlock;
  daily: DailyBlock[];
}
