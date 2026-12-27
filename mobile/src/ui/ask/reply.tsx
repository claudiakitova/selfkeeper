// What Ask says first, as core/lead.ts decides it: one short answer with where it's from and at most three lines, "I
// don't know yet" with a field when only I can tell, or, for a feeling or a name alone, one kind line and two plain
// choices. Everything else waits behind "See everything". The words around them are in the question's language.

import { type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import type { Entry } from '../../core/ask.ts';
import { helpWords } from '../../core/danger.ts';
import { when } from '../../core/dates.ts';
import { fromWords, type Page, type Quote, type Reply } from '../../core/lead.ts';
import { date } from '../../core/words.ts';
import { asksWhen, birthdayNote, noteFor } from '../../core/writedown.ts';
import { goTo } from '../go';
import { Button, Card, Group, Label, Row, T, useFieldWidth, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';
import { ForecastCard } from './forecast';
import { Lines } from './lines';
import { NotRight } from './notright';
import { lifeWords, replyWords, unbroken, type Lang } from './say.ts';

/** A question I can answer right here: the card's question, as core/questions.ts has it. */
export type Tell = { words: string; hint: string; askYear: boolean; /** keeps it, or says what is wrong with the year */ keep: (words: string, year: string) => string | null; again: () => void };

/** The page an answer opens, with the icon of its button. */
const PAGES: Record<Page, [Href, IconName]> = { someone: ['/someone', 'plus'], ahead: ['/ahead', 'calendar'], kept: ['/kept', 'lock'], more: ['/more', 'download'], settings: ['/settings', 'moon'], hard: ['/hard', 'heart'], well: ['/well', 'heart'], story: ['/story', 'book'], dread: ['/dread', 'lock'], wishes: ['/wishes', 'star'], waiting: ['/waiting', 'check'], move: ['/move', 'home'], wanted: ['/wanted', 'place'], told: ['/story', 'book'], comesup: ['/comesup', 'gear'], silence: ['/silence', 'message'], wrote: ['/wrote', 'note'], out: ['/out', 'trash'], letters: ['/letters', 'mail'] };
const pageOf = (open: Page, id?: string): Href => (open === 'told' && id ? { pathname: '/told/[story]', params: { story: id } } : PAGES[open][0]);

export function ReplyCard({ question, reply, lang, tell, ask }: { question: string; reply: Exclude<Reply, { kind: 'written' | 'help' }>; lang: Lang; tell?: Tell | null; ask: (question: string) => void }) {
  const { life, mine, notes, today } = useLife();
  const say = replyWords(lang);
  // once I've answered it myself, the card no longer says it doesn't know
  const [kept, setKept] = useState(false);
  // the same when I come back from a note I opened here and saved: there is one more than when I left
  const [left, setLeft] = useState<number | null>(null);
  const written = left !== null && notes.length > left;
  if (reply.kind === 'held') return <Held reply={reply} lang={lang} />;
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
          {kept || written ? null : (
            <>
              <T kind="heading" header>
                {say.unknown}
              </T>
              <T kind="small" soft>
                {reply.why}
              </T>
            </>
          )}
          {tell ? <TellField tell={tell} lang={lang} kept={kept} onKept={() => setKept(true)} /> : written ? <Kept lang={lang} again={() => ask(question)} /> : null}
          {reply.more ? <Button title={say.add} icon="download" kind="quiet" onPress={() => goTo('/more')} /> : null}
          {reply.plan ? <Button title={say.plan} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.plan } })} /> : null}
          {reply.begin ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { text: reply.begin } })} /> : null}
          {reply.noteOn ? <Button title={say.noteOn} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.noteOn } })} /> : null}
          {birthday ? <Button title={say.addBirthday(birthday)} icon="cake" kind="quiet" onPress={() => write({ title: birthday, date: today.slice(0, 4), birthday: '1' })} /> : null}
          {note ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => write({ title: note, asked: '1', ...(asksWhen(question) ? { when: '1' } : {}) })} /> : null}
        </Card>
        {!kept && !written && reply.rest.length ? <Near entries={reply.rest} lang={lang} /> : null}
      </>
    );
  }
  if (reply.forecast) {
    return (
      <>
        <ForecastCard forecast={reply.forecast} to={pageOf} />
        <NotRight question={question} reply={reply} lang={lang} kept={<Kept lang={lang} again={() => ask(question)} />} />
      </>
    );
  }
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
            {`${fromWords(reply.from, lang === 'ru')}${reply.fair ? `, ${reply.fair}` : ''}${reply.worded ? `. ${say.worded(MODEL_NAME)}` : ''}`}
          </T>
        )}
        {reply.lines.length ? (
          <View style={{ marginHorizontal: -16 }}>
            <Lines entries={reply.lines} bare lang={lang} />
          </View>
        ) : null}
        {reply.urgent ? <Button title={lifeWords(lang, MODEL_NAME).urgent} icon="phone" onPress={() => goTo('/help')} /> : null}
        {reply.see ? <See at={reply.see} lang={lang} /> : null}
        {reply.person ? <Button title={say.openTheirs(reply.person)} icon="person" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: reply.person! } })} /> : null}
        {reply.open ? <Button title={say.open[reply.open]} icon={PAGES[reply.open][1]} kind="quiet" onPress={() => goTo(pageOf(reply.open!, reply.openId))} /> : null}
        {reply.plan ? <Button title={say.plan} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: reply.plan, ...(reply.planned ? { title: reply.planned } : {}) } })} /> : null}
        {reply.day ? <Button title={say.openDay} icon="calendar" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day: reply.day! } })} /> : null}
      </Card>
      {tell ? (
        <Card>
          <T kind="subheading" header>
            {tell.words}
          </T>
          <TellField tell={tell} lang={lang} kept={kept} onKept={() => setKept(true)} />
        </Card>
      ) : null}
      {reply.from === 'app' ? null : <NotRight question={question} reply={reply} lang={lang} kept={<Kept lang={lang} again={() => ask(question)} />} />}
      {reply.rest.length || reply.full ? <Everything entries={reply.rest} full={reply.full} lang={lang} title={say.everything} /> : null}
    </>
  );
}

/** Opens the month or the year an answer told. */
export function See({ at, lang }: { at: string; lang: Lang }) {
  return <Button title={replyWords(lang).see(at)} icon="calendar" kind="quiet" onPress={() => goTo((at.length === 4 ? `/year/${at}` : `/month/${at}`) as Href)} />;
}

const NEAR = 2; // how many near lines show at once

/** Under "I don't know yet": the closest lines, said to be only that, two at first and the rest folded. */
function Near({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const say = replyWords(lang);
  const more = entries.slice(NEAR);
  return (
    <>
      <Label>{say.close}</Label>
      <Lines entries={entries.slice(0, NEAR)} lang={lang} />
      {more.length ? <Everything entries={more} lang={lang} title={say.more(more.length)} /> : null}
    </>
  );
}

/** "See everything": the counted sentence whole, when the answer said a part of it, and the other lines, folded. */
function Everything({ entries, full, lang, title }: { entries: Entry[]; full?: string; lang: Lang; title: string }) {
  const [open, setOpen] = useState(false);
  const say = replyWords(lang);
  return (
    <>
      <Button title={open ? say.fewer : title} kind="quiet" onPress={() => setOpen(!open)} />
      {open && full ? (
        <Card>
          <T kind="small">{full}</T>
        </Card>
      ) : null}
      {open && entries.length ? <Lines entries={entries} lang={lang} /> : null}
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
      {reply.write ? <Button title={say.writeDown} icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { title: reply.write } })} /> : null}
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
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});
