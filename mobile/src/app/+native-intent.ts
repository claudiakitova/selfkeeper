// What the phone opened the app with, before a screen is chosen: a file from another app's share sheet goes to the page
// that asks about it (shared.tsx). Every other link goes where it says.

import { routeFor } from '../core/shared.ts';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return routeFor(path);
}
