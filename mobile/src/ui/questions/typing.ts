// What I'm typing in answer to a question, never lost: the card on Me and the full page share it, so "Write more" opens
// the page with my words in it and the card shows what I wrote on the page when I come back. Kept at once in memory for
// both, and on the phone a moment after I stop typing and when I leave, until I keep the answer or say I'd rather not.
// The rules are in core/questions.ts (typingFor, withAnswerTyping), on Me's typing (core/about.ts); this only shares
// them between two screens. On the made-up life it is kept only until the app closes, like everything typed there.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { type Typing } from '../../core/about.ts';
import { begunIn, typingFor, withAnswerTyping, withoutAnswerTyping } from '../../core/questions.ts';
import { forgotten, load, save } from '../../data/store';
import { useLife } from '../LifeContext';

const NAME = 'question-typing';

/** What is typed now, for the life it belongs to (`owner`, the life's files): a new life, or "Delete everything", starts
 * with nothing, and the phone's copy is read again. */
let now: { owner: object; typing: Typing; life: number } | null = null;
/** The made-up life's typing: never written to the phone. */
let sampleNow: Typing = {};
const listeners = new Set<(from: symbol) => void>();
let later: ReturnType<typeof setTimeout> | null = null;

function persist(at: 'soon' | 'now') {
  if (later) clearTimeout(later);
  later = null;
  const write = () => {
    if (!now) return;
    if (now.life !== forgotten()) {
      now = null; // typed before "Delete everything": it went with everything else
      return;
    }
    void save(NAME, now.typing);
  };
  if (at === 'now') write();
  else later = setTimeout(write, 400);
}

/** The questions I began to answer and haven't kept: Today and the question's page ask one of those first. */
export function useBegun(): string[] {
  const { source, files } = useLife();
  const sample = source === 'sample';
  const read = useCallback(() => begunIn(sample ? sampleNow : now?.owner === files && now.life === forgotten() ? now.typing : {}).join('\n'), [sample, files]);
  const [ids, setIds] = useState(read);
  useEffect(() => {
    const heard = () => setIds(read());
    listeners.add(heard);
    let live = true;
    if (!sample && !(now?.owner === files && now.life === forgotten())) {
      void load<Typing>(NAME, {}).then((kept) => {
        if (!live) return;
        if (now?.owner !== files || now.life !== forgotten()) now = { owner: files, typing: kept && typeof kept === 'object' ? kept : {}, life: forgotten() };
        heard();
      });
    }
    return () => {
      live = false;
      listeners.delete(heard);
    };
  }, [read, sample, files]);
  return useMemo(() => (ids ? ids.split('\n') : []), [ids]);
}

/** My words and year for question `id`, shared by every screen that shows it. `clear` after keeping or refusing it. */
export function useAnswerTyping(id: string) {
  const { source, files } = useLife();
  const sample = source === 'sample';
  const [me] = useState(() => Symbol(id));
  const current = useCallback(
    (): Typing | null => (sample ? sampleNow : now?.owner === files && now.life === forgotten() ? now.typing : null),
    [sample, files],
  );
  const from = (t: Typing | null) => typingFor(t ?? {}, id);
  const [state, setState] = useState(() => from(current()));
  const waiting = useRef<{ words: string; year: string } | null>(null); // typed before the phone's copy was read

  // the phone's copy, once per life, when nothing is in memory yet
  useEffect(() => {
    let live = true;
    if (current()) return;
    void load<Typing>(NAME, {}).then((kept) => {
      if (!live) return;
      if (now?.owner !== files || now.life !== forgotten()) now = { owner: files, typing: kept && typeof kept === 'object' ? kept : {}, life: forgotten() };
      const typedMeanwhile = waiting.current;
      waiting.current = null;
      if (typedMeanwhile) now.typing = withAnswerTyping(now.typing, id, typedMeanwhile.words, typedMeanwhile.year);
      setState(from(now.typing));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, files, sample]);

  // what another screen typed for the same question
  useEffect(() => {
    const heard = (who: symbol) => {
      if (who !== me) setState(from(current()));
    };
    listeners.add(heard);
    return () => {
      listeners.delete(heard);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, current, me]);

  // at once when I leave
  useEffect(() => () => {
    if (!sample && later) persist('now');
  }, [sample]);

  const write = useCallback(
    (next: Typing) => {
      if (sample) sampleNow = next;
      else {
        now = { owner: files, typing: next, life: forgotten() };
        persist('soon');
      }
      for (const heard of listeners) heard(me);
    },
    [sample, files, me],
  );

  const set = useCallback(
    (words: string, year: string) => {
      setState({ words, year });
      if (!current()) {
        waiting.current = { words, year };
        return;
      }
      write(withAnswerTyping(current() ?? {}, id, words, year));
    },
    [current, id, write],
  );

  /** After keeping the answer or "I'd rather not say": what I typed for it is forgotten, on every screen. */
  const clear = useCallback(() => {
    setState({ words: '', year: '' });
    write(withoutAnswerTyping(current() ?? {}, id));
  }, [current, id, write]);

  return { words: state.words, year: state.year, set, clear };
}
