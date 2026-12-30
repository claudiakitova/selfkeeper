// The files of src/core are opened when something first needs them (metro.config.js), so the first screen doesn't wait for all that Ask
// goes by: about 200 files, seconds on a phone. This opens the rest quietly, one file at a time, once a screen stands, and Ask goes on
// where that got to (app/ask.tsx). A question that comes sooner opens what it needs by itself.

/// <reference types="expo/types" />

import { useEffect } from 'react';

const core = require.context('../../core', false, /\.ts$/); // knows their names, and opens one only when it is asked for
const SLICE = 12; // milliseconds at a time, as in slowly.ts; one file can take longer
const PAUSE = 30; // so a tap comes in between
const LATER = 2000; // the first screen has shown what it works out for itself by then

let left: string[] | null = null;

/** Opens the files that nothing has opened yet: each `yield` is a place to stop. */
export function* openRules(): Generator<void, void> {
  left ??= core.keys().filter((name) => name !== './families.ts').concat('./families.ts'); // it opens many others: last
  for (let name = left.shift(); name; name = left.shift()) {
    core(name);
    yield;
  }
}

/** The same by itself, a while after `ready`. */
export function useRulesSoon(ready: boolean): void {
  useEffect(() => {
    if (!ready) return undefined;
    const steps = openRules();
    let wait: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      for (const began = Date.now(); Date.now() - began < SLICE; ) if (steps.next().done) return;
      wait = setTimeout(go, PAUSE);
    };
    wait = setTimeout(go, LATER);
    return () => clearTimeout(wait);
  }, [ready]);
}
