// The question that stands ready on Me's button "Ask myself": other ones every day (core/offer.ts), the last of them about
// what comes next and is already known (core/future.ts), made a moment after the screen shows, so Me opens as fast as
// without them.

import { useEffect, useState } from 'react';

import { guessingDay } from '../../core/ahead.ts';
import { toCome } from '../../core/asked.ts';
import { localDay } from '../../core/dates.ts';
import { futureQuestion } from '../../core/future.ts';
import type { Life } from '../../core/life.ts';
import type { Mine } from '../../core/mine.ts';
import { todaysQuestions } from '../../core/offer.ts';
import { marksOf } from '../../core/thisday.ts';
import { useLife } from '../LifeContext';

/** Today's questions for the life on the phone, kept while the app is open: coming back to Me makes nothing again. */
let kept: { life: Life; day: string; mine: Mine; opens: number; questions: string[] } | null = null;

export function useQuestions(): string[] {
  const { life, files, ends, notes, mine, homes, source, opens, phone } = useLife();
  const events = source === 'sample' ? undefined : phone.ahead;
  const [questions, setQuestions] = useState<string[]>(() => (kept && kept.life === life ? kept.questions : []));
  useEffect(() => {
    if (!life) return undefined;
    const day = localDay(Date.now());
    const wait = setTimeout(() => {
      // a line typed on Me changes `mine`; the questions stay as they are unless a mark of mine changed
      const same = kept && kept.life === life && kept.day === day && kept.opens === opens && marksOf(kept.mine) === marksOf(mine);
      if (!kept || !same) {
        const next = futureQuestion(toCome({ life, files, mine, today: day, ends, homes, events }, guessingDay(day, source === 'sample', life.people)), opens);
        const all = todaysQuestions({ life, files, notes, mine, today: day });
        kept = { life, day, mine, opens, questions: next ? [...all.slice(0, 2), next] : all };
      }
      setQuestions(kept.questions);
    }, 0);
    return () => clearTimeout(wait);
  }, [life, files, ends, notes, mine, homes, events, source, opens]);
  return questions;
}
