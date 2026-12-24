// The app's own lock: when it asks for my face, fingerprint or the phone's passcode, and when it covers itself. Off
// until I turn it on. Pure; the screen over everything is ui/Lock.tsx.

/** How long I can be out of the app (a file picker, the phone's share sheet, a call) before it asks again. */
export const AWAY = 60_000;

/** Whether the app asks again, after leaving it at `left` and coming back at `now` (milliseconds). A clock set back
 * asks too: better once too often. */
export function asksAgain(left: number | null, now: number): boolean {
  if (left === null) return false;
  const away = now - left;
  return away < 0 || away >= AWAY;
}

/** What the lock knows: whether I was let in, whether the app is in front, and since when I've been out of it. */
export type Door = { open: boolean; front: boolean; left: number | null };

/** The app has just started: nobody is let in yet. */
export const SHUT: Door = { open: false, front: true, left: null };

/**
 * The phone says the app came to the front, or left it. `asking` is while the phone's own question is up, which takes
 * the app off the front by itself: on an iPhone to "inactive", on Android to "background" too. That alone must not
 * cover the app and ask again when the question closes, or it would ask forever. But the time I left counts even then:
 * someone who leaves the app with a question open and comes back an hour later is asked, as after any other hour. And
 * an iPhone's "background" is always really leaving, so the list of open apps shows only the cover.
 */
export function moved(door: Door, to: string, now: number, asking: boolean, iPhone: boolean): Door {
  if (to === 'active') return { open: door.open && !asksAgain(door.left, now), front: true, left: null };
  const left = to === 'background' ? (door.left ?? now) : door.left;
  const only = asking && !(iPhone && to === 'background'); // only the question took the front
  return { ...door, left, front: only ? door.front : false };
}

/** The phone said it's me. The time spent typing the passcode is not time away. */
export const letIn = (door: Door): Door => ({ ...door, open: true, left: null });

/** What is over the app: nothing, a plain cover (I left the front, so nothing to press), or the lock with its button. */
export function cover(door: Door, on: boolean): 'none' | 'cover' | 'lock' {
  if (!on) return 'none';
  if (!door.open) return 'lock';
  return door.front ? 'none' : 'cover';
}
