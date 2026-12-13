# Contributing

Thank you for considering a contribution to DeepSeek Pricing Monitor.

## Reporting issues

Use the GitHub issue tracker of this repository. Please include:

- the extension version and VS Code version,
- the operating system and configured `deepseekPricing.timeZone`,
- the expected and actual status bar text or tooltip content,
- steps to reproduce, using public example dates and times.

Do not include API keys, tokens, private infrastructure details or personal
data in issues, screenshots or logs.

## Development setup

Requirements: Node.js 22 or newer and npm.

```bash
npm ci
npm run compile
npm test
npm run verify
```

`npm test` compiles the sources and tests into `out-test/` and runs the Node.js
test runner. `npm run verify` runs the repository audit scripts: secret scan,
privacy scan, dependency license check, package metadata check, documentation
check and GitHub Actions workflow audit.

To build the extension package:

```bash
npm run package
npm run verify:vsix
```

## What to change

- `src/schedule.ts` — pricing schedule, transitions, countdown. This module
  must stay free of VS Code API imports.
- `src/holidays.ts` — Chinese statutory holiday calendar. Every year entry must
  include its official source and be validated by tests.
- `src/timezone.ts` and `src/timezoneSettings.ts` — IANA conversion, validation
  and fallback. The schedule itself is always UTC.
- `src/presentation.ts` — status bar, tooltip and menu text. Keep it pure.
- `src/extension.ts` — activation, the single timer, status bar item, Quick
  Pick and configuration handling.

## Tests

- Keep all existing tests; do not reduce their scope.
- Add focused tests for new behaviour, preferably in the existing test files.
- Use deterministic UTC dates. Tests must not depend on the machine time zone.
- Include edge cases: exact transition instants, weekends, Chinese holidays,
  DST changes, 30/45-minute offsets, invalid time zones and configuration
  changes.
- A change is not complete until `npm test` and `npm run verify` pass.

## Style

- TypeScript strict mode; keep the existing compiler settings.
- No runtime dependencies. The extension uses only the VS Code API and `Intl`.
- English for source comments, UI strings, documentation and commit messages.
- Keep the schedule engine and presentation modules independent of the VS Code
  API so they remain testable in plain Node.js.
- Do not add telemetry, analytics, network calls or file writes at runtime.

## Security and privacy

- Never commit secrets, tokens, credentials, `.env` files or private keys.
- Never add private infrastructure details: host names, private IP addresses,
  internal domains, personal paths, account identifiers or screenshots of a
  private environment.
- Use neutral examples such as `example.com` and documentation-only IP ranges.
- Do not add automated Marketplace publishing workflows.
- GitHub Actions must use least-privilege `permissions` and third-party actions
  pinned to full 40-character commit SHAs.

## Commits and pull requests

- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Keep commits focused and describe the effect of the change.
- Update `CHANGELOG.md` for user-visible changes.
- Pull requests must pass the CI workflow (compile, tests, audits, VSIX
  verification).

By contributing, you agree that your contributions are licensed under the MIT
License of this project.
