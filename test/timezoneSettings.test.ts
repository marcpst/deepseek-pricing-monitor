import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
  getSystemTimeZone,
  isValidTimeZone,
  resolveTimeZone,
} from '../src/timezoneSettings';

test('validates IANA time zones with Intl', () => {
  for (const zone of [
    'Europe/Warsaw',
    'Europe/London',
    'America/New_York',
    'America/Los_Angeles',
    'Asia/Tokyo',
    'Asia/Singapore',
    'Australia/Sydney',
    'Asia/Kolkata',
    'Asia/Kathmandu',
    'UTC',
  ]) {
    assert.equal(isValidTimeZone(zone), true, zone);
  }
  assert.equal(isValidTimeZone('Not/AZone'), false);
  assert.equal(isValidTimeZone(''), false);
  assert.equal(isValidTimeZone('   '), false);
});

test('system time zone reported by the platform is valid', () => {
  assert.equal(isValidTimeZone(getSystemTimeZone()), true);
});

test('default and system values resolve to the system time zone', () => {
  for (const value of [undefined, 'system', 'SYSTEM', ' system ', '', null, 42]) {
    const resolution = resolveTimeZone(value, 'Europe/Warsaw');
    assert.equal(resolution.effective, 'Europe/Warsaw');
    assert.equal(resolution.valid, true);
    assert.equal(resolution.source, 'system');
    assert.equal(resolution.warning, null);
  }
});

test('a valid configured zone is used as-is', () => {
  const resolution = resolveTimeZone('Asia/Tokyo', 'Europe/Warsaw');
  assert.equal(resolution.effective, 'Asia/Tokyo');
  assert.equal(resolution.requested, 'Asia/Tokyo');
  assert.equal(resolution.source, 'configured');
  assert.equal(resolution.valid, true);
  assert.equal(resolution.warning, null);
});

test('an invalid configured zone falls back to the system zone with a warning', () => {
  const resolution = resolveTimeZone('Mars/Olympus', 'America/New_York');
  assert.equal(resolution.effective, 'America/New_York');
  assert.equal(resolution.requested, 'Mars/Olympus');
  assert.equal(resolution.source, 'fallback');
  assert.equal(resolution.valid, false);
  assert.ok(resolution.warning?.includes('Mars/Olympus'));
  assert.ok(resolution.warning?.includes('America/New_York'));
});

test('an invalid system zone falls back to UTC', () => {
  const resolution = resolveTimeZone('Not/AZone', 'Also/Invalid');
  assert.equal(resolution.effective, 'UTC');
  assert.equal(resolution.source, 'fallback');
  assert.ok(resolution.warning?.includes('UTC'));
});
