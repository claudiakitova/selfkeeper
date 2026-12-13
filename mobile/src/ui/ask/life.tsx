// About my life: one question and what my life says. With the phone's own AI, the written answer and the numbered lines
// it comes from; without it, the closest line, what's also close, and the rest folded. After the newest answer, up to two
// questions to ask next, made only from the answer's own lines and only when my life has something for them.

import { StyleSheet, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { rank, type Answer, type Entry } from '../../core/ask.ts';
import { monthTitle } from '../../core/dates.ts';
import { casefold } from '../../core/text.ts';
import { Card, Chip, Label, T } from '../kit';
import { useColors } from '../theme';
import { Lines, More } from './lines';
import { Mine, Turn, Writing } from './thread';

/** A question and its answer, as the conversation keeps them. `result` is null until the search is done. */
export type Asked = { id: number; question: string; result: Answer | null; writing: boolean; failed: boolean };

const byDay = (a: Entry, b: Entry) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);

export function LifeTurn({ asked, next, ask }: { asked: Asked; next?: string[]; ask: (question: string) => void }) {
  const { result } = asked;
  return (
    <Turn>
      <Mine>{asked.question}</Mine>
      {result?.kind === 'nothing' ? (
        <Card>
          <T kind="subheading">Nothing in my life matches that yet</T>
          <T kind="small" soft>
            Try other words: a name, a place or a year.
          </T>
        </Card>
      ) : null}
      {asked.writing ? <Writing what="an answer" /> : null}
      {asked.failed ? (
        <T kind="small" soft>
          {`${MODEL_NAME} couldn’t write an answer this time. Here’s what matches.`}
        </T>
      ) : null}
      {/* a typo read as a word my life has: say which, so the lines below make sense */}
      {result?.meant?.length ? (
        <T kind="small" soft>
          {`Searched for ${result.meant.map(([typed, used]) => `“${used}” instead of “${typed}”`).join(', ')}.`}
        </T>
      ) : null}
      {/* I asked about a time with nothing in it: say so, so the closest lines aren't taken for that time */}
      {result && result.kind !== 'nothing' && result.outside ? (
        <Card tint="accent">
          <T kind="subheading">{`Nothing from ${result.outside}`}</T>
          <T kind="small">
            {result.latest
              ? `My life’s lines end in ${result.latest}. These are the latest.`
              : 'My life has nothing dated then. These are the closest in time.'}
          </T>
        </Card>
      ) : null}
      {/* counted from my own lines with no AI: the answer itself, above the lines it comes from */}
      {result && result.kind !== 'nothing' && result.summary ? (
        <>
          <Label>From my numbers</Label>
          <Card>
            <T kind="heading">{result.summary}</T>
          </Card>
        </>
      ) : null}
      {result?.kind === 'written' ? <Written text={result.text} sources={result.sources} all={result.records} /> : null}
      {result?.kind === 'unsure' || result?.kind === 'unchecked' ? (
        <T kind="small" soft>
          {result.kind === 'unsure'
            ? `${MODEL_NAME} found no answer in my life. These come closest:`
            : `${MODEL_NAME} wrote something my life doesn’t back up, so it isn’t shown. These come closest:`}
        </T>
      ) : null}
      {result?.kind === 'found' || result?.kind === 'unsure' || result?.kind === 'unchecked' ? (
        <Matches top={result.top} all={result.records} />
      ) : null}
      {next?.length ? (
        <View style={styles.chips}>
          {next.map((question) => (
            <Chip key={question} title={question} onPress={() => ask(question)} />
          ))}
        </View>
      ) : null}
    </Turn>
  );
}

/** The written answer, its numbers in the accent color, and the lines they point to on the same card. */
function Written({ text, sources, all }: { text: string; sources: Entry[]; all: Entry[] }) {
  const c = useColors();
  const rest = all.filter((entry) => !sources.includes(entry));
  return (
    <>
      {/* a plain card: the accent color reads well on it (4.5:1 and more), and less well on the tinted one */}
      <Card style={styles.answer}>
        <View style={styles.text}>
          <T>
            {text.split(/(\[\d+\])/).map((part, i) =>
              /^\[\d+\]$/.test(part) ? (
                <T key={i} kind="small" style={{ color: c.accent, fontWeight: '700' }}>
                  {part}
                </T>
              ) : (
                part
              ),
            )}
          </T>
          <T kind="tiny" soft>
            {`Written by ${MODEL_NAME} on this phone. Each number points to a line below.`}
          </T>
        </View>
        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }}>
          <Lines entries={sources} numbered bare />
        </View>
      </Card>
      {rest.length ? <More entries={rest} /> : null}
    </>
  );
}

/** The closest line, the next closest by date, and the rest folded, oldest first, as the computer lists them. */
function Matches({ top, all }: { top: Entry[]; all: Entry[] }) {
  const next = top.slice(1).sort(byDay);
  const rest = all.filter((entry) => !top.includes(entry));
  return (
    <>
      <Label>Best match</Label>
      <Lines entries={top.slice(0, 1)} big />
      {next.length ? (
        <>
          <Label>Other matches</Label>
          <Lines entries={next} />
        </>
      ) : null}
      {rest.length ? <More entries={rest} /> : null}
    </>
  );
}

/**
 * Up to two questions to ask next, from the first line the answer rests on: what else happened that month (or year),
 * then how I felt or who I talked to then. Each is offered only when my life has a line for it that this answer
 * didn't already show, and never the question just asked.
 */
export function followUps(found: Entry[], asked: Asked): string[] {
  const { result } = asked;
  if (!result || result.kind === 'nothing' || asked.writing) return [];
  const shown = result.kind === 'written' ? result.sources : result.top;
  const anchor = shown.find((entry) => /^\d{4}(-\d{2})?/.test(entry.day));
  if (!anchor) return [];
  const month = anchor.day.length >= 7 ? anchor.day.slice(0, 7) : null;
  const when = month ? monthTitle(month) : anchor.day.slice(0, 4);
  const inTime = (entry: Entry) => (month ? entry.day.startsWith(month) : entry.day.startsWith(when));
  const seen = new Set(result.kind === 'written' ? result.records : result.records.concat(result.top));
  const candidates: [string, (entry: Entry) => boolean][] = [
    [`What else happened in ${when}?`, (entry) => inTime(entry) && !seen.has(entry)],
    [`How did I feel in ${when}?`, (entry) => inTime(entry) && (entry.kind === 'mood' || entry.kind === 'diary')],
    [`Who did I talk to in ${when}?`, (entry) => inTime(entry) && (entry.kind === 'messages' || entry.kind === 'person')],
  ];
  const out: string[] = [];
  for (const [question, fits] of candidates) {
    if (out.length === 2) break;
    if (casefold(question) === casefold(asked.question)) continue;
    if (rank(found, question, 10).some(fits)) out.push(question);
  }
  return out;
}

const styles = StyleSheet.create({
  answer: { paddingHorizontal: 0, paddingVertical: 0, gap: 0, overflow: 'hidden' },
  text: { padding: 18, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
