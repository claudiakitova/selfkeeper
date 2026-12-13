// About my life: one question and what my life says. With the phone's own AI, the written answer and the numbered lines
// it comes from; without it, the closest line, what's also close, and the rest folded. After the newest answer, up to two
// questions to ask next, made only from the answer's own lines and only when my life has something for them. The
// screen's own words (headers, notes, the questions to ask next) are in the question's language (say.ts).

import { StyleSheet, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { rank, type Answer, type Entry } from '../../core/ask.ts';
import { casefold } from '../../core/text.ts';
import { Card, Chip, Label, T } from '../kit';
import { useColors } from '../theme';
import { Lines, More } from './lines';
import { langOf, lifeWords, nextQuestions, type Lang } from './say.ts';
import { Mine, Turn, Writing } from './thread';

/** A question and its answer, as the conversation keeps them. `result` is null until the search is done. */
export type Asked = { id: number; question: string; result: Answer | null; writing: boolean; failed: boolean };

const byDay = (a: Entry, b: Entry) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);

export function LifeTurn({ asked, next, ask }: { asked: Asked; next?: string[]; ask: (question: string) => void }) {
  const { result } = asked;
  const lang = langOf(asked.question);
  const say = lifeWords(lang, MODEL_NAME);
  return (
    <Turn>
      <Mine>{asked.question}</Mine>
      {asked.writing ? <Writing text={say.writing} /> : null}
      {/* the answer is read out by a screen reader when it comes, and again when the phone's AI has written it */}
      <View aria-live="polite" style={styles.answerArea}>
        {result?.kind === 'nothing' ? (
          <Card>
            <T kind="subheading">{say.nothing}</T>
            <T kind="small" soft>
              {say.nothingHint}
            </T>
          </Card>
        ) : null}
        {asked.failed ? (
          <T kind="small" soft>
            {say.failed}
          </T>
        ) : null}
        {/* a typo read as a word my life has: say which, so the lines below make sense */}
        {result?.meant?.length ? (
          <T kind="small" soft>
            {say.meant(result.meant)}
          </T>
        ) : null}
        {/* I asked about a time with nothing in it: say so, so the closest lines aren't taken for that time */}
        {result && result.kind !== 'nothing' && result.notice ? (
          <Card tint="accent">
            <T kind="subheading">{result.notice.title}</T>
            <T kind="small">{result.notice.line}</T>
          </Card>
        ) : result && result.kind !== 'nothing' && result.outside ? (
          <Card tint="accent">
            <T kind="subheading">{say.outside(result.outside)}</T>
            <T kind="small">{result.latest ? say.ends(result.latest) : say.notThen}</T>
          </Card>
        ) : null}
        {/* counted from my own lines with no AI: the answer itself, above the lines it comes from */}
        {result && result.kind !== 'nothing' && result.summary ? (
          <>
            <Label>{say.numbers}</Label>
            <Card>
              <T kind="heading">{result.summary}</T>
            </Card>
          </>
        ) : null}
        {result?.kind === 'written' ? <Written text={result.text} sources={result.sources} all={result.records} lang={lang} note={say.written} /> : null}
        {result?.kind === 'unsure' || result?.kind === 'unchecked' ? (
          <T kind="small" soft>
            {result.kind === 'unsure' ? say.unsure : say.unchecked}
          </T>
        ) : null}
        {/* when the sentence says my data doesn't know, there are no lines to show under it */}
        {(result?.kind === 'found' || result?.kind === 'unsure' || result?.kind === 'unchecked') && result.top.length ? (
          <Matches top={result.top} all={result.records} lang={lang} best={say.best} others={say.others} inOrder={!!result.summary} />
        ) : null}
      </View>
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
function Written({ text, sources, all, lang, note }: { text: string; sources: Entry[]; all: Entry[]; lang: Lang; note: string }) {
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
            {note}
          </T>
        </View>
        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }}>
          <Lines entries={sources} numbered bare lang={lang} />
        </View>
      </Card>
      {rest.length ? <More entries={rest} lang={lang} /> : null}
    </>
  );
}

/** The closest line, the next closest by date, and the rest folded, oldest first, as the computer lists them. Under a
 * sentence from my numbers the lines keep the sentence's own order (`inOrder`): "least" lists the least first. */
function Matches({ top, all, lang, best, others, inOrder }: { top: Entry[]; all: Entry[]; lang: Lang; best: string; others: string; inOrder?: boolean }) {
  const next = inOrder ? top.slice(1) : top.slice(1).sort(byDay);
  const rest = all.filter((entry) => !top.includes(entry));
  return (
    <>
      <Label>{best}</Label>
      <Lines entries={top.slice(0, 1)} big lang={lang} />
      {next.length ? (
        <>
          <Label>{others}</Label>
          <Lines entries={next} lang={lang} />
        </>
      ) : null}
      {rest.length ? <More entries={rest} lang={lang} /> : null}
    </>
  );
}

/**
 * Up to two questions to ask next, in the question's language, from the first line the answer rests on: what else
 * happened that month (or year), then how I felt or who I talked to then. Each is offered only when my life has a line
 * for it that this answer didn't already show, and never the question just asked.
 */
export function followUps(found: Entry[], asked: Asked): string[] {
  const { result } = asked;
  if (!result || result.kind === 'nothing' || asked.writing) return [];
  const shown = result.kind === 'written' ? result.sources : result.top;
  const anchor = shown.find((entry) => /^\d{4}(-\d{2})?/.test(entry.day));
  if (!anchor) return [];
  const time = anchor.day.length >= 7 ? anchor.day.slice(0, 7) : anchor.day.slice(0, 4);
  const inTime = (entry: Entry) => entry.day.startsWith(time);
  const seen = new Set(result.kind === 'written' ? result.records : result.records.concat(result.top));
  const fit = {
    else: (entry: Entry) => inTime(entry) && !seen.has(entry),
    mood: (entry: Entry) => inTime(entry) && (entry.kind === 'mood' || entry.kind === 'diary'),
    people: (entry: Entry) => inTime(entry) && (entry.kind === 'messages' || entry.kind === 'person'),
  };
  const candidates = nextQuestions(langOf(asked.question), time).map(([question, about]): [string, (entry: Entry) => boolean] => [question, fit[about]]);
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
  answerArea: { gap: 10 },
});
