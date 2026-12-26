// On Me, around the notebook: one card for today over it, and under it the pages about what is ahead of me, each with its line. What
// is chosen and in which order is in core/me-ahead.ts. `quiet` is a day that belongs to someone I marked gone, or not known yet (core/me.ts:
// meToday): then nothing shows.
//
// The first day there is one row with something to write down, another one each day, and one that names the rest. A page gets its
// row when something of mine is on it.

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { namesOf, rowsOf, type RowKey } from '../../core/ahead-me.ts';
import { inCare } from '../../core/chapters.ts';
import { setComesUp } from '../../core/comesup.ts';
import { dreads } from '../../core/dread.ts';
import { letters } from '../../core/letters.ts';
import type { Note } from '../../core/life.ts';
import { meCard, mePages, type MeCard } from '../../core/me-ahead.ts';
import { mineKey } from '../../core/mine.ts';
import { moves, myBirthYear } from '../../core/move.ts';
import type { Hide } from '../../core/onething.ts';
import { noDayId } from '../../core/planned.ts';
import { wantedLine } from '../../core/wanted.ts';
import { wishes } from '../../core/wishes.ts';
import { goTo } from '../go';
import { Button, Card, Group, Heading, Label, Row, T, type IconName } from '../kit';
import { newId, useLife } from '../LifeContext';
import type { Hue } from '../theme';
import { useChores } from './chores';
import { DoneLine } from './parts';
import { useWaitingThings } from './waiting';
import { useWanted } from './wanted';
import { useApart, useAway, useHalfWritten, useParts } from './writing';

const LOOKS: Record<RowKey, { icon: IconName; tint: Hue; to: '/dread' | '/wishes' | '/wanted' | '/move' | '/waiting' | '/letters' }> = {
  dread: { icon: 'lock', tint: 'time', to: '/dread' },
  wishes: { icon: 'star', tint: 'book', to: '/wishes' },
  wanted: { icon: 'place', tint: 'place', to: '/wanted' },
  move: { icon: 'home', tint: 'trip', to: '/move' },
  waiting: { icon: 'check', tint: 'photo', to: '/waiting' },
  letters: { icon: 'mail', tint: 'note', to: '/letters' },
};

export function AheadOfMe({ quiet, children }: { quiet: boolean; children?: ReactNode }) {
  return quiet ? children : <Ahead>{children}</Ahead>;
}

function Ahead({ children }: { children: ReactNode }) {
  const { mine, setMine, notes, everyNote, today, life, saveNote, deleteNote } = useLife();
  const [apart, away] = [useApart(), useAway()];
  const half = useHalfWritten();
  const chores = useChores();
  const things = useWaitingThings();
  const { places, said } = useWanted();
  const { put: putDread } = useParts('dread');
  const { put: putMove } = useParts('move');
  const { put: putPlanned } = useParts('planned');
  const { put: putNoDay } = useParts('noday');
  const { put: putLetter } = useParts('letter');
  const { put: putChore } = useParts('chore');
  const [told, setTold] = useState<{ title: string; detail?: string; undo: () => void; /** a bigger step in the same direction */ also?: { title: string; go: () => void } } | null>(null); // what I said about a plan just now, or hid
  // the way back stays until I leave Me
  useFocusEffect(useCallback(() => () => setTold(null), []));
  const [skipped, setSkipped] = useState(0);
  const [all, setAll] = useState(false);

  const mineNow = useMemo(() => ({ letters: letters(mine, today, apart), dreads: dreads(mine, today, apart), wishes: wishes(mine, today, apart, away), moves: moves(mine, today) }), [mine, today, apart, away]);
  const card = meCard({ ...mineNow, chores, things, notes: everyNote, mine, today }, skipped);
  const pages = mePages({ ...mineNow, chores, places: places ? wantedLine(places, said) : null, born: myBirthYear(mine, notes), mine, today, half });
  const { rows, more } = rowsOf(pages, today, inCare(mine, today));
  // the places come a moment later: until then an empty page doesn't offer something it would take back
  const wait = !!life && places === null && pages.every(({ line }) => line === null);
  const shown = all ? [...rows, ...more] : rows;

  const asked = ({ asks }: MeCard) => {
    if (asks) ({ dread: putDread, move: putMove, planned: putPlanned })[asks.kind](asks.id, [['asked', today]]);
  };
  // yes makes it a note of mine like any other; no takes it out, and what we said we'd do has no day again
  const answer = (plan: Note, yes: boolean) => {
    const id = newId();
    if (yes) saveNote({ ...plan, id });
    deleteNote(plan.id);
    const said = noDayId(plan);
    if (said && !yes) putNoDay(said, [['day', null]]);
    setTold({
      title: yes ? 'It’s in my story now' : 'I took it out of my plans',
      undo: () => {
        saveNote(plan);
        if (yes) deleteNote(id);
        else if (said) putNoDay(said, [['day', plan.date]]);
        setTold(null);
      },
    });
  };

  /** Not offered again. The card stays away until I come back to Me; then it has something else. */
  const hides = ({ kind, id, part, value = 'yes', title, detail, with: also = [] }: Hide) => {
    const put = kind === 'letter' ? putLetter : kind === 'chore' ? putChore : putNoDay;
    const was = also.map(([one]): [string, string | null] => [one, mine[mineKey.part(kind, id, one)] ?? null]);
    put(id, [...also, [part, value]]);
    const nobody = () => {
      setMine(...setComesUp('people', false));
      setTold({ title: 'I won’t be asked to write to anyone', detail: 'In Settings, under What comes up by itself, I can turn it on again.', undo: () => (setMine(...setComesUp('people', true)), setTold(null)) });
    };
    setTold({ title, detail, undo: () => (put(id, [...was, [part, null]]), setTold(null)), ...(kind === 'letter' ? { also: { title: 'Don’t suggest writing to anyone', go: nobody } } : {}) });
  };

  return (
    <>
      {told ? <DoneLine title={told.title} detail={told.detail} onUndo={told.undo} also={told.also} /> : null}
      {card && !told ? (
        <Seen onSeen={card.asks ? () => asked(card) : undefined}>
          <Card>
            <Label>{card.label}</Label>
            <T kind="subheading">{card.title}</T>
            {card.detail ? (
              <T kind="small" soft>
                {card.detail}
              </T>
            ) : null}
            {card.happened ? (
              <>
                <Button title="Yes, it did" kind="plain" onPress={() => answer(card.happened as Note, true)} />
                <Button title="No, it didn’t" kind="plain" onPress={() => answer(card.happened as Note, false)} />
              </>
            ) : (
              <Button title={card.button} kind="plain" onPress={() => goTo({ pathname: card.to, params: card.params } as Parameters<typeof goTo>[0])} />
            )}
            {card.more || card.hide ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
                {card.more ? <Button title="Show me something else" kind="quiet" onPress={() => setSkipped(skipped + 1)} /> : null}
                {card.hide ? <Button title="Hide this" label={`Hide this: ${card.title}`} kind="quiet" onPress={() => hides(card.hide as Hide)} /> : null}
              </View>
            ) : null}
          </Card>
        </Seen>
      ) : null}
      {children}
      {wait || (!rows.length && !more.length) ? null : (
        <View style={{ gap: 10 }}>
          <Heading title="Ahead of me" />
          <Group>
            {shown.map(({ key, title, detail }, i) => (
              <Row key={key} icon={LOOKS[key].icon} tint={LOOKS[key].tint} title={title} detail={detail} onPress={() => goTo(LOOKS[key].to)} last={i === shown.length - 1 && (all || !more.length)} />
            ))}
            {!all && more.length ? <Row icon="plus" tint="plain" title="More to write down" detail={namesOf(more)} arrow={false} onPress={() => setAll(true)} last /> : null}
          </Group>
        </View>
      )}
    </>
  );
}

const BAR = 90; // what the tab bar covers at the bottom, at most

/** Tells when the end of what is in it has come into view: a card far down the page counts as shown only when I got there. */
function Seen({ onSeen, children }: { onSeen?: () => void; children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { height } = useWindowDimensions();
  useFocusEffect(
    useCallback(() => {
      if (!onSeen) return undefined;
      const look = setInterval(() => {
        ref.current?.measureInWindow((_x, y, _width, tall) => {
          if (tall > 0 && y + tall > 0 && y + tall <= height - BAR) onSeen();
        });
      }, 1000);
      return () => clearInterval(look);
    }, [onSeen, height]),
  );
  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}
