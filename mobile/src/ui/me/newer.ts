// Whether what I added has grown old, or a copy I asked for may be here: the card and the line on My data, and the dot
// on its button on Me. Worked out a moment after the screen shows, since where my data ends reads every line. Nothing
// of it in the made-up life.

import { useEffect, useMemo, useState } from 'react';

import type { Mine } from '../../core/mine.ts';
import { holdings } from '../../core/newer.ts';
import { building } from '../../core/progress.ts';
import { readyLine, round, todayCard, waitingFor, type Round } from '../../core/renew.ts';
import { marksOf } from '../../core/thisday.ts';
import { copiesEnd, dataEndLine } from '../../core/today.ts';
import { useLife } from '../LifeContext';

export function useNewer() {
  const { life, files, downloads, today, source, checklist, later: put, mine, usesPhotos, access, canReadPhotos } = useLife();
  const sample = source === 'sample';
  const marksKey = marksOf(mine);
  const [found, setFound] = useState<{ for: string; end: string | null; copies: Round | null } | null>(null);
  useEffect(() => {
    if (!life || sample) return undefined;
    const wait = setTimeout(() => {
      const end = copiesEnd(life, today, files.held);
      // which newer copies are worth asking for, only when what I added has ended a while ago or I asked for one
      const asked = Object.values(checklist).some(({ status }) => status === 'asked');
      const copies = asked || dataEndLine(end, today) ? round(holdings(files, downloads, today, checklist), put, today, JSON.parse(marksKey) as Mine) : null;
      setFound({ for: today, end, copies });
    }, 50);
    return () => clearTimeout(wait);
  }, [life, today, files, downloads, sample, checklist, put, marksKey]);
  const now = useMemo(() => (life ? building(life.read, usesPhotos, checklist) : null), [life, usesPhotos, checklist]);
  const ready = !sample && found?.for === today ? found : null;
  const isIn = ({ id }: { id: string }) => !!now?.parts.some((part) => part.id === id && part.state === 'in');
  // a copy I asked for that may be in my email
  const copy = ready?.copies ? readyLine(waitingFor(checklist, isIn, ready.copies), put, today) : null;
  // where what I added ends: a small line after three months, a card after six, and nothing for three after "Not now".
  // The line about a copy takes their place; one that is long overdue leaves the card where it is.
  const old = ready?.copies && (!copy || copy.late) ? todayCard(files, ready.copies, ready.end, put, today, usesPhotos && (access === 'all' || !canReadPhotos)) : null;
  const ends = ready && !old && !copy && !(put.today > today) ? dataEndLine(ready.end, today) : null;
  return { now, copy, old, ends };
}
