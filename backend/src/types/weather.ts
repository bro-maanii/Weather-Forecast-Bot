import { UnitSystem } from '../utils/units';

/** Domain result for the current-weather flow (framework-agnostic). */
export interface CurrentWeather {
  location: string; // e.g. "London, GB"
  description: string; // e.g. "clear sky"
  temp: number;
  feelsLike: number;
  humidity: number; // %
  windSpeed: number;
  units: UnitSystem;
}

/** A single day within a forecast. */
export interface ForecastDay {
  date: string; // YYYY-MM-DD (local to the city)
  label: string; // "Sat, Aug 2, 2026"
  min: number;
  max: number;
  description: string;
  humidity: number; // %
  pop: number; // probability of precipitation, 0..1
}

/** Domain result for the forecast flow. */
export interface Forecast {
  location: string;
  startDate: string; // label of the first day returned
  endDate: string; // label of the last day returned
  days: ForecastDay[];
  clampedNote?: string; // set when the requested window was adjusted to API limits
  units: UnitSystem;
}
