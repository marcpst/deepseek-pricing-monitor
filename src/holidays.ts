/**
 * Chinese statutory public holidays (法定节假日) used by the DeepSeek pricing
 * schedule. Dates are calendar days in China Standard Time (UTC+8).
 *
 * Sources (verified 2026-12-13):
 * - 2026: 国务院办公厅关于2026年部分节假日安排的通知 (国办发明电〔2025〕7号),
 *   2025-11-04, https://www.news.cn/politics/20251104/88bcffd88ae249e58c699b8772548e3d/c.html
 * - 2027: 国务院办公厅关于2027年部分节假日安排的通知 (国办发明电〔2026〕10号),
 *   2026-11-05, https://www.news.cn/politics/20261105/f90cd6ad4df94ab4833b141e52ccfc13/c.html
 *
 * DeepSeek does not publish its own holiday list; its pricing page refers to
 * "Chinese public holidays". Make-up working weekends (调休上班) are working
 * days, but weekends remain OFF-PEAK under DeepSeek's explicit weekday rule.
 */

export interface ChineseHolidayDay {
  /** Date in the Chinese calendar (UTC+8), YYYY-MM-DD. */
  readonly date: string;
  /** English name with the official Chinese name. */
  readonly name: string;
}

export interface ChineseHolidayYear {
  readonly year: number;
  readonly source: string;
  readonly days: readonly ChineseHolidayDay[];
}

const SOURCE_2026 =
  '国务院办公厅关于2026年部分节假日安排的通知 (国办发明电〔2025〕7号), 2025-11-04';
const SOURCE_2027 =
  '国务院办公厅关于2027年部分节假日安排的通知 (国办发明电〔2026〕10号), 2026-11-05';

const NEW_YEAR = "New Year's Day (元旦)";
const SPRING_FESTIVAL = 'Spring Festival (春节)';
const QINGMING = 'Qingming Festival (清明节)';
const LABOUR_DAY = 'Labour Day (劳动节)';
const DRAGON_BOAT = 'Dragon Boat Festival (端午节)';
const MID_AUTUMN = 'Mid-Autumn Festival (中秋节)';
const NATIONAL_DAY = 'National Day (国庆节)';

export const CHINESE_HOLIDAY_CALENDAR: readonly ChineseHolidayYear[] = [
  {
    year: 2026,
    source: SOURCE_2026,
    days: [
      { date: '2026-01-01', name: NEW_YEAR },
      { date: '2026-01-02', name: NEW_YEAR },
      { date: '2026-01-03', name: NEW_YEAR },
      { date: '2026-02-15', name: SPRING_FESTIVAL },
      { date: '2026-02-16', name: SPRING_FESTIVAL },
      { date: '2026-02-17', name: SPRING_FESTIVAL },
      { date: '2026-02-18', name: SPRING_FESTIVAL },
      { date: '2026-02-19', name: SPRING_FESTIVAL },
      { date: '2026-02-20', name: SPRING_FESTIVAL },
      { date: '2026-02-21', name: SPRING_FESTIVAL },
      { date: '2026-02-22', name: SPRING_FESTIVAL },
      { date: '2026-02-23', name: SPRING_FESTIVAL },
      { date: '2026-04-04', name: QINGMING },
      { date: '2026-04-05', name: QINGMING },
      { date: '2026-04-06', name: QINGMING },
      { date: '2026-05-01', name: LABOUR_DAY },
      { date: '2026-05-02', name: LABOUR_DAY },
      { date: '2026-05-03', name: LABOUR_DAY },
      { date: '2026-05-04', name: LABOUR_DAY },
      { date: '2026-05-05', name: LABOUR_DAY },
      { date: '2026-06-19', name: DRAGON_BOAT },
      { date: '2026-06-20', name: DRAGON_BOAT },
      { date: '2026-06-21', name: DRAGON_BOAT },
      { date: '2026-09-25', name: MID_AUTUMN },
      { date: '2026-09-26', name: MID_AUTUMN },
      { date: '2026-09-27', name: MID_AUTUMN },
      { date: '2026-10-01', name: NATIONAL_DAY },
      { date: '2026-10-02', name: NATIONAL_DAY },
      { date: '2026-10-03', name: NATIONAL_DAY },
      { date: '2026-10-04', name: NATIONAL_DAY },
      { date: '2026-10-05', name: NATIONAL_DAY },
      { date: '2026-10-06', name: NATIONAL_DAY },
      { date: '2026-10-07', name: NATIONAL_DAY },
    ],
  },
  {
    year: 2027,
    source: SOURCE_2027,
    days: [
      { date: '2027-01-01', name: NEW_YEAR },
      { date: '2027-01-02', name: NEW_YEAR },
      { date: '2027-01-03', name: NEW_YEAR },
      { date: '2027-02-05', name: SPRING_FESTIVAL },
      { date: '2027-02-06', name: SPRING_FESTIVAL },
      { date: '2027-02-07', name: SPRING_FESTIVAL },
      { date: '2027-02-08', name: SPRING_FESTIVAL },
      { date: '2027-02-09', name: SPRING_FESTIVAL },
      { date: '2027-02-10', name: SPRING_FESTIVAL },
      { date: '2027-02-11', name: SPRING_FESTIVAL },
      { date: '2027-02-12', name: SPRING_FESTIVAL },
      { date: '2027-02-13', name: SPRING_FESTIVAL },
      { date: '2027-04-03', name: QINGMING },
      { date: '2027-04-04', name: QINGMING },
      { date: '2027-04-05', name: QINGMING },
      { date: '2027-05-01', name: LABOUR_DAY },
      { date: '2027-05-02', name: LABOUR_DAY },
      { date: '2027-05-03', name: LABOUR_DAY },
      { date: '2027-05-04', name: LABOUR_DAY },
      { date: '2027-05-05', name: LABOUR_DAY },
      { date: '2027-06-09', name: DRAGON_BOAT },
      { date: '2027-09-15', name: MID_AUTUMN },
      { date: '2027-10-01', name: NATIONAL_DAY },
      { date: '2027-10-02', name: NATIONAL_DAY },
      { date: '2027-10-03', name: NATIONAL_DAY },
      { date: '2027-10-04', name: NATIONAL_DAY },
      { date: '2027-10-05', name: NATIONAL_DAY },
      { date: '2027-10-06', name: NATIONAL_DAY },
      { date: '2027-10-07', name: NATIONAL_DAY },
    ],
  },
];

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Validates the calendar structure. An empty array means the data is valid.
 * This function never throws — problems are returned as messages.
 */
export function validateHolidayCalendar(calendar: readonly ChineseHolidayYear[]): string[] {
  const errors: string[] = [];
  const seenYears = new Set<number>();
  const seenDates = new Map<string, number>();

  for (const entry of calendar) {
    if (!Number.isInteger(entry.year) || entry.year < 2000 || entry.year > 2100) {
      errors.push(`invalid calendar year: ${String(entry.year)}`);
      continue;
    }
    if (seenYears.has(entry.year)) {
      errors.push(`duplicate calendar year: ${entry.year}`);
    }
    seenYears.add(entry.year);

    if (entry.days.length === 0) {
      errors.push(`year ${entry.year}: calendar has no days`);
    }

    for (const day of entry.days) {
      if (!isValidIsoDate(day.date)) {
        errors.push(`year ${entry.year}: invalid date "${day.date}"`);
        continue;
      }
      if (Number(day.date.slice(0, 4)) !== entry.year) {
        errors.push(`year ${entry.year}: date ${day.date} is outside the year`);
      }
      if (day.name.trim().length === 0) {
        errors.push(`year ${entry.year}: date ${day.date} has no holiday name`);
      }
      const previousYear = seenDates.get(day.date);
      if (previousYear !== undefined) {
        errors.push(`duplicate date ${day.date} (years ${previousYear} and ${entry.year})`);
        continue;
      }
      seenDates.set(day.date, entry.year);
    }
  }

  return errors;
}

export interface HolidayIndex {
  /** Date YYYY-MM-DD in China Standard Time → holiday name. */
  readonly dates: ReadonlyMap<string, string>;
  /** Years covered by the calendar (including partially invalid entries). */
  readonly years: ReadonlySet<number>;
  /** Validation errors; an empty list means valid data. */
  readonly errors: readonly string[];
}

/**
 * Builds the holiday index. Invalid entries are skipped and reported through
 * `errors`, so a bad calendar cannot crash the extension.
 */
export function createHolidayIndex(
  calendar: readonly ChineseHolidayYear[],
): HolidayIndex {
  const errors = validateHolidayCalendar(calendar);
  const dates = new Map<string, string>();
  const years = new Set<number>();

  for (const entry of calendar) {
    if (!Number.isInteger(entry.year)) {
      continue;
    }
    years.add(entry.year);
    for (const day of entry.days) {
      if (!isValidIsoDate(day.date) || Number(day.date.slice(0, 4)) !== entry.year) {
        continue;
      }
      if (!dates.has(day.date)) {
        dates.set(day.date, day.name);
      }
    }
  }

  return { dates, years, errors };
}

export const DEFAULT_HOLIDAY_INDEX: HolidayIndex = createHolidayIndex(
  CHINESE_HOLIDAY_CALENDAR,
);

export function getHolidayName(dateKey: string, index: HolidayIndex = DEFAULT_HOLIDAY_INDEX): string | undefined {
  return index.dates.get(dateKey);
}
