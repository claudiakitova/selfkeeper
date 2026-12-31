// About my life: one question and what my life says. With the phone's own AI, the written answer and the numbered lines
// it comes from; without it, one short answer in plain words (core/lead.ts: lead, drawn by reply.tsx), at most three
// lines it used, and "See everything" for the rest. After the newest answer, up to two
// questions to ask next (say.ts: followUps), made only from the answer's own lines and only when my life has something
// for them. The
// screen's own words (headers, notes, the questions to ask next) are in the question's language (say.ts).

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import type { Answer, Entry } from '../../core/ask.ts';
import type { Reply } from '../../core/lead.ts';
import type { UndatedSaid } from '../../core/undated.ts';
import { goTo } from '../go';
import { Button, Card, Chip, Group, Row, T } from '../kit';
import { useColors } from '../theme';
import { About, type AboutTurn } from './about';
import { Help } from './Help';
import { Lines, More } from './lines';
import { helpUnder } from './nearhelp.ts';
import { ReplyCard, See, type Tell } from './reply';
import { langOf, lifeWords, replyWords, type Lang } from './say.ts';
import { Mine, Turn, Writing } from './thread';

/** A question and its answer, as the conversation keeps them. `result` is null until the search is done. */
export type Asked = { id: number; question: string; /** with what it takes from the question before it */ meant?: string; result: Answer | null; reply?: Reply; undated?: UndatedSaid[]; writing: boolean; /** the phone's AI is choosing a line, not writing */ choosing?: boolean; failed: boolean };

export function LifeTurn({ asked, afterHelp, next, ask, tell, about, change }: { asked: Asked; /** help came up before it in this visit (nearhelp.ts) */ afterHelp?: boolean; next?: string[]; ask: (question: string) => void; /** what the cards need besides the reply */ about?: Omit<AboutTurn, 'question' | 'meant'> | null; /** puts the question back in the field: only under the last one, while the field is empty */ change?: (question: string) => void; tell?: (id: string, question: string) => Tell | null }) {
  const { reply } = asked;
  const { result } = asked;
  const lang = langOf(asked.question);
  const say = lifeWords(lang, MODEL_NAME);
  const undated = asked.undated ?? [];
  // a title or a count from the Date unknown list answers the question: no "I don't know yet" next to it
  const named = undated.some((one) => one.find);
  const known = undated.length > 0 && reply?.kind === 'unknown';
  const answered = reply?.kind === 'answer' || reply?.kind === 'unknown';
  const { question, meant = question } = asked;
  const its = useMemo(() => (about ? { ...about, question, meant } : null), [about, question, meant]);
  // "Is this it?" waits until the phone's AI is done looking for a better line: it would change under my finger
  const waits = asked.writing && reply?.kind === 'unknown' && !!reply.maybe;
  // words that may mean I'm in danger: how to reach a person now, and nothing else on the screen beside it
  if (reply?.kind === 'help') {
    return (
      <Turn>
        <Mine>{asked.question}</Mine>
        <View aria-live="polite">
          <Help lang={lang} hurt={Boolean(reply.hurt)} now={Boolean(reply.now)} />
        </View>
      </Turn>
    );
  }
  return (
    <Turn>
      <Mine>{asked.question}</Mine>
      {asked.writing ? <Writing text={asked.choosing ? replyWords(lang).choosing(MODEL_NAME) : say.writing} /> : null}
      {/* the answer is read out by a screen reader when it comes, and again when the phone's AI has written it */}
      <View aria-live="polite" style={styles.answerArea}>
        {/* the phone's AI didn't manage: said only when there is no first answer to show, or it stands above the answer like a fault of it */}
        {asked.failed && !answered ? (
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
        {/* I asked about a time with nothing in it: say so, so the closest lines aren't taken for that time, unless the answer says it itself */}
        {reply && 'otherTime' in reply && reply.otherTime ? null : result && result.kind !== 'nothing' && result.notice ? (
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
        {result?.kind === 'written' ? <Written text={result.text} sources={result.sources} all={result.records} lang={lang} note={say.written} /> : null}
        {result?.kind === 'written' && reply?.kind === 'answer' && reply.see ? <See at={reply.see} lang={lang} /> : null}
        {!answered && (result?.kind === 'unsure' || result?.kind === 'unchecked') ? (
          <T kind="small" soft>
            {result.kind === 'unsure' ? say.unsure : say.unchecked}
          </T>
        ) : null}
        {/* the first answer, as a person would give it (core/lead.ts) */}
        {result && named ? <NoDates items={undated} /> : null}
        {result && result.kind !== 'written' && reply && reply.kind !== 'written' && !known && !waits ? (
          <About value={its}>
            <ReplyCard question={asked.question} reply={reply} lang={lang} ask={ask} change={change && !asked.writing ? () => change(question) : undefined} tell={'tell' in reply && reply.tell ? (tell?.(reply.tell, asked.question) ?? null) : null} />
          </About>
        ) : null}
        {/* how many more there are comes after the count it adds to */}
        {result && undated.length && !named ? <NoDates items={undated} /> : null}
      </View>
      {helpUnder(asked, afterHelp) ? <Button title={say.urgent} icon="phone" kind="quiet" onPress={() => goTo('/help')} /> : null}
      {/* the questions to ask next come from the closest lines, which aren't shown beside a title or a count */}
      {next?.length && !known ? (
        <View style={styles.chips}>
          {next.map((question) => (
            <Chip key={question} title={question} onPress={() => ask(question)} />
          ))}
        </View>
      ) : null}
    </Turn>
  );
}

/** Shows and books without a date: each opens the Date unknown list at its title. */
function NoDates({ items }: { items: UndatedSaid[] }) {
  return (
    <Group>
      {items.map((one, i) => (
        <Row
          key={`${one.kind}${one.title}`}
          icon={one.kind === 'show' ? 'watch' : 'book'}
          tint={one.kind === 'show' ? 'watch' : 'book'}
          title={one.title}
          detail={one.detail}
          last={i === items.length - 1}
          onPress={() => goTo({ pathname: '/undated', params: one.find ? { find: one.find } : {} })}
        />
      ))}
    </Group>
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
                <T key={i} kind="small" style={{ color: c.accent, fontWeight: '600' }}>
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

const styles = StyleSheet.create({
  answer: { paddingHorizontal: 0, paddingVertical: 0, gap: 0, overflow: 'hidden' },
  text: { padding: 18, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answerArea: { gap: 10 },
});
