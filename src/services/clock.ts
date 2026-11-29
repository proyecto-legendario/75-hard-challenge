/**
 * The app's single source of "now". Dev builds can shift it (dev tools →
 * change date) to exercise day boundaries and trial expiry; production builds
 * always use the device clock.
 */
let devOffsetMs = 0;

export const DEV_TOOLS_ENABLED = __DEV__;

export function setDevTimeOffset(ms: number): void {
  devOffsetMs = DEV_TOOLS_ENABLED ? ms : 0;
}

export function getDevTimeOffset(): number {
  return devOffsetMs;
}

export function nowMs(): number {
  return Date.now() + (DEV_TOOLS_ENABLED ? devOffsetMs : 0);
}

export function now(): Date {
  return new Date(nowMs());
}
