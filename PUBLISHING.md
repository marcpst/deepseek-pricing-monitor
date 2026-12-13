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
publishing remains an owner-approved step and is not performed by the existing
workflows.

## Authentication (current)

Global Azure DevOps Personal Access Tokens (PATs) were retired for Marketplace
publishing on 2026-12-01. Do not create or use a PAT for this project.

Use one of the currently supported owner-controlled paths:

1. **Manual upload (recommended for the first release).** Sign in to
   <https://marketplace.visualstudio.com/manage> as the owner, open the
   `marcpst` publisher and upload the verified VSIX. No local login or token is
   required.
2. **GitHub Actions Trusted Publishing.** Configure a Marketplace Trusted
   Publishing policy for repository `marcpst/deepseek-pricing-monitor` and the
   exact workflow filename, then run a one-off workflow with
   `permissions: id-token: write` and `npx @vscode/vsce publish --oidc`.
   This repository intentionally does not contain such a workflow; see
   [CONTRIBUTING.md](CONTRIBUTING.md).
3. **Azure Pipelines with Microsoft Entra ID.** Use an Azure service
   connection and `npx @vscode/vsce publish --azure-credential`. This path is
   not configured for this repository.

`vsce` still exposes `--pat` for legacy tooling, but it is not an approved
authentication path for this project. Never place a token in the repository,
workflow files, command history, logs, README or issues.

## One-time setup

1. Verify that the publisher exists and is active at
   <https://marketplace.visualstudio.com/manage>.
2. Verify the Publisher ID used by this extension: `marcpst`.
   Do not change the Publisher ID or the extension name without a deliberate
   versioning and migration decision.
3. Choose one of the supported authentication paths from the section above.
   If Marketplace asks the owner to sign in, stop and let the owner complete
   that step interactively.

## Pre-publish checklist

1. `npm ci`
2. `npm test`
3. `npm run verify`
4. `npx @vscode/vsce package --no-dependencies --out deepseek-pricing-monitor-1.0.0-marcpst-<timestamp>.vsix`
5. `npm run verify:vsix -- deepseek-pricing-monitor-1.0.0-marcpst-<timestamp>.vsix`
6. Update `CHANGELOG.md` and bump `version` in `package.json` using Semantic
   Versioning.
7. Confirm the license, README and metadata are current.
8. Confirm the working tree contains no secrets or private environment data.

## First publication

```bash
npm ci
npm test
npm run verify
npx @vscode/vsce package --no-dependencies --out deepseek-pricing-monitor-1.0.0-marcpst-<timestamp>.vsix
npm run verify:vsix -- deepseek-pricing-monitor-1.0.0-marcpst-<timestamp>.vsix
```

Then upload that VSIX on the Marketplace publisher management page, or use the
owner-approved Trusted Publishing workflow described above.

## Publishing an update

1. Bump `version` in `package.json` using Semantic Versioning and update
   `CHANGELOG.md`.
2. Run the pre-publish checklist.
3. Build the new package with a unique output name:

```bash
npx @vscode/vsce package --no-dependencies --out deepseek-pricing-monitor-<version>-marcpst-<timestamp>.vsix
npm run verify:vsix -- deepseek-pricing-monitor-<version>-marcpst-<timestamp>.vsix
```

4. Publish through the owner-controlled Marketplace path. Do not use a PAT.
5. Create and push a matching Git tag (`v<version>`) so the release workflow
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
