// What Ask says first, as core/lead.ts decides it: one short answer with where it's from and at most three lines, the lines that come
// closest, with no word that nothing says it (core/nearsaid.ts), "I don't know yet" with a field when only I can tell, or, for a feeling or a
// name alone, one kind line and two plain choices. Everything else waits behind "See everything". The words around them are in the question's
// language.
//
// An answer is said once: the line it quotes doesn't stand under it again, and neither does a count of messages. What else that day has waits
// behind "More from May 14, 2026" (core/thatday.ts). An answer that was taken back asks "Is this it?" (core/saidyes.ts). Where there is no
// answer, and only there, my question can go back into the field, to change a word of it.

import { type Href } from 'expo-router';
import { useContext, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import type { Entry } from '../../core/ask.ts';
import { helpWords } from '../../core/danger.ts';
import { when } from '../../core/dates.ts';
import { fromWords, type Page, type Quote, type Reply } from '../../core/lead.ts';
import { TOLD_ME } from '../../core/noanswer.ts';
import { seenToAsk } from '../../core/onlyasked.ts';
import { closest, notFound, overLines, saidOver, saidWithout, unsure } from '../../core/nearsaid.ts';
import { saidOf, type YesOrNo } from '../../core/saidyes.ts';
import { underAnswer, withTalk } from '../../core/thatday.ts';
import { date } from '../../core/words.ts';
import { asksWhen, birthdayNote, noteFor } from '../../core/writedown.ts';
import { goTo } from '../go';
import { asLine, Button, Card, Group, Label, Row, T, useFieldWidth, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';
import { About } from './about';
import { ForecastCard } from './forecast';
import { Lines } from './lines';
import { NotRight } from './notright';
import { dateIn, lifeWords, replyWords, unbroken, type Lang } from './say.ts';

/** A question I can answer right here: the card's question, as core/questions.ts has it. */
export type Tell = { words: string; hint: string; askYear: boolean; /** keeps it, or says what is wrong with the year */ keep: (words: string, year: string) => string | null; again: () => void };

/** The page an answer opens, with the icon of its button. */
const PAGES: Record<Page, [Href, IconName]> = { someone: ['/someone', 'plus'], ahead: ['/ahead', 'calendar'], kept: ['/kept', 'lock'], more: ['/more', 'download'], settings: ['/settings', 'moon'], hard: ['/hard', 'heart'], well: ['/well', 'heart'], story: ['/story', 'book'], dread: ['/dread', 'lock'], wishes: ['/wishes', 'star'], waiting: ['/waiting', 'check'], move: ['/move', 'home'], wanted: ['/wanted', 'place'], told: ['/story', 'book'], comesup: ['/comesup', 'gear'], silence: ['/silence', 'message'], wrote: ['/wrote', 'note'], out: ['/out', 'trash'], letters: ['/letters', 'mail'] };
const pageOf = (open: Page, id?: string): Href => (open === 'told' && id ? { pathname: '/told/[story]', params: { story: id } } : PAGES[open][0]);

export function ReplyCard({ question, reply, lang, tell, ask, change }: { question: string; reply: Exclude<Reply, { kind: 'written' | 'help' }>; lang: Lang; tell?: Tell | null; ask: (question: string) => void; /** puts the question back in the field */ change?: () => void }) {
  const { life, mine, notes, today } = useLife();
  const say = replyWords(lang);
  // once I've answered it myself, the card no longer says it doesn't know
  const [kept, setKept] = useState(false);
  // the same when I come back from a note I opened here and saved: there is one more than when I left
  const [left, setLeft] = useState<number | null>(null);
  const written = left !== null && notes.length > left;
  const about = useContext(About);
  const [isIt, setIsIt] = useState<YesOrNo | null>(null);
  const has = useMemo(() => (reply.kind === 'answer' ? underAnswer(question, reply, about?.life, about?.marks) : null), [question, reply, about]);
  // I said no to the line that was asked about: it isn't shown as close either
  const near = useMemo(() => (reply.kind === 'unknown' ? withTalk(about?.meant ?? question, reply.maybe ? reply.rest.slice(1) : reply.rest, about?.life, about?.marks, reply.maybe && reply.rest[0]) : []), [question, reply, about]);
  if (reply.kind === 'held') return <Held reply={reply} lang={lang} />;
  // nothing from the time I asked about, and the lines are of another: that is what is told, and it is sure
  const noneThen = reply.kind === 'unknown' && !!reply.otherTime && near.length > 0;
  const over = reply.kind === 'unknown' && !noneThen ? overLines(reply.why, near.length, lang === 'ru') : null;
  const notSure = reply.kind === 'unknown' && !noneThen ? unsure(reply.why, near.length, lang === 'ru') : null;
  const none = reply.kind === 'unknown' && !noneThen ? notFound(reply.why, lang === 'ru', question) : null;
  if (reply.kind === 'unknown' && reply.maybe?.answer.kind === 'answer' && isIt !== 'no') {
    const { answer, line } = reply.maybe;
    if (isIt === 'yes') return <ReplyCard question={question} reply={answer} lang={lang} ask={ask} />;
    const answered = (which: YesOrNo) => () => {
      setIsIt(which);
      about?.announce(which === 'yes' ? answer.say : saidOver(reply.why, near.length, lang === 'ru') ?? saidWithout(reply.why, lang === 'ru', question));
      about?.keep(question, about.meant, line, which);
    };
    return <IsThisIt line={reply.rest[0]} lang={lang} yes={answered('yes')} no={answered('no')} />;
  }
  if (reply.kind === 'unknown') {
    const birthday = reply.birthdayOf && !written ? birthdayNote(reply.birthdayOf, life?.people ?? [], mine) : null;
    const note = tell || written ? null : noteFor(question, reply); // a field for the answer is enough
    const write = (params: Record<string, string>) => {
      setLeft(notes.length);
      goTo({ pathname: '/note', params });
    };
    return (
      <>
        <Card>
          {kept || written ? null : over ? (
            <>
              <T kind="heading" header>
                {notSure ?? over}
              </T>
              {notSure ? (
                <T kind="small" soft>
                  {over}
                </T>
              ) : null}
              <Near its={near} bare lang={lang} />
            </>
          ) : (
            <>
              <T kind="heading" header>
                {noneThen ? reply.why.replace(/\.$/u, '') : (none?.title ?? say.unknown)}
              </T>
              {/* with a field for the answer right under it, there are no other words to try */}
              {noneThen || (none && tell) ? null : (
                <T kind="small" soft>
                  {none?.line ?? asLine(reply.why)}
                </T>
              )}
            </>
          )}
          {tell && (over || none) && !kept ? <T kind="subheading">{tell.words}</T> : null}
          {tell ? <TellField tell={tell} lang={lang} kept={kept} onKept={() => setKept(true)} /> : written ? <Kept lang={lang} again={() => ask(question)} /> : null}
          {reply.more ? <Button title={say.add} icon="download" kind="quiet" onPress={() => goTo('/more')} /> : null}
          {reply.plan ? <Button title={say.plan} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.plan } })} /> : null}
          {reply.begin ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { text: reply.begin } })} /> : null}
          {reply.noteOn ? <Button title={say.noteOn} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.noteOn } })} /> : null}
          {birthday ? <Button title={say.addBirthday(birthday)} icon="cake" kind="quiet" onPress={() => write({ title: birthday, date: today.slice(0, 4), birthday: '1' })} /> : null}
          {note ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => write({ title: note, asked: '1', ...(asksWhen(question) ? { when: '1' } : {}) })} /> : null}
          {change && !kept && !written ? <Button title={say.change[0]} label={say.change[1]} icon="message" kind="quiet" onPress={change} /> : null}
        </Card>
        {!kept && !written && !over && near.length ? (
          <>
            <Label>{closest(near.length, lang === 'ru')}</Label>
            <Near its={near} lang={lang} />
          </>
        ) : null}
      </>
    );
  }
  if (reply.forecast) {
    return (
      <>
        <ForecastCard forecast={reply.forecast} to={pageOf} />
        <NotRight question={question} reply={reply} lang={lang} ask={ask} kept={<Kept lang={lang} again={() => ask(question)} />} />
      </>
    );
  }
  const { line, lines, that, rest } = has as NonNullable<typeof has>;
  const yes = line && about && saidOf(mine, about.meant, line) === 'yes' ? { meant: about.meant, line } : null;
  // the page of its day or its month, when nothing else on the card opens it
  const openIt = line && !that.length && !lines.includes(line) && !reply.day && !reply.see && !line.timeless ? line.day : '';
  // about Selfkeeper itself, or a story of a few sentences: the first large, the rest as text
  const [first, more] = reply.from === 'app' || reply.apart ? (/^(.+?[.!?])\s+(.+)$/su.exec(reply.say)?.slice(1) ?? [reply.say, '']) : [reply.say, ''];
  return (
    <>
      <Card>
        <T kind="heading" header>
          {unbroken(first)}
        </T>
        {more ? <T>{more}</T> : null}
        {reply.from === 'app' ? null : (
          <T kind="small" soft>
            {`${fromWords(reply.from, lang === 'ru')}${reply.fair ? `, ${reply.fair}` : ''}${reply.worded ? `. ${say.worded(MODEL_NAME)}` : reply.chosen ? `. ${say.chosen(MODEL_NAME)}` : ''}`}
          </T>
        )}
        {lines.length ? (
          <View style={{ marginHorizontal: -16 }}>
            <Lines entries={lines} bare mark lang={lang} />
          </View>
        ) : null}
        {line && that.length ? <ThatDay day={line.day} entries={that} lang={lang} /> : null}
        {reply.urgent ? <Button title={lifeWords(lang, MODEL_NAME).urgent} icon="phone" onPress={() => goTo('/help')} /> : null}
        {reply.see ? <See at={reply.see} lang={lang} /> : null}
        {reply.person ? <Button title={say.openTheirs(reply.person)} icon="person" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: reply.person! } })} /> : null}
        {reply.open ? <Button title={say.open[reply.open]} icon={PAGES[reply.open][1]} kind="quiet" onPress={() => goTo(pageOf(reply.open!, reply.openId))} /> : null}
        {reply.plan ? <Button title={say.plan} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.plan, ...(reply.planned ? { title: reply.planned } : {}) } })} /> : null}
        {openIt.length === 10 ? <Button title={say.openDay} icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day: openIt } })} /> : openIt ? <See at={openIt} lang={lang} /> : null}
        {reply.day && !that.length ? <Button title={say.openDay} icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day: reply.day! } })} /> : null}
      </Card>
      {tell ? (
        <Card>
          <T kind="subheading" header>
            {tell.words}
          </T>
          <TellField tell={tell} lang={lang} kept={kept} onKept={() => setKept(true)} />
        </Card>
      ) : null}
      {reply.from === 'app' ? null : <NotRight question={question} reply={reply} lang={lang} yes={yes} ask={ask} kept={<Kept lang={lang} again={() => ask(question)} />} />}
      {rest.length || reply.full ? <Everything entries={rest} full={reply.full} mark lang={lang} title={say.everything} /> : null}
    </>
  );
}

/** Opens the month or the year an answer told. */
export function See({ at, lang }: { at: string; lang: Lang }) {
  return <Button title={replyWords(lang).see(at)} icon="calendar" kind="quiet" onPress={() => goTo((at.length === 4 ? `/year/${at}` : `/month/${at}`) as Href)} />;
}

const NEAR = 3; // how many near lines show at once: all that core/bestthree.ts leaves, for the last one can be the answer

/** "Is this it?" over the line of an answer that was taken back. The two buttons weigh the same: nothing pushes to a yes. */
function IsThisIt({ line, lang, yes, no }: { line: Entry; lang: Lang; yes: () => void; no: () => void }) {
  const say = replyWords(lang);
  const about = useContext(About);
  const on = useMemo(() => withTalk(about?.meant ?? '', [line], about?.life, about?.marks).map((one) => one.on), [line, about]);
  return (
    <Card>
      <T kind="heading" header>
        {say.isIt}
      </T>
      <View style={{ marginHorizontal: -16 }}>
        <Lines entries={[line]} on={on} bare big lang={lang} />
      </View>
      <View style={styles.two}>
        {([[say.yes, yes], [say.no, no]] as const).map(([[title, label], onPress]) => (
          <View key={title} style={styles.half}>
            <Button title={title} label={label} kind="outline" onPress={onPress} />
          </View>
        ))}
      </View>
    </Card>
  );
}

/** What else is from the day of the line: closed until I ask, for a day can hold more than I came for. Then the way to the whole day. */
function ThatDay({ day, entries, lang }: { day: string; entries: Entry[]; lang: Lang }) {
  const say = replyWords(lang);
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* the same words when it is open, for the lines under it don't say their day */}
      <Button title={say.thatDay(dateIn(lang, when(day)))} icon="calendar" kind="quiet" open={open} onPress={() => setOpen(!open)} />
      {open ? (
        <>
          <View style={{ marginHorizontal: -16 }}>
            <Lines entries={entries} bare sameDay lang={lang} />
          </View>
          <Button title={say.openDay} icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day } })} />
        </>
      ) : null}
    </>
  );
}

type WithTalk = ReturnType<typeof withTalk>;
const listed = (its: WithTalk) => ({ entries: its.map(({ line }) => line), on: its.map(({ on }) => on) });

/** The closest lines, three at first and the rest folded. The words they came up for stand out. `bare`: on the card that is already there. */
function Near({ its, bare, lang }: { its: WithTalk; bare?: boolean; lang: Lang }) {
  const more = its.slice(NEAR);
  return (
    <>
      <View style={bare ? { marginHorizontal: -16 } : undefined}>
        <Lines {...listed(its.slice(0, NEAR))} mark bare={bare} lang={lang} />
      </View>
      {more.length ? <Everything {...listed(more)} mark bare={bare} lang={lang} title={replyWords(lang).more(more.length)} /> : null}
    </>
  );
}

/** "See everything": the counted sentence whole, when the answer said a part of it, and the other lines, folded. */
function Everything({ entries, on, full, mark, bare, lang, title }: { entries: Entry[]; on?: Entry[][]; full?: string; mark?: boolean; bare?: boolean; lang: Lang; title: string }) {
  const [open, setOpen] = useState(false);
  const say = replyWords(lang);
  return (
    <>
      <Button title={open ? say.fewer : title} kind="quiet" open={open} onPress={() => setOpen(!open)} />
      {open && full ? (
        <Card>
          <T kind="small">{full}</T>
        </Card>
      ) : null}
      {open && entries.length ? (
        <View style={bare ? { marginHorizontal: -16 } : undefined}>
          <Lines entries={entries} on={on} mark={mark} bare={bare} lang={lang} />
        </View>
      ) : null}
    </>
  );
}

/** What I told is kept, and the question can be asked again. */
function Kept({ lang, again }: { lang: Lang; again: () => void }) {
  const say = replyWords(lang);
  return (
    <View style={{ gap: 6 }}>
      <T kind="subheading">{say.kept}</T>
      <Button title={say.again} kind="plain" onPress={again} />
    </View>
  );
}

/** A field for what only I can tell: kept where the question card keeps its answers, so Ask answers it next time. */
function TellField({ tell, lang, kept, onKept }: { tell: Tell; lang: Lang; kept: boolean; onKept: () => void }) {
  const c = useColors();
  const wide = useFieldWidth(160);
  const say = replyWords(lang);
  const [words, setWords] = useState('');
  const [year, setYear] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);
  const field = [styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }];
  if (kept) return <Kept lang={lang} again={tell.again} />;
  const ready = words.trim().length > 0;
  const keep = () => {
    if (!ready) return;
    const problem = tell.keep(words, year);
    setWrong(problem);
    if (!problem) onKept();
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        style={field}
        value={words}
        onChangeText={setWords}
        placeholder={tell.hint}
        placeholderTextColor={c.soft}
        returnKeyType="done"
        onSubmitEditing={keep}
        accessibilityLabel={tell.words}
      />
      {tell.askYear ? (
        <TextInput
          style={[field, wide]}
          value={year}
          onChangeText={(v) => {
            setYear(v.replace(/\D/g, '').slice(0, 4));
            setWrong(null);
          }}
          keyboardType="number-pad"
          placeholder={say.year}
          placeholderTextColor={c.soft}
          accessibilityLabel={say.yearLabel}
        />
      ) : null}
      {wrong ? <T kind="small">{wrong}</T> : null}
      <Button title={say.save} onPress={keep} disabled={!ready} />
      <T kind="small" soft>
        {say.nextTime}
      </T>
    </View>
  );
}

/** A kind line, a note of mine, and two plain choices. No numbers. */
function Held({ reply, lang }: { reply: Extract<Reply, { kind: 'held' }>; lang: Lang }) {
  const say = replyWords(lang);
  const [open, setOpen] = useState(Boolean(reply.open));
  // words that can be seen to ask are no note alone: the page asks for what goes under them, but never under a feeling
  const plainlyTold = Object.values(TOLD_ME).includes(reply.say ?? '');
  // two buttons alone are a cold answer to "will I ever be happy": a few words go first when nothing of mine does
  const bare = !reply.past && !reply.say && !reply.quote && !reply.note && !reply.person && !reply.who && !reply.write && !reply.open && !reply.silent;
  return (
    <>
      {reply.past ? (
        <Card>
          <T kind="heading">{reply.past}</T>
        </Card>
      ) : null}
      {reply.say ? (
        <Card>
          <T kind="heading">{reply.say}</T>
        </Card>
      ) : null}
      {bare ? (
        <Card>
          <T kind="subheading">{reply.urgent ? helpWords(lang === 'ru').alone : say.heavy}</T>
        </Card>
      ) : null}
      {reply.quote ? <QuoteCard quote={reply.quote} lang={lang} /> : null}
      {reply.person ? <Button title={say.openTheirs(reply.person)} icon="person" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: reply.person! } })} /> : null}
      {reply.write ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { title: reply.write, ...(plainlyTold && seenToAsk(reply.write!) ? { asked: '1' } : {}) } })} /> : null}
      {reply.note ? (
        <Card>
          <Label>{say.myNote}</Label>
          <T kind="subheading">{reply.note}</T>
        </Card>
      ) : null}
      {reply.open || reply.say ? null : <Button title={say.good} icon="heart" onPress={() => goTo('/good' as Href)} />}
      {reply.silent ? (
        <Group>
          <Row title={reply.silent.title} detail={reply.silent.detail} icon="message" tint="people" last onPress={() => goTo({ pathname: '/silence', params: { name: reply.silent!.name } })} />
        </Group>
      ) : null}
      {reply.writeTo.length ? (
        <>
          {reply.open ? null : <Button title={say.writeTo} kind="plain" icon="message" onPress={() => setOpen(!open)} />}
          {open ? (
            <Group>
              {reply.writeTo.map((name, i) => (
                <Row
                  key={name}
                  title={name}
                  detail={say.opens(name)}
                  icon="person"
                  tint="people"
                  last={i === reply.writeTo.length - 1}
                  onPress={() => goTo(`/person/${encodeURIComponent(name)}` as Href)}
                />
              ))}
            </Group>
          ) : null}
        </>
      ) : null}
    </>
  );
}

function QuoteCard({ quote, lang }: { quote: Quote; lang: Lang }) {
  const say = replyWords(lang);
  const on = lang === 'ru' ? date(when(quote.day)) : when(quote.day);
  const day = quote.answered ? say.answeredOn(on) : on;
  return (
    <Card>
      <Label>{say.wroteMe(quote.who)}</Label>
      <T kind="heading">{lang === 'ru' ? `«${quote.said}»` : `“${quote.said}”`}</T>
      <T kind="small" soft>
        {day}
      </T>
    </Card>
  );
}

const styles = StyleSheet.create({
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexGrow: 1, flexBasis: 130 },
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});
