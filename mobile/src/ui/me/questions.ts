// The question that stands ready on Me's button "Ask myself": other ones every day (core/offer.ts), the last of them about
// what comes next and is already known (core/future.ts), made a moment after the screen shows, so Me opens as fast as
// without them. One I tapped is gone from there, and another one stands in its place.

import { useCallback, useEffect, useState } from 'react';

import { guessingDay } from '../../core/ahead.ts';
import { toCome } from '../../core/asked.ts';
import { localDay } from '../../core/dates.ts';
import { futureQuestion } from '../../core/future.ts';
import type { Life } from '../../core/life.ts';
import type { Mine } from '../../core/mine.ts';
import { freshQuestions, withTapped } from '../../core/offer.ts';
import { marksOf } from '../../core/thisday.ts';
import { useLife } from '../LifeContext';

/** Today's questions for the life on the phone, kept while the app is open: coming back to Me makes nothing again. */
let kept: { life: Life; day: string; mine: Mine; opens: number; questions: string[] } | null = null;

/** The one that stands there now, and what to do when I tap it. */
export function useReadyQuestion(): { question: string | undefined; tapped: (question: string) => void } {
  const { life, files, ends, notes, mine, homes, source, opens, phone, tapped: mineTapped, changePrefs } = useLife();
  // what I tap in the made-up life is not kept: those questions are not mine
  const [tried, setTried] = useState<string[]>([]);
  const sample = source === 'sample';
  const tapped = sample ? tried : mineTapped;
  const events = source === 'sample' ? undefined : phone.ahead;
  const [questions, setQuestions] = useState<string[]>(() => (kept && kept.life === life ? kept.questions : []));
  useEffect(() => {
    if (!life) return undefined;
    const day = localDay(Date.now());
    const wait = setTimeout(() => {
      // a line typed on Me changes `mine`; the questions stay as they are unless a mark of mine changed, or I tapped them all
      const same = kept && kept.life === life && kept.day === day && kept.opens === opens && marksOf(kept.mine) === marksOf(mine);
      if (!kept || !same || (kept.questions.length && kept.questions.every((one) => tapped.includes(one)))) {
        const next = futureQuestion(toCome({ life, files, mine, today: day, ends, homes, events }, guessingDay(day, source === 'sample', life.people)), opens);
        const all = freshQuestions({ life, files, notes, mine, today: day }, tapped);
        kept = { life, day, mine, opens, questions: next && !tapped.includes(next) ? [...all.slice(0, 2), next] : all };
      }
      setQuestions(kept.questions);
    }, 0);
    return () => clearTimeout(wait);
  }, [life, files, ends, notes, mine, homes, events, source, opens, tapped]);
  // with everything tapped, the last one I tapped is the only one that waits its turn
  const question = questions.find((one) => !tapped.includes(one)) ?? questions.find((one) => one !== tapped.at(-1));
  return { question, tapped: useCallback((one: string) => (sample ? setTried(withTapped(tapped, one)) : changePrefs({ tapped: withTapped(tapped, one) })), [changePrefs, tapped, sample]) };
}
