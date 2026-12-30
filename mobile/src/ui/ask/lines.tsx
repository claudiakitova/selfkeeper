// Lines of my life, as an answer shows them: each with its kind's icon and color, its date and its words (the kind is
// told by the icon and said to a screen reader, not written after the date). A line with a
// day opens that day, a line about a month opens the month (or year) it's from, and a line about a person opens that
// person's page. Under a "why" a message can have the next ones of its talk under it, in the same row.

import { type Href } from 'expo-router';
import { useContext, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { textOf, type Entry } from '../../core/ask.ts';
import { matchedIn, matchedWords } from '../../core/askedwords.ts';
import { when } from '../../core/dates.ts';
import { lineRu } from '../../core/linesru.ts';
import { goTo } from '../go';
import { Button, Group, Icon, IconTile, T, type IconName } from '../kit';
import { Text } from '../text';
import { useColors, type Hue } from '../theme';
import { About } from './about';
import { dateIn, fold, kindName, opens, replyWords, type Lang } from './say.ts';

/** Each kind of line with its icon and color, as months show them. */
export const LOOK: Record<string, [IconName, Hue]> = {
  'my note': ['note', 'note'],
  'my line': ['note', 'note'],
  'my answer': ['note', 'note'],
  'my words': ['person', 'people'],
  'their words': ['message', 'people'],
  diary: ['diary', 'note'],
  'Facebook post': ['post', 'post'],
  'Instagram post': ['post', 'post'],
  'X post': ['post', 'post'],
  'Instagram story': ['camera', 'post'],
  comment: ['post', 'post'],
  trip: ['trip', 'trip'],
  calendar: ['calendar', 'calendar'],
  day: ['calendar', 'calendar'], // what a day held, in a few words (core/theday.ts)
  LinkedIn: ['work', 'work'],
  'book read': ['book', 'book'],
  'Keep note': ['note', 'note'],
  'AI chat': ['ai', 'time'],
  chat: ['message', 'people'],
  person: ['person', 'people'],
  messages: ['message', 'people'],
  photos: ['photo', 'photo'],
  'location history': ['visited', 'place'],
  period: ['cycle', 'mood'],
  mood: ['mood', 'mood'],
  time: ['time', 'time'],
  searches: ['search', 'search'],
  music: ['music', 'music'],
  watched: ['watch', 'watch'],
  sleep: ['moon', 'time'],
  steps: ['visited', 'place'],
};

/** Lines on their own card, or `bare` inside a card that's already there. */
export function Lines({
  entries,
  numbered,
  big,
  bare,
  mark,
  sameDay,
  on,
  lang = 'en',
}: {
  entries: Entry[];
  numbered?: boolean;
  big?: boolean;
  bare?: boolean;
  /** the words that made each line come up stand out */
  mark?: boolean;
  /** all are from one day, which is said above them: each is headed by what it is ("Diary"), not by the day again */
  sameDay?: boolean;
  /** for each line, how its talk goes on (core/thatday.ts: withTalk) */
  on?: Entry[][];
  /** the question's language: the dates and kinds are said in it */
  lang?: Lang;
}) {
  const rows = entries.map((entry, i) => (
    <View key={`${entry.day}${entry.kind}${i}`} role="listitem">
      <Line entry={entry} n={numbered ? i + 1 : undefined} last={i === entries.length - 1} big={big} mark={mark} sameDay={sameDay} on={on?.[i]} lang={lang} />
    </View>
  ));
  // a list for a screen reader: it says how many lines there are
  const list = <View role="list">{rows}</View>;
  return bare ? list : <Group>{list}</Group>;
}

/** More lines that match, folded until asked for: long lists wait until they're wanted. */
export function More({ entries, lang = 'en' }: { entries: Entry[]; lang?: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button title={fold(lang, open, entries.length)} kind="quiet" onPress={() => setOpen(!open)} />
      {open ? <Lines entries={entries} lang={lang} /> : null}
    </>
  );
}

/** One line of a life: its kind's icon, the date and kind, and the words. It opens its day, month, year or person. */
function Line({ entry, n, last, big, mark, sameDay, on = [], lang }: { entry: Entry; n?: number; last?: boolean; big?: boolean; mark?: boolean; sameDay?: boolean; on?: Entry[]; lang: Lang }) {
  const c = useColors();
  const about = useContext(About);
  // a person's line is headed by their name, not by the day we first wrote; what I typed about myself has no day
  const cut = entry.kind === 'person' ? entry.text.indexOf(': ') : -1;
  const sums = cut > 0 ? entry.text.slice(cut + 2) : '';
  const day = sums ? entry.text.slice(0, cut) : entry.day ? dateIn(lang, when(entry.day)) : '';
  const words = sums ? sums[0].toUpperCase() + sums.slice(1) : textOf(lang === 'ru' ? { ...entry, text: lineRu(entry) } : entry, (at) => dateIn(lang, when(at)));
  // the day only where it is another one
  const next = on.map((one) => `${one.day === entry.day ? '' : `${dateIn(lang, when(one.day))}. `}${lang === 'ru' ? lineRu(one) : one.text}`);
  const kind = kindName(lang, entry.kind);
  const [icon, tint] = LOOK[entry.kind] ?? (/ post$/u.test(entry.kind) ? LOOK['X post'] : (['note', 'plain'] as const));
  const { path, hint } = opens(entry, lang);
  const [parts, same] = useMemo(() => (mark && about ? [matchedIn(about.question, words, about.life, about.marks), matchedWords(about.question, words, about.life, about.marks)] : [null, []]), [mark, about, words]);
  const over = sameDay ? kind[0].toUpperCase() + kind.slice(1) : day;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n ? `${n}. ` : ''}${day && !sameDay ? `${day}, ` : ''}${kind}. ${words}${same.length ? `${/[.!?…]\S?$/u.test(words) ? '' : '.'} ${replyWords(lang).sameWords(same)}` : ''}${next.map((one) => `. ${one}`).join('')}`}
      accessibilityHint={hint}
      onPress={() => goTo(path as Href)}
      style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <IconTile name={icon} tint={tint} size={30} />
      <View style={[styles.words, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        {n || over ? (
          <T kind="small">
            {n ? <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>{`[${n}]  `}</T> : null}
            <T kind="small" style={{ fontWeight: '600' }}>
              {over}
            </T>
          </T>
        ) : null}
        <T kind={big ? 'body' : 'small'} lines={big ? undefined : 4}>
          {parts
            ? parts.map((part, i) =>
                part.same ? (
                  <Text key={i} style={{ backgroundColor: c.mark, fontWeight: '600' }}>
                    {part.text}
                  </Text>
                ) : (
                  part.text
                ),
              )
            : words}
        </T>
        {next.length ? (
          <View style={[styles.on, { borderLeftColor: c.line }]}>
            {next.map((one, i) => (
              <T key={i} kind={big ? 'body' : 'small'} lines={big ? undefined : 4}>
                {one}
              </T>
            ))}
          </View>
        ) : null}
      </View>
      <View style={{ paddingTop: 14 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingLeft: 16, paddingRight: 16, paddingTop: 12 },
  words: { flex: 1, gap: 3, paddingBottom: 12 },
  on: { gap: 4, marginTop: 4, paddingLeft: 10, borderLeftWidth: 2 },
});
