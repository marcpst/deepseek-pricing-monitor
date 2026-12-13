import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  formatMinuteOfDay,
  formatUtcDateTime,
  formatUtcOffset,
  formatZonedDateTime,
  getTimeZoneAbbreviation,
  getTimeZoneOffsetMinutes,
  getZonedDayEnd,
  getZonedDayStart,
  getZonedParts,
  getZonedWeekday,
  shiftMinuteOfDay,
} from '../src/timezone';

const WARSAW = 'Europe/Warsaw';
const NEW_YORK = 'America/New_York';
const LOS_ANGELES = 'America/Los_Angeles';
const TOKYO = 'Asia/Tokyo';
const SYDNEY = 'Australia/Sydney';
const KOLKATA = 'Asia/Kolkata';
const KATHMANDU = 'Asia/Kathmandu';

test('winter: Europe/Warsaw uses CET (UTC+1)', () => {
  const date = new Date('2026-01-15T12:00:00Z');
  assert.deepEqual(getZonedParts(date, WARSAW), {
    year: 2026,
    month: 1,
    day: 15,
    hour: 13,
    minute: 0,
    second: 0,
  });
  assert.equal(getTimeZoneOffsetMinutes(date, WARSAW), 60);
  assert.equal(getTimeZoneAbbreviation(date, WARSAW), 'CET');
  assert.equal(formatUtcOffset(60), 'UTC+01:00');
});

test('summer: Europe/Warsaw uses CEST (UTC+2)', () => {
  const date = new Date('2026-07-15T12:00:00Z');
  assert.equal(getZonedParts(date, WARSAW).hour, 14);
  assert.equal(getTimeZoneOffsetMinutes(date, WARSAW), 120);
  assert.equal(getTimeZoneAbbreviation(date, WARSAW), 'CEST');
  assert.equal(formatUtcOffset(120), 'UTC+02:00');
});

test('CET to CEST transition on 2026-03-29', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-03-29T00:59:00Z'), WARSAW), 60);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-03-29T01:00:00Z'), WARSAW), 120);
  assert.equal(
    formatZonedDateTime(new Date('2026-03-29T01:00:00Z'), WARSAW),
    '2026-03-29 03:00:00',
  );
});

test('CEST to CET transition on 2026-10-25', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-10-25T00:59:00Z'), WARSAW), 120);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-10-25T01:00:00Z'), WARSAW), 60);
  assert.equal(
    formatZonedDateTime(new Date('2026-10-25T01:00:00Z'), WARSAW),
    '2026-10-25 02:00:00',
  );
});

test('America/New_York handles DST transitions', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-01-15T12:00:00Z'), NEW_YORK), -300);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-07-15T12:00:00Z'), NEW_YORK), -240);
  assert.equal(getZonedParts(new Date('2026-01-15T12:00:00Z'), NEW_YORK).hour, 7);
  assert.equal(getZonedParts(new Date('2026-07-15T12:00:00Z'), NEW_YORK).hour, 8);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-03-08T06:59:00Z'), NEW_YORK), -300);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-03-08T07:00:00Z'), NEW_YORK), -240);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-11-01T05:59:00Z'), NEW_YORK), -240);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-11-01T06:00:00Z'), NEW_YORK), -300);
});

test('America/Los_Angeles offsets', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-01-15T12:00:00Z'), LOS_ANGELES), -480);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-07-15T12:00:00Z'), LOS_ANGELES), -420);
  assert.equal(
    formatZonedDateTime(new Date('2026-12-14T03:00:00Z'), LOS_ANGELES),
    '2026-12-13 19:00:00',
  );
});

test('Asia/Tokyo has no DST', () => {
  for (const iso of ['2026-01-15T12:00:00Z', '2026-07-15T12:00:00Z']) {
    assert.equal(getTimeZoneOffsetMinutes(new Date(iso), TOKYO), 540);
    assert.equal(getZonedParts(new Date(iso), TOKYO).hour, 21);
  }
  assert.equal(formatUtcOffset(540), 'UTC+09:00');
});

test('Australia/Sydney southern-hemisphere DST', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-01-15T12:00:00Z'), SYDNEY), 660);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-07-15T12:00:00Z'), SYDNEY), 600);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-04-04T15:59:00Z'), SYDNEY), 660);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-04-04T16:00:00Z'), SYDNEY), 600);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-10-03T15:59:00Z'), SYDNEY), 600);
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-10-03T16:00:00Z'), SYDNEY), 660);
});

test('30-minute offset zone (Asia/Kolkata)', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-12-14T03:00:00Z'), KOLKATA), 330);
  assert.equal(formatUtcOffset(330), 'UTC+05:30');
  assert.equal(
    formatZonedDateTime(new Date('2026-12-14T03:00:00Z'), KOLKATA),
    '2026-12-14 08:30:00',
  );
});

test('45-minute offset zone (Asia/Kathmandu)', () => {
  assert.equal(getTimeZoneOffsetMinutes(new Date('2026-12-14T03:00:00Z'), KATHMANDU), 345);
  assert.equal(formatUtcOffset(345), 'UTC+05:45');
  assert.equal(
    formatZonedDateTime(new Date('2026-12-14T03:00:00Z'), KATHMANDU),
    '2026-12-14 08:45:00',
  );
});

test('UTC is a fixed zero-offset zone', () => {
  const date = new Date('2026-12-14T07:36:30Z');
  assert.equal(getTimeZoneOffsetMinutes(date, 'UTC'), 0);
  assert.equal(formatZonedDateTime(date, 'UTC'), '2026-12-14 07:36:30');
  assert.equal(formatUtcDateTime(date), '2026-12-14 07:36:30');
});

test('local day boundaries across zones', () => {
  const reference = new Date('2026-12-14T03:00:00Z');
  assert.equal(
    new Date(getZonedDayStart(reference, LOS_ANGELES)).toISOString(),
    '2026-12-13T08:00:00.000Z',
  );
  assert.equal(
    new Date(getZonedDayEnd(reference, LOS_ANGELES)).toISOString(),
    '2026-12-14T08:00:00.000Z',
  );
  assert.equal(
    new Date(getZonedDayStart(reference, TOKYO)).toISOString(),
    '2026-12-13T15:00:00.000Z',
  );
  assert.equal(
    new Date(getZonedDayEnd(reference, TOKYO)).toISOString(),
    '2026-12-14T15:00:00.000Z',
  );
});

test('a DST transition day is 23 hours long in New York', () => {
  const reference = new Date('2026-03-08T12:00:00Z');
  const start = getZonedDayStart(reference, NEW_YORK);
  const end = getZonedDayEnd(reference, NEW_YORK);
  assert.equal(new Date(start).toISOString(), '2026-03-08T05:00:00.000Z');
  assert.equal(new Date(end).toISOString(), '2026-03-09T04:00:00.000Z');
  assert.equal(end - start, 23 * 3_600_000);
});

test('weekday follows the local date', () => {
  const reference = new Date('2026-12-14T03:00:00Z');
  assert.equal(getZonedWeekday(reference, LOS_ANGELES), 0); // Sunday
  assert.equal(getZonedWeekday(reference, TOKYO), 1); // Monday
  assert.equal(getZonedWeekday(reference, 'UTC'), 1); // Monday
});

test('shifting minutes of day wraps across midnight', () => {
  assert.equal(shiftMinuteOfDay(1 * 60, 60), 2 * 60);
  assert.equal(shiftMinuteOfDay(23 * 60, 120), 60);
  assert.equal(formatMinuteOfDay(2 * 60), '02:00');
  assert.equal(formatMinuteOfDay(23 * 60 + 59), '23:59');
  assert.equal(formatMinuteOfDay(-30), '23:30');
  assert.equal(formatMinuteOfDay(5 * 60 + 45), '05:45');
});

test('invalid dates are rejected', () => {
  assert.throws(() => getZonedParts(new Date(Number.NaN), WARSAW), RangeError);
  assert.throws(() => getTimeZoneOffsetMinutes(new Date('invalid'), WARSAW), RangeError);
});
