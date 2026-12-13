import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  buildDetailsMessage,
  buildStatusBarText,
  buildTodayScheduleMessage,
  buildTooltipMarkdown,
} from '../src/presentation';
import { getPricingSnapshot } from '../src/schedule';

const WARSAW = 'Europe/Warsaw';
const LOS_ANGELES = 'America/Los_Angeles';
const TOKYO = 'Asia/Tokyo';
const KOLKATA = 'Asia/Kolkata';
const KATHMANDU = 'Asia/Kathmandu';

function snapshotAt(iso: string) {
  const reference = new Date(iso);
  return { reference, snapshot: getPricingSnapshot(reference) };
}

test('status bar: PEAK with icon and multiplier', () => {
  const { snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  assert.equal(
    buildStatusBarText(snapshot, { showIcon: true, showMultiplier: true }),
    '$(clock) DEEPSEEK PEAK ×2 · OFF-PEAK in 01:00:00',
  );
});

test('status bar: OFF-PEAK without a multiplier', () => {
  const { snapshot } = snapshotAt('2026-12-14T00:00:00.000Z');
  assert.equal(
    buildStatusBarText(snapshot, { showIcon: true, showMultiplier: true }),
    '$(clock) DEEPSEEK OFF-PEAK · PEAK in 01:00:00',
  );
});

test('status bar: configuration hides icon and multiplier', () => {
  const { snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  assert.equal(
    buildStatusBarText(snapshot, { showIcon: false, showMultiplier: false }),
    'DEEPSEEK PEAK · OFF-PEAK in 01:00:00',
  );
});

test('status bar: warning outside the holiday calendar range', () => {
  const { snapshot } = snapshotAt('2027-12-31T12:00:00.000Z');
  assert.deepEqual(snapshot.missingHolidayYears, [2028]);
  assert.equal(
    buildStatusBarText(snapshot, { showIcon: true, showMultiplier: true }),
    '$(clock) DEEPSEEK OFF-PEAK · PEAK in 61:00:00 $(warning)',
  );
});

test('tooltip: Warsaw winter shows CET and local windows', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T07:36:30.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, WARSAW);
  assert.match(tooltip, /\*\*Local time:\*\* 2026-12-14 08:36:30 \(Europe\/Warsaw, UTC\+01:00\)/);
  assert.match(tooltip, /\*\*UTC time:\*\* 2026-12-14 07:36:30/);
  assert.match(tooltip, /\*\*Next transition:\*\* OFF-PEAK — 2026-12-14 10:00:00 UTC \/ 2026-12-14 11:00:00 local/);
  assert.match(tooltip, /01:00–04:00 UTC = 02:00–05:00 local; 06:00–10:00 UTC = 07:00–11:00 local/);
  assert.match(tooltip, /not confirmed by DeepSeek billing APIs/);
});

test('tooltip: Warsaw summer shows CEST', () => {
  const { reference, snapshot } = snapshotAt('2026-07-14T03:00:00.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, WARSAW);
  assert.match(tooltip, /UTC\+02:00/);
  assert.match(tooltip, /01:00–04:00 UTC = 03:00–06:00 local; 06:00–10:00 UTC = 08:00–12:00 local/);
});

test('tooltip: Los Angeles windows fall on the previous local day', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, LOS_ANGELES);
  assert.match(tooltip, /2026-12-13 19:00:00 \(America\/Los_Angeles, UTC-08:00\)/);
  assert.match(tooltip, /01:00–04:00 UTC = 17:00–20:00 local; 06:00–10:00 UTC = 22:00–02:00 local/);
  assert.match(tooltip, /Peak days are defined in UTC/);
});

test('tooltip: Tokyo local windows', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, TOKYO);
  assert.match(tooltip, /UTC\+09:00/);
  assert.match(tooltip, /01:00–04:00 UTC = 10:00–13:00 local; 06:00–10:00 UTC = 15:00–19:00 local/);
});

test('tooltip: 30-minute offset zone (Kolkata)', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, KOLKATA);
  assert.match(tooltip, /UTC\+05:30/);
  assert.match(tooltip, /01:00–04:00 UTC = 06:30–09:30 local; 06:00–10:00 UTC = 11:30–15:30 local/);
});

test('tooltip: 45-minute offset zone (Kathmandu)', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const tooltip = buildTooltipMarkdown(reference, snapshot, KATHMANDU);
  assert.match(tooltip, /UTC\+05:45/);
  assert.match(tooltip, /01:00–04:00 UTC = 06:45–09:45 local; 06:00–10:00 UTC = 11:45–15:45 local/);
});

test('tooltip: the UTC transition is identical in every zone', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  for (const zone of [WARSAW, LOS_ANGELES, TOKYO, KOLKATA, KATHMANDU]) {
    assert.match(
      buildTooltipMarkdown(reference, snapshot, zone),
      /\*\*Next transition:\*\* OFF-PEAK — 2026-12-14 04:00:00 UTC/,
      zone,
    );
  }
});

test('tooltip: holiday day and unverified calendar warnings', () => {
  const holiday = snapshotAt('2027-02-08T03:00:00.000Z');
  assert.match(
    buildTooltipMarkdown(holiday.reference, holiday.snapshot, WARSAW),
    /\*\*Day:\*\* 2027-02-08 \(Monday\) — Chinese public holiday: Spring Festival \(春节\) \(China date 2027-02-08\)/,
  );

  const uncovered = snapshotAt('2027-12-31T12:00:00.000Z');
  assert.match(
    buildTooltipMarkdown(uncovered.reference, uncovered.snapshot, WARSAW),
    /SCHEDULE UNVERIFIED/,
  );
});

test('tooltip: configured zone warnings are shown', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T00:00:00.000Z');
  assert.match(
    buildTooltipMarkdown(reference, snapshot, WARSAW, [
      'Unknown time zone "Mars/Olympus" — using the system time zone (Europe/Warsaw) instead.',
    ]),
    /Warning: Unknown time zone "Mars\/Olympus"/,
  );
});

test('details message contains rate, transition and disclaimer', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const message = buildDetailsMessage(reference, snapshot, WARSAW);
  assert.match(message, /DeepSeek pricing: PEAK \(PEAK = 2x OFF-PEAK\)/);
  assert.match(message, /Next transition: OFF-PEAK at 2026-12-14 04:00:00 UTC \(2026-12-14 05:00:00 local\)/);
  assert.match(message, /Remaining: 01:00:00/);
  assert.match(message, /not confirmed by DeepSeek billing APIs/);
});

test('today schedule: weekday in Warsaw', () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const message = buildTodayScheduleMessage(reference, snapshot, WARSAW);
  assert.match(message, /local day 2026-12-14 \(Monday\), Europe\/Warsaw/);
  assert.match(
    message,
    /2026-12-14 01:00:00 – 2026-12-14 04:00:00 UTC = 2026-12-14 02:00:00 – 2026-12-14 05:00:00 local/,
  );
  assert.match(message, /Now: PEAK/);
});

test("today schedule: Los Angeles local day lists Monday's UTC windows", () => {
  const { reference, snapshot } = snapshotAt('2026-12-14T03:00:00.000Z');
  const message = buildTodayScheduleMessage(reference, snapshot, LOS_ANGELES);
  assert.match(message, /local day 2026-12-13 \(Sunday\)/);
  assert.match(
    message,
    /2026-12-14 01:00:00 – 2026-12-14 04:00:00 UTC = 2026-12-13 17:00:00 – 2026-12-13 20:00:00 local/,
  );
  assert.match(
    message,
    /2026-12-14 06:00:00 – 2026-12-14 10:00:00 UTC = 2026-12-13 22:00:00 – 2026-12-14 02:00:00 local/,
  );
});

test('today schedule: weekend has no PEAK windows', () => {
  const { reference, snapshot } = snapshotAt('2026-12-19T20:00:00.000Z');
  const message = buildTodayScheduleMessage(reference, snapshot, LOS_ANGELES);
  assert.match(message, /No PEAK windows overlap this local day \(weekend\)\./);
});

test('today schedule: Chinese holiday reason', () => {
  const { reference, snapshot } = snapshotAt('2027-02-08T03:00:00.000Z');
  const message = buildTodayScheduleMessage(reference, snapshot, WARSAW);
  assert.match(
    message,
    /No PEAK windows overlap this local day \(Chinese public holiday: Spring Festival \(春节\)\)\./,
  );
});
