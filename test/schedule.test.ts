import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  formatCountdown,
  getCurrentPricingPeriod,
  getNextPricingTransition,
  getPeakIntervalsBetween,
  getPricingSnapshot,
  getTimeUntilNextTransition,
  PEAK_WINDOWS_UTC,
} from '../src/schedule';
import { getZonedDayEnd, getZonedDayStart } from '../src/timezone';

function at(iso: string): Date {
  return new Date(iso);
}

function periodAt(iso: string): string {
  return getCurrentPricingPeriod(at(iso));
}

function transitionAt(iso: string): string {
  return getNextPricingTransition(at(iso)).toISOString();
}

test('base schedule: confirmed UTC PEAK windows', () => {
  assert.deepEqual(
    PEAK_WINDOWS_UTC.map((window) => [window.startHour, window.endHour]),
    [
      [1, 4],
      [6, 10],
    ],
  );
});

test('Monday 00:59 UTC — OFF-PEAK, transition at 01:00', () => {
  const now = '2026-12-14T00:59:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-14T01:00:00.000Z');
  assert.equal(getTimeUntilNextTransition(at(now)), 60_000);
});

test('Monday 01:00 UTC — PEAK, transition at 04:00', () => {
  const now = '2026-12-14T01:00:00.000Z';
  assert.equal(periodAt(now), 'peak');
  assert.equal(transitionAt(now), '2026-12-14T04:00:00.000Z');
});

test('Monday 03:59 UTC — PEAK, transition at 04:00', () => {
  const now = '2026-12-14T03:59:00.000Z';
  assert.equal(periodAt(now), 'peak');
  assert.equal(transitionAt(now), '2026-12-14T04:00:00.000Z');
});

test('Monday 04:00 UTC — OFF-PEAK, transition at 06:00', () => {
  const now = '2026-12-14T04:00:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-14T06:00:00.000Z');
});

test('Monday 05:59 UTC — OFF-PEAK, transition at 06:00', () => {
  const now = '2026-12-14T05:59:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-14T06:00:00.000Z');
});

test('Monday 06:00 UTC — PEAK, transition at 10:00', () => {
  const now = '2026-12-14T06:00:00.000Z';
  assert.equal(periodAt(now), 'peak');
  assert.equal(transitionAt(now), '2026-12-14T10:00:00.000Z');
});

test('Monday 09:59 UTC — PEAK, transition at 10:00', () => {
  const now = '2026-12-14T09:59:00.000Z';
  assert.equal(periodAt(now), 'peak');
  assert.equal(transitionAt(now), '2026-12-14T10:00:00.000Z');
});

test('Monday 10:00 UTC — OFF-PEAK until Tuesday 01:00', () => {
  const now = '2026-12-14T10:00:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-15T01:00:00.000Z');
});

test('Saturday during standard PEAK hours — OFF-PEAK until Monday 01:00', () => {
  const now = '2026-12-19T02:00:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-21T01:00:00.000Z');
});

test('Sunday during standard PEAK hours — OFF-PEAK until Monday 01:00', () => {
  const now = '2026-12-20T07:00:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-21T01:00:00.000Z');
});

test('Friday second PEAK window — transition at 10:00', () => {
  const now = '2026-12-18T08:00:00.000Z';
  assert.equal(periodAt(now), 'peak');
  assert.equal(transitionAt(now), '2026-12-18T10:00:00.000Z');
});

test('Friday to Saturday transition — OFF-PEAK until Monday 01:00', () => {
  const now = '2026-12-18T10:00:00.000Z';
  assert.equal(periodAt(now), 'off-peak');
  assert.equal(transitionAt(now), '2026-12-21T01:00:00.000Z');
});

test('Sunday to Monday transition — PEAK from 01:00', () => {
  const sundayLate = '2026-12-20T23:00:00.000Z';
  assert.equal(periodAt(sundayLate), 'off-peak');
  assert.equal(transitionAt(sundayLate), '2026-12-21T01:00:00.000Z');
  assert.equal(periodAt('2026-12-21T01:00:00.000Z'), 'peak');
});

test('exact transition instants are left-closed', () => {
  const cases = [
    ['2026-12-14T00:59:59.999Z', 'off-peak', '2026-12-14T01:00:00.000Z'],
    ['2026-12-14T01:00:00.000Z', 'peak', '2026-12-14T04:00:00.000Z'],
    ['2026-12-14T03:59:59.999Z', 'peak', '2026-12-14T04:00:00.000Z'],
    ['2026-12-14T04:00:00.000Z', 'off-peak', '2026-12-14T06:00:00.000Z'],
    ['2026-12-14T05:59:59.999Z', 'off-peak', '2026-12-14T06:00:00.000Z'],
    ['2026-12-14T06:00:00.000Z', 'peak', '2026-12-14T10:00:00.000Z'],
    ['2026-12-14T09:59:59.999Z', 'peak', '2026-12-14T10:00:00.000Z'],
    ['2026-12-14T10:00:00.000Z', 'off-peak', '2026-12-15T01:00:00.000Z'],
  ] as const;
  for (const [now, expectedPeriod, expectedTransition] of cases) {
    assert.equal(periodAt(now), expectedPeriod, now);
    assert.equal(transitionAt(now), expectedTransition, now);
  }
});

test('countdown formatting', () => {
  assert.equal(formatCountdown(0), '00:00:00');
  assert.equal(formatCountdown(999), '00:00:00');
  assert.equal(formatCountdown(1000), '00:00:01');
  assert.equal(formatCountdown(61_000), '00:01:01');
  assert.equal(formatCountdown(3_661_000), '01:01:01');
  assert.equal(formatCountdown(90_061_000), '25:01:01');
  assert.equal(formatCountdown(-5000), '00:00:00');
  assert.throws(() => formatCountdown(Number.NaN), RangeError);
  assert.throws(() => formatCountdown(Number.POSITIVE_INFINITY), RangeError);
});

test('system clock changes: results depend only on the supplied date', () => {
  const base = Date.parse('2026-12-14T02:00:00.000Z');
  const earlier = getPricingSnapshot(new Date(base - 30 * 60_000));
  const current = getPricingSnapshot(new Date(base));
  const later = getPricingSnapshot(new Date(base + 90 * 60_000));

  assert.equal(earlier.period, 'peak');
  assert.equal(current.period, 'peak');
  assert.equal(later.period, 'peak');
  assert.equal(earlier.remainingMs, 2.5 * 3_600_000);
  assert.equal(current.remainingMs, 2 * 3_600_000);
  assert.equal(later.remainingMs, 0.5 * 3_600_000);
  assert.equal(earlier.nextTransition.toISOString(), '2026-12-14T04:00:00.000Z');
  assert.equal(current.nextTransition.toISOString(), '2026-12-14T04:00:00.000Z');
  assert.equal(later.nextTransition.toISOString(), '2026-12-14T04:00:00.000Z');

  const repeated = getPricingSnapshot(new Date(base));
  assert.equal(repeated.remainingMs, current.remainingMs);
  assert.equal(repeated.period, current.period);
});

test('Chinese public holiday (Spring Festival) disables PEAK on weekdays', () => {
  const holidayMonday = '2027-02-08T03:00:00.000Z';
  assert.equal(periodAt(holidayMonday), 'off-peak');
  assert.equal(transitionAt(holidayMonday), '2027-02-15T01:00:00.000Z');
  const snapshot = getPricingSnapshot(at(holidayMonday));
  assert.equal(snapshot.holidayToday?.name, 'Spring Festival (春节)');
});

test('make-up working weekend remains OFF-PEAK', () => {
  const workingSunday = '2027-02-14T12:00:00.000Z';
  assert.equal(periodAt(workingSunday), 'off-peak');
  assert.equal(transitionAt(workingSunday), '2027-02-15T01:00:00.000Z');
});

test('Labour Day and National Day holidays disable PEAK', () => {
  assert.equal(periodAt('2027-05-03T02:00:00.000Z'), 'off-peak');
  assert.equal(transitionAt('2027-05-03T02:00:00.000Z'), '2027-05-06T01:00:00.000Z');
  assert.equal(periodAt('2027-10-07T02:00:00.000Z'), 'off-peak');
  assert.equal(transitionAt('2027-10-07T02:00:00.000Z'), '2027-10-08T01:00:00.000Z');
});

test('outside the holiday calendar range the missing year is reported', () => {
  const snapshot = getPricingSnapshot(at('2027-12-31T12:00:00.000Z'));
  assert.deepEqual(snapshot.missingHolidayYears, [2028]);
  const inRange = getPricingSnapshot(at('2027-06-09T12:00:00.000Z'));
  assert.deepEqual(inRange.missingHolidayYears, []);
});

test('invalid input dates are rejected', () => {
  assert.throws(() => getCurrentPricingPeriod(new Date(Number.NaN)), RangeError);
  assert.throws(() => getPricingSnapshot(new Date(Number.NaN)), RangeError);
  assert.throws(() => getNextPricingTransition(new Date('invalid')), RangeError);
});

test('calendar without holiday data does not stop the engine', () => {
  const options = {
    holidays: {
      dates: new Map<string, string>(),
      years: new Set([2026, 2027]),
      errors: [],
    },
  };
  const snapshot = getPricingSnapshot(at('2027-02-08T03:00:00.000Z'), options);
  assert.equal(snapshot.period, 'peak');
  assert.deepEqual(snapshot.missingHolidayYears, []);
});

test('peak intervals are the same in UTC regardless of the display time zone', () => {
  const instant = '2026-12-14T02:30:00.000Z';
  const utcTransition = getNextPricingTransition(at(instant)).toISOString();
  // The engine takes no time zone input by design: local zones affect display only.
  for (const zone of ['Europe/Warsaw', 'America/New_York', 'Asia/Tokyo']) {
    const localDayStart = getZonedDayStart(at(instant), zone);
    const localDayEnd = getZonedDayEnd(at(instant), zone);
    assert.ok(localDayEnd > localDayStart);
    assert.equal(getNextPricingTransition(at(instant)).toISOString(), utcTransition);
  }
});

test('local-day intervals: Los Angeles day contains Monday UTC windows', () => {
  const reference = at('2026-12-14T03:00:00.000Z');
  const zone = 'America/Los_Angeles';
  const intervals = getPeakIntervalsBetween(
    getZonedDayStart(reference, zone),
    getZonedDayEnd(reference, zone),
  );
  assert.equal(intervals.length, 2);
  assert.equal(new Date(intervals[0]!.startMs).toISOString(), '2026-12-14T01:00:00.000Z');
  assert.equal(new Date(intervals[1]!.startMs).toISOString(), '2026-12-14T06:00:00.000Z');
});

test('local-day intervals: Tokyo day contains the same Monday UTC windows', () => {
  const reference = at('2026-12-14T03:00:00.000Z');
  const zone = 'Asia/Tokyo';
  const intervals = getPeakIntervalsBetween(
    getZonedDayStart(reference, zone),
    getZonedDayEnd(reference, zone),
  );
  assert.equal(intervals.length, 2);
  assert.equal(new Date(intervals[0]!.startMs).toISOString(), '2026-12-14T01:00:00.000Z');
  assert.equal(new Date(intervals[1]!.startMs).toISOString(), '2026-12-14T06:00:00.000Z');
});

test('local-day intervals: weekend local day has no PEAK windows', () => {
  const reference = at('2026-12-19T20:00:00.000Z');
  const zone = 'America/Los_Angeles';
  assert.equal(
    getPeakIntervalsBetween(
      getZonedDayStart(reference, zone),
      getZonedDayEnd(reference, zone),
    ).length,
    0,
  );
});

test('getPeakIntervalsBetween rejects an invalid range', () => {
  assert.throws(() => getPeakIntervalsBetween(10, 10), RangeError);
  assert.throws(() => getPeakIntervalsBetween(Number.NaN, 10), RangeError);
});
