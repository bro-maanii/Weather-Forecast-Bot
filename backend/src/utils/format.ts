import { CurrentWeather, Forecast } from '../types/weather';
import { speedUnit, tempUnit } from './units';

const round = (n: number): number => Math.round(n);
const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Build the "current weather" sentence shown in the chat, matching the
 * conversational template: `The current weather for {city} is {weather_info}.`
 */
export function formatCurrentSentence(c: CurrentWeather): string {
  const t = tempUnit(c.units);
  const s = speedUnit(c.units);
  const info =
    `${round(c.temp)}${t} (feels like ${round(c.feelsLike)}${t}), ${c.description}, ` +
    `humidity ${c.humidity}%, wind ${round1(c.windSpeed)} ${s}`;
  return `The current weather for ${c.location} is ${info}.`;
}

/**
 * Build the forecast reply, matching the conversational template:
 * `The forecasted weather from {start_date} to {end_date} for {city} is ...`
 * followed by one line per day.
 */
export function formatForecastSentence(f: Forecast): string {
  const t = tempUnit(f.units);
  const lines = f.days.map(
    (d) =>
      `• ${d.label}: high ${round(d.max)}${t} / low ${round(d.min)}${t}, ${d.description}, ` +
      `${Math.round(d.pop * 100)}% chance of precipitation`,
  );
  const header = `The forecasted weather from ${f.startDate} to ${f.endDate} for ${f.location} is:`;
  const note = f.clampedNote ? `\n\nNote: ${f.clampedNote}` : '';
  return `${header}\n${lines.join('\n')}${note}`;
}
