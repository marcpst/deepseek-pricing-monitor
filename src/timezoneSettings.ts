/**
 * Resolution of the display time zone configured by the user.
 *
 * The system time zone is injected by the caller, so this module (and its
 * tests) never depends on the machine that runs it. Only presentation is
 * affected — the pricing schedule itself is always computed in UTC.
 */

export const SYSTEM_TIME_ZONE = 'system';
export const FALLBACK_TIME_ZONE = 'UTC';

export type TimeZoneSource = 'system' | 'configured' | 'fallback';

export interface TimeZoneResolution {
  /** Raw value requested by the user ("system" or an IANA identifier). */
  readonly requested: string;
  /** Time zone actually used for display. */
  readonly effective: string;
  /** False when the requested zone was invalid and a fallback was applied. */
  readonly valid: boolean;
  readonly source: TimeZoneSource;
  /** Human-readable warning, or null when the resolution is clean. */
  readonly warning: string | null;
}

/** Validates an IANA time zone identifier using the platform Intl implementation. */
export function isValidTimeZone(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.trim() === '') {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: candidate });
    return true;
  } catch {
    return false;
  }
}

/** System time zone reported by the platform, with a safe fallback. */
export function getSystemTimeZone(): string {
  try {
    const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    return typeof zone === 'string' && isValidTimeZone(zone) ? zone : FALLBACK_TIME_ZONE;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}

/**
 * Resolves the configured value. Invalid values fall back to the system time
 * zone and produce a warning instead of throwing.
 */
export function resolveTimeZone(
  configured: unknown,
  systemTimeZone: string,
): TimeZoneResolution {
  const safeSystem = isValidTimeZone(systemTimeZone)
    ? systemTimeZone
    : FALLBACK_TIME_ZONE;

  if (
    typeof configured !== 'string' ||
    configured.trim() === '' ||
    configured.trim().toLowerCase() === SYSTEM_TIME_ZONE
  ) {
    return {
      requested: SYSTEM_TIME_ZONE,
      effective: safeSystem,
      valid: true,
      source: 'system',
      warning: null,
    };
  }

  const requested = configured.trim();
  if (isValidTimeZone(requested)) {
    return {
      requested,
      effective: requested,
      valid: true,
      source: 'configured',
      warning: null,
    };
  }

  return {
    requested,
    effective: safeSystem,
    valid: false,
    source: 'fallback',
    warning: `Unknown time zone "${requested}" — using the system time zone (${safeSystem}) instead.`,
  };
}
