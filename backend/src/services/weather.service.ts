import { env } from '../config/env';
import { WeatherServiceError } from '../utils/errors';
import { localDateLabel, localDateString } from '../utils/date';
import { resolveUnits, UnitSystem } from '../utils/units';
import { GeoLocation, OneCallResponse } from '../types/openweather';
import { CurrentWeather, Forecast, ForecastDay } from '../types/weather';
import { fetchOneCall, geocodeCity } from './openweather.service';

/**
 * Weather business logic. Controllers call these functions and never touch the
 * OpenWeather client, date maths, or clamping directly.
 */

function requireCity(city: string | null): string {
  if (!city || !city.trim()) {
    // Mirrors the bot's slot-filling prompt; also a safety net if the webhook
    // is ever called without a resolved city.
    throw new WeatherServiceError('MISSING_CITY', 'Please provide your city.');
  }
  return city.trim();
}

function formatLocation(loc: GeoLocation): string {
  return `${loc.name}, ${loc.country}`;
}

/** Current weather for a city (geocode → One Call → map `current`). */
export async function getCurrentWeather(cityInput: string | null): Promise<CurrentWeather> {
  const city = requireCity(cityInput);
  const loc = await geocodeCity(city);
  const data = await fetchOneCall(loc.lat, loc.lon);
  const units = resolveUnits(env.openWeather.defaultUnits);

  const c = data.current;
  return {
    location: formatLocation(loc),
    description: c.weather?.[0]?.description ?? 'unknown conditions',
    temp: c.temp,
    feelsLike: c.feels_like,
    humidity: c.humidity,
    windSpeed: c.wind_speed,
    units,
  };
}

/**
 * Forecast for a city starting from `requestedDate` (YYYY-MM-DD) up to the end
 * of the available 8-day window. `requestedDate` of null means "from today".
 */
export async function getForecast(
  cityInput: string | null,
  requestedDate: string | null,
): Promise<Forecast> {
  const city = requireCity(cityInput);
  const loc = await geocodeCity(city);
  const data = await fetchOneCall(loc.lat, loc.lon);
  const units = resolveUnits(env.openWeather.defaultUnits);
  return buildForecast(loc, data, requestedDate, units);
}

/**
 * Map the requested start date onto the One Call `daily` array (8 entries:
 * today + 7 days) and slice from there to the end of the window.
 *
 * Clamping rules (requirement 4 + edge cases):
 *  - date after the window  → DATE_OUT_OF_RANGE (nothing to show)
 *  - date before the window → start from today, with an explanatory note
 *  - date within the window → start from the matching day
 */
function buildForecast(
  loc: GeoLocation,
  data: OneCallResponse,
  requestedDate: string | null,
  units: UnitSystem,
): Forecast {
  const tz = data.timezone_offset;
  const enriched = data.daily.map((raw) => ({
    raw,
    localDate: localDateString(raw.dt, tz),
    label: localDateLabel(raw.dt, tz),
  }));

  const availableStart = enriched[0].localDate;
  const lastDay = enriched[enriched.length - 1];

  let startIndex = 0;
  let clampedNote: string | undefined;

  if (requestedDate) {
    if (requestedDate > lastDay.localDate) {
      throw new WeatherServiceError(
        'DATE_OUT_OF_RANGE',
        `I can only forecast up to ${lastDay.label} (about 8 days ahead). Please choose a date on or before then.`,
      );
    }
    if (requestedDate < availableStart) {
      clampedNote = `The date you asked about (${requestedDate}) has already passed, so here is the forecast starting today.`;
      startIndex = 0;
    } else {
      const idx = enriched.findIndex((e) => e.localDate === requestedDate);
      startIndex = idx >= 0 ? idx : 0;
    }
  }

  const days: ForecastDay[] = enriched.slice(startIndex).map((e) => ({
    date: e.localDate,
    label: e.label,
    min: e.raw.temp.min,
    max: e.raw.temp.max,
    description: e.raw.weather?.[0]?.description ?? 'unknown conditions',
    humidity: e.raw.humidity,
    pop: e.raw.pop ?? 0,
  }));

  return {
    location: formatLocation(loc),
    startDate: days[0].label,
    endDate: days[days.length - 1].label,
    days,
    clampedNote,
    units,
  };
}
