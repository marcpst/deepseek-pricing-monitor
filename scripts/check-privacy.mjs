#!/usr/bin/env node
/**
 * Privacy scan for the public repository. Blocks private infrastructure,
 * personal data and local paths that must never be published.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['.git', 'node_modules', 'out', 'out-test']);
const SKIP_EXTENSIONS = new Set(['.vsix', '.png', '.jpg', '.jpeg', '.gif', '.ico']);
const NAME_ALLOWED_FILES = new Set(['LICENSE', 'README.md', 'package.json']);

const DENIED = [
  [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, 'email address'],
  [/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/, 'private IP address'],
  [/(?:\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+)/i, 'local home path'],
  [/(?:\/opt\/[A-Za-z0-9._-]+)/i, 'absolute deployment path'],
  [/\b[A-Z0-9.-]+\.(?:internal|local|lan)\b/i, 'internal domain name'],
];

function* walk(directory) {
  for (const name of readdirSync(directory)) {
    const full = join(directory, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (!SKIP_DIRS.has(name)) {
        yield* walk(full);
      }
      continue;
    }
    yield full;
  }
}

const findings = [];
let scanned = 0;

for (const file of walk(ROOT)) {
  const relativePath = relative(ROOT, file).split('\\').join('/');
  // The privacy scanner itself contains the denylist patterns by definition.
  if (relativePath === 'scripts/check-privacy.mjs') {
    continue;
  }
  if (SKIP_EXTENSIONS.has(relativePath.slice(relativePath.lastIndexOf('.')))) {
    continue;
  }
  const buffer = readFileSync(file);
  if (buffer.includes(0)) {
    continue;
  }
  scanned += 1;
  const lines = buffer.toString('utf8').split('\n');
  for (const [index, line] of lines.entries()) {
    for (const [pattern, label] of DENIED) {
      if (pattern.test(line)) {
        findings.push(`${relativePath}:${index + 1}: ${label}`);
      }
    }
    if (/\bMarcin Pasiut\b/i.test(line) && !NAME_ALLOWED_FILES.has(relativePath)) {
      findings.push(`${relativePath}:${index + 1}: personal name outside approved files`);
    }
  }
}

if (findings.length > 0) {
  console.error(`Privacy scan FAILED (${findings.length} findings, ${scanned} files scanned):`);
  for (const finding of findings) {
    console.error(`  - ${finding}`);
  }
  process.exit(1);
}
console.log(`Privacy scan PASS: ${scanned} text files scanned, no findings.`);
