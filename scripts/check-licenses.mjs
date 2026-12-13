#!/usr/bin/env node
/**
 * Dependency license audit. The extension has no runtime dependencies; all
 * packages in the lockfile are development tooling and are not shipped in the
 * VSIX. GPL/AGPL/SSPL and unknown licenses are rejected.
 */
import { readFileSync } from 'node:fs';

const ALLOWED = new Set([
  'MIT',
  'ISC',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'Unlicense',
  'Python-2.0',
  'Zlib',
  'Artistic-2.0',
]);

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const packages = lock.packages ?? {};
// Microsoft signing tool bundled with @vscode/vsce. Development-only; not
// distributed in the VSIX and used solely to sign packages for VS Code.
const DEV_ONLY_EXCEPTION_PREFIX = '@vscode/vsce-sign';
const denied = [];
const counts = new Map();
let total = 0;

function normalize(value) {
  if (typeof value === 'string') {
    return value;
  }
  if (value && typeof value === 'object' && typeof value.type === 'string') {
    return value.type;
  }
  return null;
}

for (const [path, entry] of Object.entries(packages)) {
  if (path === '') {
    continue;
  }
  total += 1;
  const license = normalize(entry.license);
  if (license === null) {
    denied.push(`${path || '(root)'}: missing license`);
    continue;
  }
  const nameParts = path.replace(/^node_modules\//, '').split('/');
  const packageName = nameParts[0]?.startsWith('@')
    ? `${nameParts[0]}/${nameParts[1] ?? ''}`
    : nameParts[0] ?? '';
  if (
    packageName.startsWith(DEV_ONLY_EXCEPTION_PREFIX) &&
    entry.dev === true &&
    license === 'SEE LICENSE IN LICENSE.txt'
  ) {
    counts.set('Microsoft proprietary (dev-only exception)', (counts.get('Microsoft proprietary (dev-only exception)') ?? 0) + 1);
    continue;
  }
  for (const part of license.split(/\s+(?:OR|AND)\s+/i)) {
    counts.set(part, (counts.get(part) ?? 0) + 1);
    if (!ALLOWED.has(part.trim())) {
      denied.push(`${path}: ${license}`);
    }
  }
}

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
  denied.push('package.json: runtime dependencies are not allowed');
}
if (pkg.license !== 'MIT') {
  denied.push(`package.json: project license must be MIT, found ${pkg.license}`);
}

console.log(`License inventory (${total} development packages):`);
for (const [license, count] of [...counts.entries()].sort()) {
  console.log(`  ${license}: ${count}`);
}

if (denied.length > 0) {
  console.error(`License audit FAILED (${denied.length} findings):`);
  for (const finding of denied) {
    console.error(`  - ${finding}`);
  }
  process.exit(1);
}
console.log('License audit PASS: all dependency licenses are allowed; no runtime dependencies.');
