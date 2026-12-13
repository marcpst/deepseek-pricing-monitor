/**
 * UI content builders (status bar text, tooltip, messages) derived from the
 * pure pricing snapshot. This module does not depend on the VS Code API, so
 * every string is deterministically testable.
 */

import {
  DEFAULT_SCHEDULE_OPTIONS,
  formatCountdown,
  getPeakIntervalsBetween,
  PEAK_WINDOWS_UTC,
  SCHEDULE_VERIFIED_ON,
  startOfUtcDay,
  type PricingPeriod,
  type PricingScheduleOptions,
  type PricingSnapshot,
} from './schedule';
import {
  formatMinuteOfDay,
  formatUtcDateTime,
  formatUtcOffset,
  formatZonedDateTime,
  getTimeZoneOffsetMinutes,
  getZonedDayEnd,
  getZonedDayStart,
  getZonedWeekday,
} from './timezone';

export interface DisplayOptions {
  readonly showIcon: boolean;
  readonly showMultiplier: boolean;
}

const HOUR_MS = 3_600_000;
const UTC_SCHEDULE_TEXT = 'Mon–Fri 01:00–04:00 and 06:00–10:00 UTC';
const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

function periodLabel(period: PricingPeriod): string {
  return period === 'peak' ? 'PEAK' : 'OFF-PEAK';
}

function oppositePeriod(period: PricingPeriod): PricingPeriod {
  return period === 'peak' ? 'off-peak' : 'peak';
}

function multiplierText(period: PricingPeriod): string {
  return period === 'peak'
    ? 'PEAK = 2x OFF-PEAK'
    : 'OFF-PEAK = 0.5x PEAK';
}

function weekdayName(reference: Date, timeZone: string): string {
  return WEEKDAYS[getZonedWeekday(reference, timeZone)] ?? '';
}

function localDateTime(reference: Date, timeZone: string): string {
  const offset = formatUtcOffset(getTimeZoneOffsetMinutes(reference, timeZone));
  return `${formatZonedDateTime(reference, timeZone)} (${timeZone}, ${offset})`;
}

function describeLocalDay(reference: Date, snapshot: PricingSnapshot, timeZone: string): string {
  const date = formatZonedDateTime(reference, timeZone).slice(0, 10);
  const head = `${date} (${weekdayName(reference, timeZone)})`;
  if (snapshot.holidayToday !== null) {
    return `${head} — Chinese public holiday: ${snapshot.holidayToday.name} (China date ${snapshot.holidayToday.date})`;
  }
  const weekday = getZonedWeekday(reference, timeZone);
  if (weekday === 0 || weekday === 6) {
    return `${head} — weekend`;
  }
  return `${head} — weekday`;
}

/**
 * Maps today's UTC PEAK windows to local clock times. Offsets are evaluated at
 * each window boundary so a DST transition inside a window is shown correctly.
 */
function localWindowDescriptions(reference: Date, timeZone: string): string[] {
  const utcDayStart = startOfUtcDay(reference.getTime());
  return PEAK_WINDOWS_UTC.map((window) => {
    const startMs = utcDayStart + window.startHour * HOUR_MS;
    const endMs = utcDayStart + window.endHour * HOUR_MS;
    const startOffset = getTimeZoneOffsetMinutes(new Date(startMs), timeZone);
    const endOffset = getTimeZoneOffsetMinutes(new Date(endMs), timeZone);
    const startUtc = formatMinuteOfDay(window.startHour * 60);
    const endUtc = formatMinuteOfDay(window.endHour * 60);
    const startLocal = formatMinuteOfDay(window.startHour * 60 + startOffset);
    const endLocal = formatMinuteOfDay(window.endHour * 60 + endOffset);
    return `${startUtc}–${endUtc} UTC = ${startLocal}–${endLocal} local`;
  });
}

function appendWarnings(lines: string[], warnings: readonly string[]): void {
  for (const warning of warnings) {
    lines.push(`Warning: ${warning}`);
  }
}

export function buildStatusBarText(
  snapshot: PricingSnapshot,
  options: DisplayOptions,
): string {
  const parts: string[] = [];
  if (options.showIcon) {
    parts.push('$(clock)');
  }
  if (snapshot.period === 'peak') {
    parts.push('DEEPSEEK PEAK');
    if (options.showMultiplier) {
      parts.push('×2');
    }
    parts.push(`· OFF-PEAK in ${formatCountdown(snapshot.remainingMs)}`);
  } else {
    parts.push('DEEPSEEK OFF-PEAK');
    parts.push(`· PEAK in ${formatCountdown(snapshot.remainingMs)}`);
  }
  if (snapshot.missingHolidayYears.length > 0) {
    parts.push('$(warning)');
  }
  return parts.join(' ');
}

export function buildTooltipMarkdown(
  reference: Date,
  snapshot: PricingSnapshot,
  timeZone: string,
  warnings: readonly string[] = [],
): string {
  const nextPeriod = periodLabel(oppositePeriod(snapshot.period));
  const lines: string[] = [
    `**DeepSeek API — ${periodLabel(snapshot.period)} rate**`,
    `**Local time:** ${localDateTime(reference, timeZone)}`,
    `**UTC time:** ${formatUtcDateTime(reference)}`,
    `**Next transition:** ${nextPeriod} — ${formatUtcDateTime(snapshot.nextTransition)} UTC / ${formatZonedDateTime(snapshot.nextTransition, timeZone)} local`,
    `**Remaining:** ${formatCountdown(snapshot.remainingMs)}`,
    `**PEAK schedule (UTC):** ${UTC_SCHEDULE_TEXT}; all other hours, weekends and Chinese public holidays are OFF-PEAK.`,
    `**PEAK schedule (local time):** ${localWindowDescriptions(reference, timeZone).join('; ')}. Peak days are defined in UTC (Monday–Friday); local windows may fall on a different local day or cross midnight.`,
    `**Price multiplier:** ${multiplierText(snapshot.period)}`,
    `**Day:** ${describeLocalDay(reference, snapshot, timeZone)}`,
    `**Holiday calendar:** 2026–2027, verified ${SCHEDULE_VERIFIED_ON}`,
  ];

  appendWarnings(lines, warnings);

  if (snapshot.missingHolidayYears.length > 0) {
    lines.push(
      `**$(warning) Warning:** the holiday calendar does not cover ${snapshot.missingHolidayYears.join(', ')} — schedule status is unverified (SCHEDULE UNVERIFIED).`,
    );
  }

  lines.push(
    '---',
    'Status is computed locally from the published DeepSeek pricing schedule; it is not confirmed by DeepSeek billing APIs.',
  );
  return lines.join('\n\n');
}

export function buildDetailsMessage(
  reference: Date,
  snapshot: PricingSnapshot,
  timeZone: string,
  warnings: readonly string[] = [],
): string {
  const nextPeriod = periodLabel(oppositePeriod(snapshot.period));
  const lines = [
    `DeepSeek pricing: ${periodLabel(snapshot.period)} (${multiplierText(snapshot.period)})`,
    `Now: ${localDateTime(reference, timeZone)} / ${formatUtcDateTime(reference)} UTC`,
    `Next transition: ${nextPeriod} at ${formatUtcDateTime(snapshot.nextTransition)} UTC (${formatZonedDateTime(snapshot.nextTransition, timeZone)} local)`,
    `Remaining: ${formatCountdown(snapshot.remainingMs)}`,
  ];
  appendWarnings(lines, warnings);
  lines.push(
    'Status is computed locally from the published schedule — it is not confirmed by DeepSeek billing APIs.',
  );
  return lines.join('\n');
}

export function buildTodayScheduleMessage(
  reference: Date,
  snapshot: PricingSnapshot,
  timeZone: string,
  options: PricingScheduleOptions = DEFAULT_SCHEDULE_OPTIONS,
  warnings: readonly string[] = [],
): string {
  const dayStart = getZonedDayStart(reference, timeZone);
  const dayEnd = getZonedDayEnd(reference, timeZone);
  const intervals = getPeakIntervalsBetween(dayStart, dayEnd, options);
  const localDate = formatZonedDateTime(reference, timeZone).slice(0, 10);
  const lines = [
    `DeepSeek schedule — local day ${localDate} (${weekdayName(reference, timeZone)}), ${timeZone}`,
  ];

  if (intervals.length === 0) {
    const weekday = getZonedWeekday(reference, timeZone);
    const reason =
      snapshot.holidayToday !== null
        ? `Chinese public holiday: ${snapshot.holidayToday.name}`
        : weekday === 0 || weekday === 6
          ? 'weekend'
          : 'schedule gap';
    lines.push(`No PEAK windows overlap this local day (${reason}).`);
  } else {
    for (const interval of intervals) {
      const utcRange = `${formatUtcDateTime(new Date(interval.startMs))} – ${formatUtcDateTime(new Date(interval.endMs))} UTC`;
      const localRange = `${formatZonedDateTime(new Date(interval.startMs), timeZone)} – ${formatZonedDateTime(new Date(interval.endMs), timeZone)} local`;
      lines.push(`${utcRange} = ${localRange}`);
    }
  }

  const nextPeriod = periodLabel(oppositePeriod(snapshot.period));
  lines.push(
    `Now: ${periodLabel(snapshot.period)} — ${nextPeriod} at ${formatUtcDateTime(snapshot.nextTransition)} UTC (${formatZonedDateTime(snapshot.nextTransition, timeZone)} local), in ${formatCountdown(snapshot.remainingMs)}.`,
  );
  appendWarnings(lines, warnings);
  return lines.join('\n');
}
