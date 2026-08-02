const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Convert a UTC unix timestamp + the location's UTC offset into the *local*
 * calendar date (YYYY-MM-DD). We shift the timestamp by the offset and then read
 * it with UTC accessors, which yields the location's wall-clock date regardless
 * of the server's own timezone.
 */
export function localDateString(dtSeconds: number, tzOffsetSeconds: number): string {
  return new Date((dtSeconds + tzOffsetSeconds) * 1000).toISOString().slice(0, 10);
}

/** Human-friendly local date label, e.g. "Sat, Aug 2, 2026". */
export function localDateLabel(dtSeconds: number, tzOffsetSeconds: number): string {
  const d = new Date((dtSeconds + tzOffsetSeconds) * 1000);
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/**
 * Normalise a Dialogflow date parameter into a YYYY-MM-DD string, or null.
 * Handles:
 *  - @sys.date        → "2026-08-02"
 *  - @sys.date-time   → "2026-08-02T09:00:00+05:00"
 *  - @sys.date-period → { startDate, endDate }  (we take startDate)
 */
export function normalizeDateParam(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'string') return isoDatePart(value);

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const candidate = obj.startDate ?? obj.date ?? obj.date_time ?? obj['date-time'];
    if (typeof candidate === 'string') return isoDatePart(candidate);
  }

  return null;
}

/** Extract the YYYY-MM-DD portion from an ISO-ish string. */
function isoDatePart(input: string): string | null {
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;

  const parsed = new Date(input);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);

  return null;
}
