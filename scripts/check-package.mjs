#!/usr/bin/env node
/**
 * Marketplace metadata audit for package.json and the extension icon.
 */
import { existsSync, readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const errors = [];

function check(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

check(pkg.name === 'deepseek-pricing-monitor', 'name must remain deepseek-pricing-monitor');
check(pkg.publisher === 'marcinpasiut', 'publisher must remain marcinpasiut');
check(pkg.displayName === 'DeepSeek Pricing Monitor', 'displayName must remain DeepSeek Pricing Monitor');
check(/^\d+\.\d+\.\d+$/.test(pkg.version), 'version must be Semantic Versioning (x.y.z)');
check(pkg.license === 'MIT', 'license must be MIT');
check(pkg.private !== true, 'package.json must not be private for publication');
check(pkg.engines?.vscode === '^1.150.0', 'engines.vscode must be the tested baseline ^1.150.0');
check(pkg.main === './out/extension.js', 'main must be ./out/extension.js');
check(pkg.icon === 'media/icon.png', 'icon must be media/icon.png');
check(Array.isArray(pkg.extensionKind) && pkg.extensionKind.includes('ui'), 'extensionKind must include ui');
check(
  Array.isArray(pkg.activationEvents) && pkg.activationEvents.includes('onStartupFinished'),
  'activationEvents must include onStartupFinished',
);
check(typeof pkg.description === 'string' && pkg.description.length > 40, 'description is missing or too short');
check(pkg.dependencies === undefined, 'runtime dependencies are not allowed');
check(pkg.devDependencies?.typescript !== undefined, 'typescript devDependency is required');
check(pkg.devDependencies?.['@vscode/vsce'] !== undefined, '@vscode/vsce devDependency is required');
check(typeof pkg.repository?.url === 'string' && pkg.repository.url.includes('deepseek-pricing-monitor'), 'repository URL is missing');
check(typeof pkg.homepage === 'string' && pkg.homepage.includes('deepseek-pricing-monitor'), 'homepage is missing');
check(typeof pkg.bugs?.url === 'string' && pkg.bugs.url.includes('deepseek-pricing-monitor'), 'bugs URL is missing');

const properties = pkg.contributes?.configuration?.properties ?? {};
const expectedSettings = {
  'deepseekPricing.enabled': { type: 'boolean', default: true },
  'deepseekPricing.position': { type: 'string', default: 'right' },
  'deepseekPricing.showIcon': { type: 'boolean', default: true },
  'deepseekPricing.showMultiplier': { type: 'boolean', default: true },
  'deepseekPricing.updateInterval': { type: 'number', default: 1000, minimum: 250, maximum: 60000 },
  'deepseekPricing.timeZone': { type: 'string', default: 'system' },
};
for (const [key, expected] of Object.entries(expectedSettings)) {
  const actual = properties[key];
  check(actual !== undefined, `missing setting ${key}`);
  if (actual !== undefined) {
    check(actual.type === expected.type, `${key}: wrong type`);
    check(actual.default === expected.default, `${key}: wrong default`);
    if (expected.minimum !== undefined) {
      check(actual.minimum === expected.minimum, `${key}: wrong minimum`);
      check(actual.maximum === expected.maximum, `${key}: wrong maximum`);
    }
  }
}

const scripts = pkg.scripts ?? {};
check(typeof scripts.test === 'string', 'missing test script');
check(typeof scripts.verify === 'string', 'missing verify script');
check(typeof scripts.package === 'string', 'missing package script');
check(!('publish' in scripts), 'automated publish script is not allowed');
check(
  !Object.values(scripts).some((value) => typeof value === 'string' && value.includes('vsce publish')),
  'Marketplace publishing must not be automated in package scripts',
);

const iconPath = 'media/icon.png';
check(existsSync(iconPath), 'media/icon.png is missing');
if (existsSync(iconPath)) {
  const icon = readFileSync(iconPath);
  const isPng = icon.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  check(isPng, 'icon is not a PNG file');
  if (isPng) {
    check(icon.readUInt32BE(16) === 128 && icon.readUInt32BE(20) === 128, 'icon must be 128x128 pixels');
  }
}

for (const file of ['LICENSE', 'README.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'PUBLISHING.md']) {
  check(existsSync(file), `required file is missing: ${file}`);
}

if (errors.length > 0) {
  console.error(`Package audit FAILED (${errors.length} findings):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log('Package audit PASS: identity, metadata, settings and icon are valid.');
