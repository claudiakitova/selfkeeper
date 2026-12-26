// Work that reads a whole life (every search, every line), done a little at a time after the page shows, so nothing I tap
// waits for it. What it found is kept as long as the life it came from, under a name that says what it depended on.

import { useEffect, useState } from 'react';

const kept = new WeakMap<object, Map<string, unknown>>();
const SLICE = 12; // milliseconds at a time: less than one picture of a screen that moves
const LATER = 60;

/**
 * What `work` finds in `of`, or undefined while it is still looking. `name` says everything else the answer depends on (my
 * marks, the day): with another name it is worked out again. `work` stops wherever it yields.
 */
export function useSlowly<T>(of: object | null, name: string, work: () => Generator<void, T>): T | undefined {
  const [, again] = useState(0);
  useEffect(() => {
    if (!of || kept.get(of)?.has(name)) return undefined;
    const steps = work();
    let wait: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      for (const began = Date.now(); Date.now() - began < SLICE; ) {
        const step = steps.next();
        if (!step.done) continue;
        const mine = kept.get(of) ?? new Map<string, unknown>();
        kept.set(of, mine.set(name, step.value));
        again((n) => n + 1);
        return;
      }
      wait = setTimeout(go, 0);
    };
    wait = setTimeout(go, LATER);
    return () => clearTimeout(wait);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `name` stands for all that `work` reads
  }, [of, name]);
  return of ? (kept.get(of)?.get(name) as T | undefined) : undefined;
}
