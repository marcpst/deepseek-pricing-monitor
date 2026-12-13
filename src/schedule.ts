/**
 * DeepSeek API pricing schedule engine — pure TypeScript with no dependency on
 * the VS Code API or the local system time zone.
 *
 * Confirmed schedule (verified 2026-12-13 on the official DeepSeek pricing
 * page):
 * - PEAK: Monday–Friday 01:00–04:00 and 06:00–10:00 UTC (Beijing time
 *   09:00–12:00 and 14:00–18:00), excluding Chinese public holidays.
 * - OFF-PEAK: all other hours, weekends and full Chinese public holidays.
 * - OFF-PEAK rates are half of PEAK rates (PEAK multiplier = 2x).
 *
 * Intervals are left-closed and right-open: [start, end).
 */

import { DEFAULT_HOLIDAY_INDEX, type HolidayIndex } from './holidays';

export type PricingPeriod = 'peak' | 'off-peak';

export interface PricingInterval {
  /** PEAK window start (inclusive), UTC epoch milliseconds. */
  readonly startMs: number;
  /** PEAK window end (exclusive), UTC epoch milliseconds. */
  readonly endMs: number;
}

export interface PricingScheduleOptions {
  readonly holidays: HolidayIndex;
}

export const DEFAULT_SCHEDULE_OPTIONS: PricingScheduleOptions = {
  holidays: DEFAULT_HOLIDAY_INDEX,
};

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** China Standard Time offset from UTC (no daylight saving time). */
const CHINA_OFFSET_MS = 8 * HOUR_MS;
/** Day margin when searching for the next PEAK window (longer than any holiday). */
const MAX_TRANSITION_SCAN_DAYS = 400;

/** PEAK windows in UTC within a day: [01:00, 04:00) and [06:00, 10:00). */
export const PEAK_WINDOWS_UTC = [
  { startHour: 1, endHour: 4 },
  { startHour: 6, endHour: 10 },
] as const;

export const SCHEDULE_VERIFIED_ON = '2026-12-13';
export const DEEPSEEK_PRICING_URL = 'https://api-docs.deepseek.com/quick_start/pricing';

function assertValidDate(date: Date, functionName: string): void {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError(`${functionName}: invalid date`);
  }
}

export function startOfUtcDay(timestampMs: number): number {
  return Math.floor(timestampMs / DAY_MS) * DAY_MS;
}

/** UTC calendar date in YYYY-MM-DD format. */
export function toUtcDateKey(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

/** Calendar date in China Standard Time (UTC+8) in YYYY-MM-DD format. */
export function toChinaDateKey(timestampMs: number): string {
  return new Date(timestampMs + CHINA_OFFSET_MS).toISOString().slice(0, 10);
}

export function getHolidayNameAt(
  timestampMs: number,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): string | undefined {
  return options.holidays.dates.get(toChinaDateKey(timestampMs));
}

function isWeekend(dayStartMs: number): boolean {
  const weekday = new Date(dayStartMs).getUTCDay();
  return weekday === 0 || weekday === 6;
}

/**
 * PEAK windows for the UTC day starting at `dayStartMs`.
 * A day is PEAK only on weekdays that are not Chinese public holidays.
 */
export function getPeakIntervalsForUtcDay(
  dayStartMs: number,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): PricingInterval[] {
  if (isWeekend(dayStartMs)) {
    return [];
  }
  if (options.holidays.dates.has(toChinaDateKey(dayStartMs))) {
    return [];
  }
  return PEAK_WINDOWS_UTC.map((window) => ({
    startMs: dayStartMs + window.startHour * HOUR_MS,
    endMs: dayStartMs + window.endHour * HOUR_MS,
  }));
}

/**
 * PEAK windows intersecting [startMs, endMs). Used to present a local day's
 * schedule, which may span more than one UTC day.
 */
export function getPeakIntervalsBetween(
  startMs: number,
  endMs: number,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): PricingInterval[] {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new RangeError('getPeakIntervalsBetween: invalid range');
  }
  const intervals: PricingInterval[] = [];
  const firstDay = startOfUtcDay(startMs - DAY_MS);
  const lastDay = startOfUtcDay(endMs + DAY_MS);
  for (let dayStart = firstDay; dayStart <= lastDay; dayStart += DAY_MS) {
    for (const interval of getPeakIntervalsForUtcDay(dayStart, options)) {
      if (interval.endMs > startMs && interval.startMs < endMs) {
        intervals.push(interval);
      }
    }
  }
  return intervals;
}

export function getCurrentPricingPeriod(
  date: Date,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): PricingPeriod {
  assertValidDate(date, 'getCurrentPricingPeriod');
  const timestamp = date.getTime();
  const dayStart = startOfUtcDay(timestamp);
  for (const interval of getPeakIntervalsForUtcDay(dayStart, options)) {
    if (timestamp >= interval.startMs && timestamp < interval.endMs) {
      return 'peak';
    }
  }
  return 'off-peak';
}

export interface PricingSnapshot {
  readonly period: PricingPeriod;
  readonly nextTransition: Date;
  readonly remainingMs: number;
  readonly currentInterval: PricingInterval | null;
  readonly nextInterval: PricingInterval | null;
  /** Chinese holiday in effect at the computed instant (China Standard Time date). */
  readonly holidayToday: { readonly date: string; readonly name: string } | null;
  /** Holiday calendar years missing for the current date or the next transition. */
  readonly missingHolidayYears: readonly number[];
  readonly utcDateKey: string;
  readonly chinaDateKey: string;
}

/**
 * Full pricing state for the given instant. Every value is derived from the
 * supplied date — the function keeps no state between calls.
 */
export function getPricingSnapshot(
  date: Date,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): PricingSnapshot {
  assertValidDate(date, 'getPricingSnapshot');
  const timestamp = date.getTime();
  const dayStart = startOfUtcDay(timestamp);

  let currentInterval: PricingInterval | null = null;
  let nextInterval: PricingInterval | null = null;
  let nextTransitionMs = -1;

  for (let dayOffset = 0; dayOffset <= MAX_TRANSITION_SCAN_DAYS; dayOffset += 1) {
    const intervals = getPeakIntervalsForUtcDay(
      dayStart + dayOffset * DAY_MS,
      options,
    );
    for (const interval of intervals) {
      if (timestamp >= interval.startMs && timestamp < interval.endMs) {
        currentInterval = interval;
        nextTransitionMs = interval.endMs;
        break;
      }
      if (interval.startMs > timestamp) {
        nextInterval = interval;
        nextTransitionMs = interval.startMs;
        break;
      }
    }
    if (nextTransitionMs >= 0) {
      break;
    }
  }

  if (nextTransitionMs < 0) {
    throw new Error('getPricingSnapshot: no next PEAK window found');
  }

  const chinaDateKey = toChinaDateKey(timestamp);
  const holidayName = options.holidays.dates.get(chinaDateKey);
  const yearsToCheck = new Set([
    Number(toChinaDateKey(timestamp).slice(0, 4)),
    Number(toChinaDateKey(nextTransitionMs).slice(0, 4)),
  ]);
  const missingHolidayYears = [...yearsToCheck]
    .filter((year) => !options.holidays.years.has(year))
    .sort((a, b) => a - b);

  return {
    period: currentInterval === null ? 'off-peak' : 'peak',
    nextTransition: new Date(nextTransitionMs),
    remainingMs: nextTransitionMs - timestamp,
    currentInterval,
    nextInterval,
    holidayToday:
      holidayName === undefined
        ? null
        : { date: chinaDateKey, name: holidayName },
    missingHolidayYears,
    utcDateKey: toUtcDateKey(timestamp),
    chinaDateKey,
  };
}

export function getNextPricingTransition(
  date: Date,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): Date {
  return getPricingSnapshot(date, options).nextTransition;
}

export function getTimeUntilNextTransition(
  date: Date,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
): number {
  return getPricingSnapshot(date, options).remainingMs;
}

/**
 * Formats remaining time as HH:MM:SS. Negative values are clamped to zero and
 * fractional seconds are truncated (the counter reaches 00:00:00 exactly at the
 * transition instant).
 */
export function formatCountdown(milliseconds: number): string {
  if (!Number.isFinite(milliseconds)) {
    throw new RangeError('formatCountdown: invalid time value');
  }
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
