#!/usr/bin/env node
/**
 * GitHub Actions audit: SHA pinning, least privilege, no secret access and no
 * automated Marketplace publishing.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = '.github/workflows';
const errors = [];

for (const name of readdirSync(DIR).filter((file) => file.endsWith('.yml') || file.endsWith('.yaml'))) {
  const path = join(DIR, name);
  const content = readFileSync(path, 'utf8');
  const lines = content.split('\n');

  for (const [index, line] of lines.entries()) {
    const uses = line.match(/^\s*uses:\s*([^\s#]+)/);
    if (uses) {
      const reference = uses[1];
      if (!reference.startsWith('./') && !/@[0-9a-f]{40}$/.test(reference)) {
        errors.push(`${path}:${index + 1}: action is not pinned to a 40-character SHA (${reference})`);
      }
    }
  }

  if (!/^permissions:\n(?:  .*\n)*?  contents: read$/m.test(content)) {
    errors.push(`${path}: missing top-level "permissions: contents: read"`);
  }
  if (/\bpull_request_target\b/.test(content)) {
    errors.push(`${path}: pull_request_target is not allowed`);
  }
  if (/secrets\./.test(content)) {
    errors.push(`${path}: repository secrets must not be used in workflows`);
  }
  if (/vsce\s+publish|vsce publish/.test(content)) {
    errors.push(`${path}: automated Marketplace publishing is not allowed`);
  }
  if (content.includes('actions/checkout@') && !/persist-credentials:\s*false/.test(content)) {
    errors.push(`${path}: actions/checkout must set persist-credentials: false`);
  }
}

if (errors.length > 0) {
  console.error(`Workflow audit FAILED (${errors.length} findings):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log('Workflow audit PASS: SHA-pinned actions, least privilege, no secrets or Marketplace publishing.');
