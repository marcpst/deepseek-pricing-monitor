#!/usr/bin/env node
/**
 * Public documentation audit: required files, required README sections,
 * English-only public content and the non-affiliation disclaimer.
 */
import { readFileSync, existsSync } from 'node:fs';

const REQUIRED_FILES = ['README.md', 'LICENSE', 'CHANGELOG.md', 'CONTRIBUTING.md', 'PUBLISHING.md'];
const REQUIRED_SECTIONS = [
  'Overview',
  'Features',
  'Pricing Schedule',
  'Installation',
  'Usage',
  'Configuration',
  'Timezone Configuration',
  'FAQ',
  'Privacy and Security',
  'Limitations',
  'Troubleshooting',
  'License',
  'Contributing',
];
const POLISH_ONLY = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const errors = [];

for (const file of REQUIRED_FILES) {
  if (!existsSync(file)) {
    errors.push(`missing required file: ${file}`);
    continue;
  }
  const content = readFileSync(file, 'utf8');
  if (content.trim().length === 0) {
    errors.push(`empty required file: ${file}`);
  }
  if (POLISH_ONLY.test(content)) {
    errors.push(`${file}: public documentation must be in English (Polish characters found)`);
  }
}

if (existsSync('README.md')) {
  const readme = readFileSync('README.md', 'utf8');
  const headings = [...readme.matchAll(/^##\s+(.+)$/gm)].map((match) => match[1].trim());
  for (const section of REQUIRED_SECTIONS) {
    if (!headings.some((heading) => heading.toLowerCase() === section.toLowerCase())) {
      errors.push(`README.md: missing section "## ${section}"`);
    }
  }
  if (!/not affiliated/i.test(readme)) {
    errors.push('README.md: missing non-affiliation disclaimer');
  }
}

if (existsSync('CONTRIBUTING.md')) {
  const contributing = readFileSync('CONTRIBUTING.md', 'utf8');
  for (const command of ['npm test', 'npm run verify']) {
    if (!contributing.includes(command)) {
      errors.push(`CONTRIBUTING.md: missing "${command}" instructions`);
    }
  }
}

if (existsSync('PUBLISHING.md')) {
  const publishing = readFileSync('PUBLISHING.md', 'utf8');
  for (const term of ['Marketplace', 'Trusted Publishing', 'marcpst']) {
    if (!publishing.includes(term)) {
      errors.push(`PUBLISHING.md: missing "${term}" instructions`);
    }
  }
}

if (existsSync('LICENSE') && !readFileSync('LICENSE', 'utf8').startsWith('MIT License')) {
  errors.push('LICENSE: expected the MIT license text');
}

if (existsSync('CHANGELOG.md') && !readFileSync('CHANGELOG.md', 'utf8').includes('## [1.0.0]')) {
  errors.push('CHANGELOG.md: missing the 1.0.0 release entry');
}

if (errors.length > 0) {
  console.error(`Documentation audit FAILED (${errors.length} findings):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log('Documentation audit PASS: required files, sections and policies are present.');
