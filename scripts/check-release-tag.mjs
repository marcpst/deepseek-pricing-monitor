#!/usr/bin/env node
/**
 * Verifies that the Git tag that triggered the release workflow matches the
 * version in package.json.
 */
import { readFileSync } from 'node:fs';

const ref = process.env.GITHUB_REF_NAME;
if (!ref) {
  console.error('GITHUB_REF_NAME is required (run inside the release workflow).');
  process.exit(1);
}
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const expected = `v${version}`;
if (ref !== expected) {
  console.error(`Tag ${ref} does not match package.json version ${expected}.`);
  process.exit(1);
}
console.log(`Release tag PASS: ${ref} matches package.json.`);
