// Everything I wrote, on one page: a search over all of it, and under it my words by what they are, closed until I open a part. A tap
// opens one in its place, to put my words right, to remove them, with the way back until I leave, or to go to the page they stand on.
// A note opens in its own form, and an answer with its question. The list is made in core/wrote.ts.

import { useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import type { Href } from 'expo-router';

import { fileNotes } from '../../../core/about.ts';
import { count } from '../../../core/dates.ts';
import { shownNotes } from '../../../core/life.ts';
import { wayBack } from '../../../core/mine.ts';
import { askLife } from '../../../core/questions.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { shorten } from '../../../core/story.ts';
import { findWrote, PART_TITLES, PARTS, rowWords, wroteHere, type Own, type PartOfMine } from '../../../core/wrote.ts';
import { RemovedRow, removedWords, Said } from '../../../ui/ahead/parts';
import { OpenRow, RemoveIt, Rewrite, ShowAll } from '../../../ui/ahead/writing';
import { HelpAfter } from '../../../ui/ask/HelpAfter';
import { goTo } from '../../../ui/go';
import { Button, Group, MadeUp, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, Fold, Section } from '../../../ui/me/parts';
import { Correct } from '../../../ui/questions/Answer';
import type { Hue } from '../../../ui/theme';

const FIRST = 20;
const LONG = 160; // of one's words on its row: the whole of it is inside
const LOOKS: Record<PartOfMine, [IconName, Hue]> = {
  notes: ['note', 'photo'], days: ['sun', 'mood'], answers: ['message', 'people'], self: ['heart', 'people'], people: ['person', 'people'], about: ['person', 'photo'], homes: ['home', 'place'], places: ['globe', 'place'],
  times: ['book', 'book'], dread: ['lock', 'calendar'], letters: ['mail', 'note'], wish: ['star', 'mood'], chore: ['check', 'work'], story: ['book', 'photo'], move: ['home', 'work'], when: ['watch', 'book'], isit: ['message', 'note'], fix: ['archive', 'work'],
};

/** What I removed here: what it was, and what to keep so that it is back. */
type Gone = { own: Own; was: [string, string | null][] };

export default function EverythingIWrote() {
  const { life, notes, files, mine, setMine, typed, today, source } = useLife();
  const [query, setQuery] = useState('');
  const [gone, setGone] = useState<Gone[]>([]);
  const [said, setSaid] = useState('');
  const asks = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  // with what I removed on this page, so that it keeps its place
  const all = useMemo(() => {
    const before = Object.fromEntries(gone.flatMap(({ was }) => was.filter((one): one is [string, string] => one[1] !== null)));
    return wroteHere({ mine: { ...mine, ...before }, notes: shownNotes(typed.notes), homes: typed.homes, files, asks, today });
  }, [mine, typed.notes, typed.homes, files, asks, today, gone]);
  const found = useMemo(() => findWrote(all, query), [all, query]);
  const there = all.length - gone.length;
  const keep = (words: [string, string | null][]) => words.forEach(([key, value]) => setMine(key, value));
  const row = (own: Own, last: boolean) => {
    const out = gone.find((one) => one.own.id === own.id);
    if (out) return <RemovedRow key={own.id} title={own.back ? `As in the file again: ${shorten(rowWords(own, mine), LONG)}` : removedWords(own.words, rowWords(own, mine) !== own.words)} last={last} onUndo={() => (keep(out.was), setGone(gone.filter((one) => one !== out)))} />;
    return (
      <OwnRow
        key={own.id}
        own={own}
        last={last}
        asks={asks}
        onSaid={setSaid}
        onRemove={() => {
          setGone([...gone, { own, was: wayBack(mine, own.gone) }]);
          keep(own.gone);
        }}
      />
    );
  };
  return (
    <Screen padTop={false}>
      <T>What I typed in Selfkeeper, to find, change or remove. My photos, chats and other files aren’t here.</T>
      {source === 'sample' ? <MadeUp>{`${SAMPLE_PERSON} is made up. What I change here goes back when the app closes.`}</MadeUp> : null}
      {all.length ? <FindField value={query} onChange={setQuery} placeholder="Find my words" /> : null}
      {said ? (
        <View accessibilityLiveRegion="polite">
          <T kind="small">{said}</T>
        </View>
      ) : null}
      {!all.length ? (
        <>
          <T>Nothing yet.</T>
          <Button title="Write something" icon="note" onPress={() => goTo('/note')} />
        </>
      ) : query.trim() ? (
        <>
          <T kind="small" soft>{found.length ? count(found.length, 'thing') : 'Nothing I wrote has these words'}</T>
          {PARTS.map((part) => {
            const some = found.filter((own) => own.part === part);
            return some.length ? <Listed key={part} title={PART_TITLES[part]} some={some} row={row} /> : null;
          })}
        </>
      ) : (
        <>
          <T kind="small" soft>{count(there, 'thing')}</T>
          {PARTS.map((part) => {
            const some = all.filter((own) => own.part === part);
            const [icon, tint] = LOOKS[part];
            return some.length ? (
              <Fold key={part} title={PART_TITLES[part]} detail={String(some.filter((own) => !gone.some((one) => one.own.id === own.id)).length)} icon={icon} tint={tint}>
                <Listed some={some} row={row} />
              </Fold>
            ) : null;
          })}
          <Group>
            <Row icon="star" tint="mood" title="What comes up by itself" detail="What I hid is there, with the way back" onPress={() => goTo('/comesup')} />
            <Row icon="share" tint="book" title="Save it all as a file" detail="Under “What I typed here”" onPress={() => goTo('/kept')} last />
          </Group>
        </>
      )}
    </Screen>
  );
}

/** Some of them, the first twenty until I ask for the rest. */
function Listed({ title, some, row }: { title?: string; some: Own[]; row: (own: Own, last: boolean) => ReactNode }) {
  const [every, setEvery] = useState(false);
  const shown = every ? some : some.slice(0, FIRST);
  return (
    <>
      {title ? <Section>{title}</Section> : null}
      <Group>{shown.map((own, i) => row(own, i === shown.length - 1))}</Group>
      <ShowAll all={some.length} shown={FIRST} every={every} onChange={setEvery} />
    </>
  );
}

function OwnRow({ own, last, asks, onSaid, onRemove }: { own: Own; last: boolean; asks: ReturnType<typeof askLife>; onSaid: (words: string) => void; onRemove: () => void }) {
  const { mine, setMine } = useLife();
  const [again, setAgain] = useState(false);
  const [done, setDone] = useState(0); // a row that was put right closes
  const words = rowWords(own, mine);
  const title = shorten(words, LONG);
  const { note, page, key, told } = own;
  if (note && words === own.words) return <Row title={title} detail={own.under} last={last} onPress={() => goTo({ pathname: '/note', params: { id: note.id } })} />;
  const kept = (line: string) => {
    onSaid(line);
    setAgain(false);
    setDone(done + 1);
  };
  return (
    <OpenRow key={done} title={title} line={own.under} last={last}>
      {own.closed ? null : (
        <>
          {title === own.words ? null : <Said>{own.words}</Said>}
          {own.more.map((one, i) => <T key={i} kind="small">{one}</T>)}
          {words === own.words ? null : <HelpAfter words={[own.words, ...own.more].join('\n')} />}
        </>
      )}
      {told ? (
        <Correct told={told} a={asks} onDone={kept} onCancel={() => setDone(done + 1)} />
      ) : again && key ? (
        <Rewrite
          typing={`wrote:${own.id}`}
          field={own.part === 'dread' || own.part === 'wish' ? own.part : own.part === 'letters' ? 'dread' : 'other'}
          label="My words"
          words={own.words}
          onKeep={(next) => {
            setMine(key, next);
            kept('My words are changed.');
          }}
          onClose={() => setAgain(false)}
        />
      ) : (
        <View style={{ alignItems: 'flex-start' }}>
          {key && !own.closed ? <Button title="Change my words" icon="note" kind="quiet" onPress={() => setAgain(true)} /> : null}
          {note ? <Button title="Open this note" icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { id: note.id } })} /> : null}
          {page ? <Button title={page.title} icon="chevron" kind="quiet" onPress={() => goTo(page.to as Href)} /> : null}
          {own.back ? <Button title={own.back} kind="quiet" onPress={onRemove} /> : own.gone.length ? <RemoveIt what={words} onPress={() => (onRemove(), AccessibilityInfo.announceForAccessibility('Removed'))} /> : null}
        </View>
      )}
    </OpenRow>
  );
}
