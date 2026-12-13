#!/usr/bin/env node
/**
 * VSIX content audit. Requires the `unzip` command (available on macOS and
 * GitHub-hosted Ubuntu runners).
 */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const REQUIRED = [
  'extension/package.json',
  'extension/readme.md',
  'extension/LICENSE.txt',
  'extension/changelog.md',
  'extension/media/icon.png',
  'extension/out/extension.js',
];
const FORBIDDEN_PREFIXES = [
  'extension/src/',
  'extension/test/',
  'extension/scripts/',
  'extension/node_modules/',
  'extension/out-test/',
  'extension/.github/',
  'extension/tsconfig',
];
const FORBIDDEN_SUFFIXES = ['.map', '.ts'];

const argument = process.argv[2];
const candidates = argument
  ? [argument]
  : readdirSync('.').filter((name) => name.endsWith('.vsix'));

if (candidates.length !== 1) {
  console.error(`Expected exactly one VSIX file, found ${candidates.length}.`);
  process.exit(1);
}

const file = candidates[0];
const entries = execFileSync('unzip', ['-Z1', file], { encoding: 'utf8' })
  .split('\n')
  .map((entry) => entry.trim())
  .filter(Boolean);

const errors = [];
for (const required of REQUIRED) {
  if (!entries.includes(required)) {
    errors.push(`missing entry: ${required}`);
  }
}
for (const entry of entries) {
  if (FORBIDDEN_PREFIXES.some((prefix) => entry.startsWith(prefix))) {
    errors.push(`forbidden entry: ${entry}`);
  }
  if (FORBIDDEN_SUFFIXES.some((suffix) => entry.endsWith(suffix))) {
    errors.push(`forbidden file type in package: ${entry}`);
  }
}

const packaged = JSON.parse(
  execFileSync('unzip', ['-p', file, 'extension/package.json'], { encoding: 'utf8' }),
);
for (const [key, expected] of Object.entries({
  name: 'deepseek-pricing-monitor',
  publisher: 'marcinpasiut',
  license: 'MIT',
})) {
  if (packaged[key] !== expected) {
    errors.push(`packaged package.json: ${key} must be ${expected}`);
  }
}
if (packaged.dependencies !== undefined) {
  errors.push('packaged package.json must not contain runtime dependencies');
}

if (errors.length > 0) {
  console.error(`VSIX audit FAILED (${errors.length} findings in ${file}):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log(`VSIX audit PASS: ${file} contains ${entries.length} entries, no sources or tests.`);
