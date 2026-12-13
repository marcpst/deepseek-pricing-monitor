# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-13

### Added

- Status bar indicator for the current DeepSeek API pricing period
  (PEAK / OFF-PEAK) with a live countdown to the next transition.
- PEAK schedule based on the official DeepSeek pricing page:
  Monday-Friday 01:00-04:00 and 06:00-10:00 UTC, excluding Chinese public
  holidays.
- Local holiday calendar for 2026 and 2027 based on the State Council of the
  People's Republic of China holiday notices, with data validation.
- Configurable display time zone (`deepseekPricing.timeZone`), including
  system time zone detection, IANA validation and a safe fallback.
- Tooltip with local and UTC time, next transition, local schedule mapping,
  price multiplier and unverified-schedule warnings.
- Quick Pick menu: current pricing details, local-day schedule, extension
  settings and the official DeepSeek pricing page.
- Unit tests covering schedule boundaries, weekends, holidays, DST
  transitions, 30/45-minute offsets, system clock changes and configuration
  handling.
- CI and release GitHub Actions workflows with least-privilege permissions and
  SHA-pinned actions.

### Security

- No network access at runtime, no telemetry, no secrets and no file writes.
- Repository audit scripts for secrets, privacy, licenses, package metadata and
  documentation.
