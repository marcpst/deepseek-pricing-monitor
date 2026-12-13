import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  CHINESE_HOLIDAY_CALENDAR,
  createHolidayIndex,
  DEFAULT_HOLIDAY_INDEX,
  getHolidayName,
  validateHolidayCalendar,
  type ChineseHolidayYear,
} from '../src/holidays';

test('bundled holiday calendar is valid', () => {
  assert.deepEqual(validateHolidayCalendar(CHINESE_HOLIDAY_CALENDAR), []);
  assert.deepEqual(DEFAULT_HOLIDAY_INDEX.errors, []);
});

test('calendar covers 2026 and 2027 with the official ranges', () => {
  assert.deepEqual([...DEFAULT_HOLIDAY_INDEX.years].sort(), [2026, 2027]);
  const count2026 = CHINESE_HOLIDAY_CALENDAR.find((entry) => entry.year === 2026)?.days.length;
  const count2027 = CHINESE_HOLIDAY_CALENDAR.find((entry) => entry.year === 2027)?.days.length;
  assert.equal(count2026, 33);
  assert.equal(count2027, 29);
});

test('index returns holiday names for statutory days off', () => {
  assert.equal(getHolidayName('2027-02-05'), 'Spring Festival (春节)');
  assert.equal(getHolidayName('2027-02-13'), 'Spring Festival (春节)');
  assert.equal(getHolidayName('2027-10-07'), 'National Day (国庆节)');
  assert.equal(getHolidayName('2027-06-09'), 'Dragon Boat Festival (端午节)');
  assert.equal(getHolidayName('2027-02-14'), undefined);
});

test('validation detects a duplicate date', () => {
  const calendar: ChineseHolidayYear[] = [
    {
      year: 2027,
      source: 'test',
      days: [
        { date: '2027-01-01', name: "New Year's Day (元旦)" },
        { date: '2027-01-01', name: "New Year's Day (元旦)" },
      ],
    },
  ];
  const errors = validateHolidayCalendar(calendar);
  assert.equal(errors.filter((error) => error.includes('duplicate date')).length, 1);
});

test('validation detects a non-existent date', () => {
  const calendar: ChineseHolidayYear[] = [
    { year: 2027, source: 'test', days: [{ date: '2027-02-30', name: 'Test' }] },
  ];
  assert.deepEqual(validateHolidayCalendar(calendar), [
    'year 2027: invalid date "2027-02-30"',
  ]);
});

test('validation detects a date outside the declared year', () => {
  const calendar: ChineseHolidayYear[] = [
    { year: 2027, source: 'test', days: [{ date: '2026-12-31', name: 'Test' }] },
  ];
  assert.deepEqual(validateHolidayCalendar(calendar), [
    'year 2027: date 2026-12-31 is outside the year',
  ]);
});

test('validation detects bad format, missing name and an empty year', () => {
  const calendar: ChineseHolidayYear[] = [
    {
      year: 2027,
      source: 'test',
      days: [
        { date: '2027-1-01', name: 'Test' },
        { date: '2027-01-02', name: '   ' },
      ],
    },
    { year: 2028, source: 'test', days: [] },
  ];
  const errors = validateHolidayCalendar(calendar);
  assert.ok(errors.some((error) => error.includes('invalid date "2027-1-01"')));
  assert.ok(errors.some((error) => error.includes('has no holiday name')));
  assert.ok(errors.some((error) => error.includes('year 2028: calendar has no days')));
});

test('validation detects a duplicate year and an invalid year', () => {
  const calendar = [
    { year: 2027, source: 'test', days: [{ date: '2027-01-01', name: 'Test' }] },
    { year: 2027, source: 'test', days: [{ date: '2027-01-02', name: 'Test' }] },
    { year: 1999, source: 'test', days: [] },
  ] as ChineseHolidayYear[];
  const errors = validateHolidayCalendar(calendar);
  assert.ok(errors.some((error) => error.includes('duplicate calendar year: 2027')));
  assert.ok(errors.some((error) => error.includes('invalid calendar year: 1999')));
});

test('index skips invalid entries but reports errors', () => {
  const index = createHolidayIndex([
    {
      year: 2027,
      source: 'test',
      days: [
        { date: '2027-01-01', name: "New Year's Day (元旦)" },
        { date: '2027-02-30', name: 'Bad date' },
      ],
    },
  ]);
  assert.equal(index.dates.get('2027-01-01'), "New Year's Day (元旦)");
  assert.equal(index.dates.has('2027-02-30'), false);
  assert.ok(index.errors.length > 0);
  assert.deepEqual([...index.years], [2027]);
});
