#!/usr/bin/env node
/**
 * Secret scan for repository files. Combines known credential patterns with an
 * entropy heuristic and a forbidden-file check. It is intentionally
 * dependency-free so it can run in CI without third-party services.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['.git', 'node_modules', 'out', 'out-test']);
const SKIP_EXTENSIONS = new Set(['.vsix', '.png', '.jpg', '.jpeg', '.gif', '.ico', '.woff', '.woff2']);
const FORBIDDEN_FILES = [
  /(^|\/)\.env$/,
  /(^|\/)\.env\.(?!example$)/,
  /(^|\/)id_(rsa|ed25519|ecdsa)(\.|$)/,
  /\.(pem|key|p12|pfx)$/i,
];

const PATTERNS = [
  [/-----BEGIN (?:OPENSSH|RSA|EC|DSA|PGP) PRIVATE KEY-----/, 'private key block'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/, 'GitHub token'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/, 'GitHub fine-grained token'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, 'Slack token'],
  [/\bAIza[0-9A-Za-z\-_]{35}\b/, 'Google API key'],
  [/\bsk-[A-Za-z0-9]{20,}\b/, 'API secret key'],
  [/\bBearer\s+[A-Za-z0-9._-]{20,}\b/i, 'Bearer token'],
  [
    /\b(password|passwd|secret|token|api[_-]?key|private[_-]?key)\b\s*[:=]\s*["']?(?!\$\{|<|YOUR_|example|placeholder|changeme|none|null|true|false)[^\s"']{12,}/i,
    'credential assignment',
  ],
];

const ENTROPY_SKIP = /integrity|resolved|sha512|sha256|uses:|shasum|checksum/i;

function shannonEntropy(value) {
  const counts = new Map();
  for (const char of value) {
    counts.set(char, (counts.get(char) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of counts.values()) {
    const p = count / value.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

function looksRandom(value) {
  return (
    value.length >= 32 &&
    shannonEntropy(value) >= 4.2 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value)
  );
}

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
  if (FORBIDDEN_FILES.some((pattern) => pattern.test(relativePath))) {
    findings.push(`${relativePath}: forbidden secret file type`);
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
    for (const [pattern, label] of PATTERNS) {
      if (pattern.test(line)) {
        findings.push(`${relativePath}:${index + 1}: ${label}`);
      }
    }
    if (ENTROPY_SKIP.test(line)) {
      continue;
    }
    for (const token of line.match(/[A-Za-z0-9+/=_-]{32,}/g) ?? []) {
      if (looksRandom(token)) {
        findings.push(`${relativePath}:${index + 1}: high-entropy string`);
      }
    }
  }
}

if (findings.length > 0) {
  console.error(`Secret scan FAILED (${findings.length} findings, ${scanned} files scanned):`);
  for (const finding of findings) {
    console.error(`  - ${finding}`);
  }
  process.exit(1);
}
console.log(`Secret scan PASS: ${scanned} text files scanned, no findings.`);
