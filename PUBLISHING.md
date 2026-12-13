# Publishing

This document describes how to publish DeepSeek Pricing Monitor to the Visual
Studio Code Marketplace. Publishing is a manual, owner-approved step.

## Release automation scope

The GitHub Actions workflows in this repository:

- **CI** (`ci.yml`) — compiles, tests, audits and packages the extension for
  pull requests and pushes to `main`.
- **Release** (`release.yml`) — runs on a `v*` tag, validates the package and
  creates a GitHub Release with the VSIX attached.

Neither workflow publishes to the Visual Studio Marketplace. Marketplace
publishing is always manual.

## One-time setup

1. Create a publisher at <https://marketplace.visualstudio.com/manage>.
2. Verify the Publisher ID used by this extension: `marcinpasiut`.
   Do not change the Publisher ID or the extension name without a deliberate
   versioning and migration decision.
3. Create a Personal Access Token (PAT) for publishing:
   - scope: Marketplace **Manage** (least privilege),
   - short expiration,
   - stored in a password manager only — never in this repository, workflows,
     CI secrets, README or configuration files.
4. Authenticate the packaging tool locally:

```bash
npx vsce login marcinpasiut
```

Never commit the PAT, paste it into an issue, or write it into the repository,
workflows, README or configuration files.

## Pre-publish checklist

1. `npm ci`
2. `npm test`
3. `npm run verify`
4. `npm run package`
5. `npm run verify:vsix`
6. Update `CHANGELOG.md` and bump `version` in `package.json` using Semantic
   Versioning.
7. Confirm the license, README and metadata are current.
8. Confirm the working tree contains no secrets or private environment data.

## First publication

```bash
npm ci
npm test
npm run verify
npm run package
npx vsce publish --packagePath ./deepseek-pricing-monitor-1.0.0.vsix
```

Alternatively, `npx vsce publish` after `vsce login`.

## Publishing an update

1. Bump `version` in `package.json` using Semantic Versioning and update
   `CHANGELOG.md`.
2. Run the pre-publish checklist.
3. Build the new package and publish the VSIX explicitly:

```bash
npm run package
npx vsce publish --packagePath ./deepseek-pricing-monitor-<version>.vsix
```

4. Create and push a matching Git tag (`v<version>`) so the release workflow
   attaches the VSIX to a GitHub Release.

## GitHub Release

The release workflow verifies the tag against `package.json`, builds and checks
the VSIX, then creates a GitHub Release using the repository `GITHUB_TOKEN`
with `contents: write` limited to that job. No Marketplace credentials are used
in CI.

## Rollback

Marketplace versions can be unpublished from the publisher management page.
Prefer publishing a fixed patch release over unpublishing, and document the
reason in `CHANGELOG.md`.
