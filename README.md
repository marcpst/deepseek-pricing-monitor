# DeepSeek Pricing Monitor

A VS Code extension that shows the current DeepSeek API pricing period
(**PEAK** or **OFF-PEAK**) in the status bar, together with a live countdown to
the next transition.

> **Unofficial community project.** This extension is not affiliated with,
> endorsed by, or sponsored by DeepSeek or Microsoft.

```text
$(clock) DEEPSEEK PEAK ×2 · OFF-PEAK in 02:35:18
$(clock) DEEPSEEK OFF-PEAK · PEAK in 02:35:18
```

## Overview

DeepSeek applies higher API prices during PEAK hours and half-price rates
during OFF-PEAK hours. This extension makes the current period visible at all
times so expensive AI operations can be scheduled deliberately.

The extension runs entirely locally:

- no network requests at runtime,
- no API keys or accounts,
- no telemetry,
- no user data stored on disk.

The pricing schedule is computed from the official DeepSeek pricing page and
the official Chinese public holiday calendar. The status is derived locally;
it is **not** confirmed by DeepSeek billing APIs.

Architecture (all source files live in `src/`):

| Module | Responsibility |
|---|---|
| `schedule.ts` | UTC schedule engine, transitions, countdown formatting |
| `holidays.ts` | Chinese statutory holiday calendar and validation |
| `timezone.ts` | IANA time zone conversion via `Intl` (DST-safe) |
| `timezoneSettings.ts` | User time zone validation and fallback |
| `presentation.ts` | Status bar text, tooltip and menu messages |
| `extension.ts` | Activation, single timer, status bar, Quick Pick, settings |

The schedule engine has no dependency on the VS Code API, so it is tested
deterministically in plain Node.js.

## Features

- Always-visible status bar item with a one-second countdown.
- Automatic switch between PEAK and OFF-PEAK at the exact transition instant.
- Correct behaviour after sleep, resume, clock changes and time zone changes:
  the counter is always recomputed from the current system time.
- Tooltip with local time, IANA zone, UTC offset, UTC time, next transition in
  UTC and local time, countdown, schedule, price multiplier and warnings.
- Quick Pick menu:
  - current pricing details,
  - schedule for the local day,
  - extension settings,
  - official DeepSeek pricing page.
- Configurable position, icon, multiplier and refresh interval.
- Configurable IANA display time zone with validation and safe fallback.
- Warning when the holiday calendar does not cover the current date or the
  next transition (`SCHEDULE UNVERIFIED`).

## Pricing Schedule

Verified against the official DeepSeek pricing page on **2026-12-13**:

- <https://api-docs.deepseek.com/quick_start/pricing> (English)
- <https://api-docs.deepseek.com/zh-cn/quick_start/pricing> (Chinese)

| Parameter | Value |
|---|---|
| PEAK | Monday–Friday `01:00–04:00` and `06:00–10:00` UTC |
| PEAK (Beijing time) | Monday–Friday `09:00–12:00` and `14:00–18:00` (UTC+8) |
| OFF-PEAK | all other hours, including weekends and Chinese public holidays in full |
| Price multiplier | OFF-PEAK rates are half of PEAK rates; PEAK = 2× OFF-PEAK |

Official wording: “Peak hours are 01:00 - 04:00 and 06:00 - 10:00 UTC, Monday
through Friday, excluding Chinese public holidays. All other hours are
off-peak, including weekends and Chinese public holidays in full.”

Intervals are left-closed and right-open: `[start, end)`. The 01:00 UTC instant
is already PEAK; the 04:00 UTC instant is already OFF-PEAK.

### Chinese public holidays

DeepSeek excludes Chinese public holidays from PEAK. The extension ships a
local calendar based on the official State Council notices:

| Year | Source | Days |
|---|---|---|
| 2026 | 国务院办公厅关于2026年部分节假日安排的通知 (国办发明电〔2025〕7号), 2025-11-04 | 33 |
| 2027 | 国务院办公厅关于2027年部分节假日安排的通知 (国办发明电〔2026〕10号), 2026-11-05 | 29 |

Text sources:
[2026](https://www.news.cn/politics/20251104/88bcffd88ae249e58c699b8772548e3d/c.html),
[2027](https://www.news.cn/politics/20261105/f90cd6ad4df94ab4833b141e52ccfc13/c.html).

The calendar uses calendar days in China Standard Time (UTC+8) and is a static
local asset — the extension never downloads it. Make-up working weekends
(调休上班) are working days, but weekends remain OFF-PEAK under DeepSeek's
explicit weekday rule.

Outside the verified range (2026–2027) the extension does not guess: the status
bar shows a warning icon and the tooltip contains `SCHEDULE UNVERIFIED` with the
missing year.

## Installation

### Marketplace

The Marketplace extension ID is `marcpst.deepseek-pricing-monitor`. The
extension is not published on the Visual Studio Marketplace yet. After
publication, install it with:

```bash
code --install-extension marcpst.deepseek-pricing-monitor
```

### From a VSIX package

Build or obtain `deepseek-pricing-monitor-1.0.0.vsix`, then run:

```bash
code --install-extension deepseek-pricing-monitor-1.0.0.vsix
```

Reload the VS Code window after installation.

### From source

Requirements: Node.js 22 or newer, npm, VS Code 1.150.0 or newer.

```bash
npm ci
npm run compile
npm run package
code --install-extension deepseek-pricing-monitor-1.0.0.vsix
```

## Usage

The status bar item appears after VS Code starts (`onStartupFinished`). It
updates every second by default.

Click the item to open the Quick Pick menu:

1. **Current pricing details** — rate, multiplier, current time in both zones,
   next transition and countdown.
2. **Today's schedule** — PEAK windows overlapping the current local day, in
   UTC and local time.
3. **Open extension settings** — filters the Settings UI to this extension.
4. **Open official DeepSeek pricing** — opens the official pricing page in your
   browser (the only user-initiated external action).

The tooltip shows local time with the IANA zone and UTC offset, UTC time, the
next transition in both zones, the remaining time, the PEAK schedule in UTC and
in local clock time, the price multiplier and a disclaimer that the status is
computed locally.

## Interface Preview

The screenshots below were captured from the installed extension in an isolated
VS Code 1.150.0 profile. They show the status bar, Quick Pick, time zone setting
and local-day schedule views. The test session ran during OFF-PEAK; the PEAK
schedule screenshot documents the schedule, not an active PEAK state.

### OFF-PEAK status

![Status bar showing DEEPSEEK OFF-PEAK and the countdown to the next PEAK period](media/screenshots/off-peak-status.jpg)

The status bar shows the current period and a one-second countdown. The
tooltip adds the configured IANA time zone, UTC time, next transition in both
zones and the price multiplier.

### Quick Pick

![DeepSeek Pricing Monitor Quick Pick menu with four actions](media/screenshots/quick-pick.jpg)

Clicking the status bar item opens the Quick Pick menu: current pricing details,
today's schedule, extension settings and the official DeepSeek pricing page.

### Time zone settings

![VS Code Settings filtered to deepseekPricing.timeZone with Asia/Tokyo entered](media/screenshots/timezone-settings.jpg)

`deepseekPricing.timeZone` changes the local display only. The PEAK schedule
remains defined in UTC; an invalid IANA value falls back to the system zone with
a tooltip warning.

### Local-day schedule: weekend

![Schedule notification for a Sunday in Europe/Warsaw with no PEAK windows](media/screenshots/weekly-schedule.jpg)

The schedule view lists PEAK windows that overlap the selected local day. This
weekend example has no PEAK windows.

### Local-day schedule: PEAK windows in Asia/Tokyo

![Schedule notification for Monday in Asia/Tokyo showing PEAK windows in UTC and local time](media/screenshots/peak-schedule.jpg)

This Monday example converts the UTC PEAK windows to local time. It is a
schedule view; the status bar in the screenshot is OFF-PEAK, not a live PEAK
state.

### Extension view

![VS Code Extensions view showing DeepSeek Pricing Monitor by marcpst and its icon](media/screenshots/extensions-view.jpg)

The installed extension appears with the `marcpst` publisher ID and the new
128×128 icon.

## Configuration

| Setting | Type | Default | Description |
|---|---|---|---|
| `deepseekPricing.enabled` | boolean | `true` | Show the status bar item |
| `deepseekPricing.position` | `left` / `right` | `right` | Status bar alignment |
| `deepseekPricing.showIcon` | boolean | `true` | Show the clock icon |
| `deepseekPricing.showMultiplier` | boolean | `true` | Show `×2` next to PEAK |
| `deepseekPricing.updateInterval` | number | `1000` ms | Refresh interval, `250–60000` ms |
| `deepseekPricing.timeZone` | string | `system` | IANA time zone for local display |

Invalid values are corrected at runtime: a non-numeric interval falls back to
the default and is clamped to the supported range; an unknown time zone falls
back to the system zone with a tooltip warning. Configuration changes apply
immediately without restarting VS Code.

## Timezone Configuration

The pricing schedule is always computed in UTC. The time zone affects
**presentation only** — it never changes the transition instant.

`deepseekPricing.timeZone` accepts:

- `system` (default) — follows the operating system time zone reported by
  `Intl.DateTimeFormat().resolvedOptions().timeZone`;
- any IANA time zone identifier, for example `Europe/Warsaw`,
  `Europe/London`, `America/New_York`, `America/Los_Angeles`, `Asia/Tokyo`,
  `Asia/Singapore` or `Australia/Sydney`.

Validation uses `Intl.DateTimeFormat`. Values accepted by the platform `Intl`
implementation are supported, including zones with 30-minute or 45-minute
offsets such as `Asia/Kolkata` (UTC+05:30) and `Asia/Kathmandu` (UTC+05:45).

Daylight saving time is handled by the platform ICU data, so CET/CEST,
US and Australian DST transitions are reflected automatically. Peak windows
are defined in UTC on Monday–Friday; in some zones the local clock times fall
on the previous local day or cross local midnight. The tooltip states this
explicitly.

## FAQ

**Is this an official DeepSeek or Microsoft extension?**
No. It is an independent community project with no affiliation.

**Does the extension call DeepSeek APIs?**
No. It performs no network requests at runtime. The pricing page opens in your
browser only when you choose that menu item.

**Why does PEAK sometimes appear on a Sunday evening?**
PEAK is defined in UTC on Monday–Friday. West of UTC, those hours can fall on
the previous local day.

**Are Chinese make-up working weekends treated as PEAK?**
DeepSeek defines PEAK as Monday–Friday UTC, so weekends are OFF-PEAK. Make-up
working weekends are therefore OFF-PEAK too. The holiday calendar includes the
official statutory days off.

**What happens after 2027?**
The holiday calendar currently covers 2026–2027. Outside that range the status
bar shows a warning and the tooltip reports `SCHEDULE UNVERIFIED` instead of
guessing holidays.

**Does the extension update itself when DeepSeek changes prices?**
No. The schedule is verified and shipped with each release. Schedule changes
require a new extension version.

## Privacy and Security

- **No network access at runtime.** No HTTP client is used; the only external
  action is opening the official pricing page in your browser after an explicit
  user action.
- **No credentials.** The extension never reads API keys, tokens, environment
  variables or secret storage.
- **No telemetry.** Nothing is reported to the author or third parties.
- **No stored data.** The countdown is never persisted; it is recomputed from
  the system clock on every tick.
- **Minimal permissions.** Status bar, configuration, Quick Pick and
  `openExternal` only. No file system, terminal or process APIs.

## Limitations

- The status is derived locally from the published schedule; it is not
  confirmed by DeepSeek billing APIs.
- The holiday calendar is static and covers 2026–2027. Future years require an
  extension update.
- The DeepSeek schedule itself is not auto-discovered; price or schedule
  changes require a new release.
- Local clock times for PEAK may fall on a different local day than the UTC
  schedule day (for example in the Americas).
- Tested with VS Code 1.150.0; older versions are not supported.

## Troubleshooting

**The status bar item is missing.**
Check `deepseekPricing.enabled`, the configured position, and whether the
window was reloaded after installation.

**The tooltip shows an “Unknown time zone” warning.**
The configured value is not accepted by `Intl`. Use `system` or a valid IANA
identifier such as `Europe/Warsaw`.

**The status bar shows `$(warning)` and the tooltip says `SCHEDULE UNVERIFIED`.**
The current date or the next transition is outside the verified holiday
calendar range. Update the extension when a newer calendar is released.

**The countdown jumped after sleep.**
This is expected: the counter is recomputed from the current system time after
resume, and it does not accumulate drift.

**Settings changes do not apply.**
They apply immediately; if the status bar item is hidden, verify
`deepseekPricing.enabled`.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Marcin Pasiut.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the
development workflow, testing requirements and security rules. Release and
publishing instructions are in [PUBLISHING.md](PUBLISHING.md).

Project activity is documented in [CHANGELOG.md](CHANGELOG.md).
