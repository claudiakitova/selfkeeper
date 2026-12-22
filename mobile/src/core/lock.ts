// The app's own lock: when it asks for my face, fingerprint or the phone's passcode. Off until I turn it on. Pure; the
// screen over everything is ui/Lock.tsx.

/** How long I can be out of the app (a file picker, the phone's share sheet, a call) before it asks again. */
export const AWAY = 60_000;

/** Whether the app asks again, after leaving it at `left` and coming back at `now` (milliseconds). A clock set back
 * asks too: better once too often. */
export function asksAgain(left: number | null, now: number): boolean {
  if (left === null) return false;
  const away = now - left;
  return away < 0 || away >= AWAY;
}
