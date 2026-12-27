// "This isn't right" under an answer: the lines the answer rests on, each opening the page where I put it right (app/line.tsx, a note, my
// own words), then a note in my own words, which comes first in Ask, and the way to say that the app itself got it wrong.

import { type Href } from 'expo-router';
import { type ReactNode, useMemo, useState } from 'react';

import type { Entry } from '../../core/ask.ts';
import { when } from '../../core/dates.ts';
import { canFix, fixedKey, fixKey, linesSaid } from '../../core/fixes.ts';
import { clip, fromOf, fromWords, TRIP_COUNTS, type Reply } from '../../core/lead.ts';
import type { Life, Note } from '../../core/life.ts';
import { lineRu } from '../../core/linesru.ts';
import type { FileLife } from '../../core/readers.ts';
import { squash } from '../../core/text.ts';
import { noteInstead } from '../../core/writedown.ts';
import { goTo } from '../go';
import { Button, Group, Row } from '../kit';
import { useLife } from '../LifeContext';
import { LOOK } from './lines';
import { dateIn, opens, replyWords, type Lang } from './say.ts';

const FEW = 4;

/** Every note of my life, whatever it came from. */
const notesOf = (life: Life | null): Note[] => [...[...(life?.months.values() ?? [])].flatMap(({ notes }) => notes), ...(life?.years ?? []).flatMap(({ yearNotes }) => yearNotes)];

/** The page where a line of an answer is put right, or null when it has none: a month of messages is a count. */
function wayTo(entry: Entry, files: FileLife, notes: Note[]): Href | null {
  if (canFix(entry)) return { pathname: '/line', params: { key: fixedKey(files, entry.kind, entry.day, entry.text) ?? fixKey(entry.kind, entry.day, entry.text) } } as Href;
  if (entry.kind === 'my note') {
    const note = notes.find((one) => one.date === entry.day && squash(one.note ? `${one.title}: ${one.note}` : one.title) === entry.text);
    return note ? { pathname: '/note', params: { id: note.id } } : null;
  }
  // a message I got or wrote: their page, where our chats can be taken out
  if (entry.kind === 'their words' || entry.kind === 'chat') {
    const { path } = opens(entry);
    return path.startsWith('/person/') ? (path as Href) : null;
  }
  if (entry.kind === 'my answer' || entry.kind === 'my words') return '/wrote';
  if (entry.kind === 'my line' || entry.kind === 'trip' || entry.kind === 'person') return opens(entry).path as Href;
  if (entry.kind === 'home') return '/homes';
  return null;
}

/** `kept`: what stands here once I've written how it really was. */
export function NotRight({ question, reply, lang, kept }: { question: string; reply: Extract<Reply, { kind: 'answer' }>; lang: Lang; kept: ReactNode }) {
  const { files, life, notes: typed } = useLife();
  const [open, setOpen] = useState(false);
  // I wrote a note from here when there is one more than when I left
  const [left, setLeft] = useState<number | null>(null);
  const say = replyWords(lang).notRight;
  const lines = useMemo(() => {
    if (!open) return [];
    const notes = notesOf(life);
    const all = [...linesSaid(reply.say, files, notes), ...reply.lines, ...(reply.lines.length ? [] : reply.rest.slice(0, 2))];
    const seen = new Set<string>();
    return all
      .flatMap((entry) => {
        const id = `${entry.kind}\n${entry.day}\n${entry.text}`;
        const to = seen.has(id) ? null : wayTo(entry, files, notes);
        seen.add(id);
        return to ? [{ entry, to }] : [];
      })
      .slice(0, FEW);
  }, [open, reply, files, life]);
  const words = (entry: Entry) => clip(entry.kind === 'trip' ? (lang === 'ru' ? lineRu({ ...entry, text: entry.text.replace(TRIP_COUNTS, '') }) : entry.text.replace(TRIP_COUNTS, '')) : entry.text);
  const write = () => {
    setLeft(typed.length);
    const note = noteInstead(question);
    goTo(note ? { pathname: '/note', params: note } : '/note');
  };
  if (left !== null && typed.length > left) return <>{kept}</>;
  return (
    <>
      <Button title={say.title} kind="quiet" onPress={() => setOpen(!open)} />
      {open ? (
        <Group>
          {lines.map(({ entry, to }) => {
            const [icon, tint] = LOOK[entry.kind] ?? ['note', 'plain'];
            const from = fromWords(entry.kind === 'their words' || entry.kind === 'chat' ? 'chats' : fromOf(entry), lang === 'ru');
            return <Row key={`${entry.kind}${entry.day}${entry.text}`} icon={icon} tint={tint} title={words(entry)} detail={entry.timeless ? from : `${dateIn(lang, when(entry.day))}, ${from}`} onPress={() => goTo(to)} />;
          })}
          <Row icon="note" tint="photo" title={say.write} detail={say.writeHint} onPress={write} />
          <Row icon="mail" tint="people" title={say.app} detail={say.appHint} onPress={() => goTo('/settings')} last />
        </Group>
      ) : null}
    </>
  );
}
