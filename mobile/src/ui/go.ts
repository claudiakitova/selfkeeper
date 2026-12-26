// Opens a screen, once: a second tap within a moment (a hand that shakes, a slow phone) is the same tap, not another
// screen on top. Every row and button that opens a screen uses this instead of router.push.

import { router, type Href } from 'expo-router';

const MOMENT = 500; // milliseconds
let last = 0;
let pressed = 0;

/** For a button in a list that moves when I tap it: the second tap within a moment would land on another one's button. */
export function firstTap(): boolean {
  const now = Date.now();
  if (now >= pressed && now - pressed < MOMENT) return false;
  pressed = now;
  return true;
}

export function goTo(where: Href): void {
  const now = Date.now();
  if (now >= last && now - last < MOMENT) return;
  last = now;
  router.push(where);
}
