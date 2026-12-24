// What the phone opened the app with, before a screen is chosen: a file from another app's share sheet goes to the page
// that asks about it (shared.tsx). The shortcut that brings my messages comes back to the page I left, so that link opens
// nothing; if the phone had closed the app meanwhile, it opens the page of what came in. Every other link goes where it says.

import { cameBack } from '../core/bring.ts';
import { routeFor } from '../core/shared.ts';
import { tellBack } from '../data/shortcuts';

export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }): string {
  const back = cameBack(path);
  if (!back) return routeFor(path);
  tellBack(back);
  return initial ? '/more' : '';
}
