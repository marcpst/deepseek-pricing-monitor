/**
 * Time zone operations based solely on Intl (ICU bundled with Node/Electron).
 * There are no hard-coded UTC offsets: any IANA zone handles DST transitions
 * automatically, including changes that happen while the extension is running.
 */

export interface ZonedDateTimeParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

const MINUTES_PER_DAY = 24 * 60;

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const nameFormatters = new Map<string, Intl.DateTimeFormat>();

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = partsFormatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    partsFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function getNameFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = nameFormatters.get(timeZone);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      timeZoneName: 'short',
    });
    nameFormatters.set(timeZone, formatter);
  }
  return formatter;
}

function assertValidDate(date: Date): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('invalid date');
  }
}

export function getZonedParts(date: Date, timeZone: string): ZonedDateTimeParts {
  assertValidDate(date);
  const values = new Map<string, string>();
  for (const part of getPartsFormatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') {
      values.set(part.type, part.value);
    }
  }
  return {
    year: Number(values.get('year')),
    month: Number(values.get('month')),
    day: Number(values.get('day')),
    hour: Number(values.get('hour')),
    minute: Number(values.get('minute')),
    second: Number(values.get('second')),
  };
}

/** Zone offset from UTC in minutes at the given instant (for example 60 or 120). */
export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const wallClockAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  const wholeSecondUtc = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((wallClockAsUtc - wholeSecondUtc) / 60_000);
}

/** Zone abbreviation (for example CET, CEST); falls back to the UTC offset. */
export function getTimeZoneAbbreviation(date: Date, timeZone: string): string {
  assertValidDate(date);
  const part = getNameFormatter(timeZone)
    .formatToParts(date)
    .find((item) => item.type === 'timeZoneName');
  return part?.value ?? formatUtcOffset(getTimeZoneOffsetMinutes(date, timeZone));
}

/** Formats an offset in minutes as UTC+HH:MM or UTC-HH:MM. */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const absolute = Math.abs(offsetMinutes);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Formats date and time in the given zone as YYYY-MM-DD HH:MM:SS. */
export function formatZonedDateTime(date: Date, timeZone: string): string {
  const parts = getZonedParts(date, timeZone);
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
}

/** Formats UTC date and time as YYYY-MM-DD HH:MM:SS. */
export function formatUtcDateTime(date: Date): string {
  const parts = getZonedParts(date, 'UTC');
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`;
}

/** Shifts a minute-of-day by a zone offset, wrapping across midnight. */
export function shiftMinuteOfDay(minuteOfDay: number, offsetMinutes: number): number {
  return ((minuteOfDay + offsetMinutes) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/** Formats a minute-of-day as HH:MM. */
export function formatMinuteOfDay(minuteOfDay: number): string {
  const normalized = shiftMinuteOfDay(minuteOfDay, 0);
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

/** Weekday number (0 = Sunday) for the local date in the given zone. */
export function getZonedWeekday(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12, 0, 0)).getUTCDay();
}

/**
 * First millisecond of the local calendar day in the given zone. Iteratively
 * corrects the offset so DST transitions are handled correctly.
 */
export function getZonedDayStart(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const midnightAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
  let candidate = midnightAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const offset = getTimeZoneOffsetMinutes(new Date(candidate), timeZone);
    const corrected = midnightAsUtc - offset * 60_000;
    if (corrected === candidate) {
      break;
    }
    candidate = corrected;
  }
  return candidate;
}

/** First millisecond of the next local day in the given zone. */
export function getZonedDayEnd(date: Date, timeZone: string): number {
  const start = getZonedDayStart(date, timeZone);
  return getZonedDayStart(new Date(start + 36 * 3_600_000), timeZone);
}
