// A page about one person I wrote to, or one group chat, led by what I'd want to remember before I call them: the
// name, who they are to me in my own words (or a quiet way to say it right there), "Call Leo" once I typed a number, then
// a few sentences: the last thing we said and when, their birthday when my life says it, how we met when a note of mine
// says it. Then a button that helps me answer or write (never sent), the warmest things they wrote me, more of my replies
// to them, my own lines that name them, newest first (notes, posts, my lines about a day), and, folded, when we talked
// (the numbers, by year and our busiest months). Each exchange shows once. Low on the page, my quiet marks (one of my
// people, keep out of Today), the other names I call them, a second name in my chats, and last, apart, that they have
// died. Someone I said has died gets a quiet page: the line that says it in my words in place of the card, no call and no
// draft button; our last words, my replies and when we talked stay, folded. After I wrote that someone died the page asks
// whether to keep them with the people I remember. Parts with nothing in them aren't shown. People, Me, Today and a month's "Who I
// talked to" open it.
//
// Everything down to the draft button shows at once. Their warm words read all my replies to them, so they and my other
// replies come in together just after the page shows, kept per person so the second visit has them at once.
// Finding my notes that name them reads every line of my life, so it waits until the page is on screen; the notes and
// the fold then come in together below everything already shown. What every page needs once (all lines, all
// replies, all birthdays) is kept per life.

import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { records, type Entry } from '../../../../core/ask.ts';
import { isByHand, wordsAbout } from '../../../../core/byhand.ts';
import type { Life, Note } from '../../../../core/life.ts';
import type { FileLife } from '../../../../core/readers.ts';
import { modelStatus } from '../../../../../modules/on-device-model';
import { whoIsMeant } from '../../../../core/kin.ts';
import { chatName } from '../../../../core/me.ts';
import { myPeopleNow } from '../../../../core/mypeople.ts';
import {
  beforeCall,
  calledNames,
  dayLines,
  eachOnce,
  goneLine,
  goneWhen,
  howWeMet,
  isGone,
  keepTheirWords,
  outOfCare,
  numberFor,
  theirWordsKept,
  whenWeTalked,
  type Warm,
  warmOfGone,
} from '../../../../core/people.ts';
import {
  birthdayLine,
  birthdayFor,
  birthdaysFound,
  busiestMonths,
  busiestToShow,
  byYear,
  canDraft,
  draftButton,
  firstName,
  calledHere,
  lastReplies,
  mentions,
  repliesHeading,
  stacked as isStacked,
} from '../../../../core/person.ts';
import { myMessages } from '../../../../core/said.ts';
import { secret } from '../../../../core/secret.ts';
import { lostBy, wroteTheyDied } from '../../../../core/over.ts';
import { keptName } from '../../../../core/same.ts';
import { whereWeStopped } from '../../../../core/silence.ts';
import { endWith, personNamed } from '../../../../core/today.ts';
import { pairs, type Pair } from '../../../../core/twin.ts';
import { birthdayNote } from '../../../../core/writedown.ts';
import { DoneLine } from '../../../../ui/ahead/parts';
import { Lines } from '../../../../ui/ask/lines';
import { goTo } from '../../../../ui/go';
import { Avatar, Button, Card, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Fold } from '../../../../ui/me/parts';
import { MonthRows, Replies, SectionHeading, YearBars } from '../../../../ui/person';
import { AskGone, BeforeCallCard, Died, Marks, OtherNames, PhoneLine, QuietLink, TheirWords, WhoLine } from '../../../../ui/people/parts';
import { ChangeName, Combine, Combined } from '../../../../ui/people/same';
import { Text } from '../../../../ui/text';
import { mostTimes, type, useColors } from '../../../../ui/theme';

const FIRST = 5; // notes and posts shown before "Show more"
const STEP = 20; // how many more each tap shows
const WARM_FIRST = 3; // their warm words shown at first: a few, so each one is read
const WARM_STEP = 5;

// worked out once per life and kept while it lasts, so the second person's page opens without reading it all again
const allLines = new WeakMap<Life, { files: FileLife; notes: Note[]; lines: Entry[] }>();
const allPairs = new WeakMap<FileLife, Pair[]>();

function linesOf(life: Life, files: FileLife, notes: Note[]): Entry[] {
  const kept = allLines.get(life);
  if (kept && kept.files === files && kept.notes === notes) return kept.lines;
  const lines = records(files, life, notes, false);
  allLines.set(life, { files, notes, lines });
  return lines;
}

function keep<K extends object, V>(map: WeakMap<K, V>, key: K, make: () => V): V {
  if (!map.has(key)) map.set(key, make());
  return map.get(key) as V;
}

export default function PersonPage() {
  const { name: asked, words: wordsFirst, number: numberFirst } = useLocalSearchParams<{ name: string; words?: string; number?: string }>();
  const { life, files, ends, notes, mine, setMine, today } = useLife();
  // a name I joined to another one opens the page of the name I kept
  const name = asked ? keptName(mine, asked) : asked;
  const [shown, setShown] = useState(FIRST);
  const [takenOut, setTakenOut] = useState<{ first: string; words: [key: string, words: string][] } | null>(null); // someone I added by hand, with the way back
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = isStacked(width, fontScale);
  const listed = life?.people.find((p) => p.name === name);
  // called by the first name, or by the whole name when someone else in my chats has the same first name
  // and the other names my lines may use for them, as one string, so typing about someone else reads nothing again
  const also = life && listed ? calledNames(mine, listed, life.people).join('\n') : '';
  const person = useMemo(
    () => (life && listed ? { ...listed, short: calledHere(listed, life.people), also: also ? also.split('\n') : [] } : undefined),
    [life, listed, also],
  );
  const found = useMemo(() => keep(allPairs, files, () => pairs(files)), [files]);
  const replies = useMemo(() => (person ? lastReplies(found, person, mine, 200) : []), [found, person, mine]);
  // their warm words read all my replies to them (a long chat has thousands): worked out just after the page shows, kept
  // per person, so the second time they are there at once
  const keptWarm = person ? theirWordsKept(found, person.name) : undefined;
  const [laterWarm, setLaterWarm] = useState<{ who: string; warm: Warm[] } | null>(null);
  useEffect(() => {
    if (!person || theirWordsKept(found, person.name)) return;
    const handle = setTimeout(() => setLaterWarm({ who: person.name, warm: keepTheirWords(found, person) }), 0);
    return () => clearTimeout(handle);
  }, [found, person]);
  const [warmShown, setWarmShown] = useState(WARM_FIRST);
  const drafts = useMemo(() => (person ? canDraft(found, person) : false), [found, person]);
  // how far my chats go with them: WhatsApp gives one chat at a time, so theirs can end sooner than the rest
  const end = useMemo(() => (life && name ? endWith(life.people, ends)(name) : ''), [life, ends, name]);
  // from my calendar, notes, posts and my own chat replies; People works it out after it shows, so it is usually ready
  const birthday = useMemo(() => (life && person ? birthdayFor(person.name, birthdaysFound(life, myMessages(files)), whoIsMeant(life.people, mine, (name) => personNamed(life.people, name))) : undefined), [life, files, person, mine]);
  const years = useMemo(() => (person ? byYear(files.talk, person.name) : []), [files, person]);
  const months = useMemo(() => (person ? busiestToShow(busiestMonths(files.talk, person.name)) : []), [files, person]);
  // from my notes in the months only (a few hundred), so it's there as the page opens
  const final = useMemo(() => (person && !person.group ? (whereWeStopped({ files, mine }, person.name).at(-1) ?? null) : null), [files, mine, person]);
  // our last words are newer than my last answer: the card on top has them, and the answer stands with the others
  const newer = !!final && !!person && final.day >= person.last && (!replies[0] || replies[0].day < final.day);
  const met = useMemo(() => (life && person ? howWeMet(life, person, mine) : null), [life, person, mine]);

  const ofMine = useMemo(() => (life ? myPeopleNow(life, mine, today) : []), [life, mine, today]);
  // my lines about a day that name them are with my words, not my notes: few, so read at once
  const myDays = useMemo(() => (person ? mentions(dayLines(mine), person) : []), [mine, person]);
  // the button promises a draft only where the phone has its own AI
  const [writes, setWrites] = useState(false);
  useEffect(() => {
    let live = true;
    void modelStatus().then((status) => live && setWrites(status === 'ready'));
    return () => {
      live = false;
    };
  }, []);

  // my notes that name them, once the page is on screen; kept with whose they are, so another person's never show
  const [named, setNamed] = useState<{ who: string; entries: Entry[] } | null>(null);
  useEffect(() => {
    if (!life || !person) return;
    const handle = setTimeout(() => setNamed({ who: person.name, entries: mentions(linesOf(life, files, notes), person) }), 0);
    return () => clearTimeout(handle);
  }, [life, files, notes, person]);

  if (takenOut && !person) {
    return (
      <Screen padTop={false}>
        <DoneLine title={`${takenOut.first} is taken out`} detail="With what I wrote on this page. A birthday I kept stays among my dates." onUndo={() => (takenOut.words.forEach(([key, words]) => setMine(key, words)), setTakenOut(null))} />
        <Button title="Back to People" icon="people" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))} />
      </Screen>
    );
  }
  if (!life || !person) {
    return (
      <Screen padTop={false}>
        <Card style={{ gap: 10 }}>
          <T kind="subheading">{name ? `I can't find ${name} in my chats` : "I can't find this person in my chats"}</T>
          <T kind="small" soft>
            The chat may have been removed, or the link is wrong
          </T>
          <Button title="Back to People" icon="people" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))} />
        </Card>
      </Screen>
    );
  }

  const title = chatName(person);
  const first = firstName(person);
  const hand = isByHand(person); // no chat here: the page has only what I say on it
  const button = draftButton(person, end, writes);
  // newest first: the line I wrote yesterday is on top, not under twenty years of notes
  const ready =
    named?.who === person.name
      ? outOfCare([...named.entries, ...myDays], mine).filter(({ day, text }) => !secret(text) && (day <= today || !/birthday|рожден/iu.test(text))).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))
      : null;
  // someone who has died: the page goes quiet, no draft, no counts, no "last on" as if waiting
  const gone = isGone(mine, person.name);
  const more = ready ? Math.min(STEP, ready.length - shown) : 0;
  // their words and my answers come in together just after the page shows, below everything already there, so nothing
  // already shown moves
  const allWarm = keptWarm ?? (laterWarm?.who === person.name ? laterWarm.warm : null);
  // nothing from a year or a month I handle with care
  // someone who has died: their warm words only, no question of theirs and no answer of mine
  // big on the page, all else of ours in the fold under it
  const once = allWarm ? eachOnce(gone || newer ? null : (replies[0] ?? null), gone ? warmOfGone(outOfCare(allWarm, mine)) : outOfCare(allWarm, mine), gone && !newer ? replies.slice(1) : replies) : null;
  // I wrote that they died, and marked nothing yet: the page asks, and offers nothing to write
  const wrote = !gone && lostBy(mine, person.name) !== null ? wroteTheyDied(mine, person.name) : null;
  const warm = once?.warm;
  const talked = whenWeTalked(person, years, months, mine);

  // opened from the hard day, what they wrote to me comes first
  const theirs = warm?.length ? (
      <>
        <SectionHeading title={`${first}'s words to me`} />
        <TheirWords words={warm.slice(0, warmShown)} />
        {warm.length > warmShown ? (
          <Button title="Show more" kind="quiet" onPress={() => setWarmShown(warmShown + WARM_STEP)} />
        ) : null}
      </>
    ) : null;
  return (
    <Screen padTop={false}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: stacked ? 10 : 16 }}>
        <Avatar name={title} size={stacked ? 56 : 72} />
        <View style={{ flex: stacked ? undefined : 1, gap: 2 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={mostTimes('display')} style={[type.display, { color: c.ink }]}>
            {title}
          </Text>
          {person.group ? (
            <T kind="small" soft>
              A group chat
            </T>
          ) : null}
          {hand ? (
            <T kind="small" soft>
              No chat here, I added this name by hand
            </T>
          ) : null}
        </View>
      </View>
      {wordsFirst ? theirs : null}
      <View style={{ gap: 2 }}>
        <ChangeName key={`name:${person.name}`} life={life} person={person} />
        <Combine key={`combine:${person.name}`} life={life} person={person} />
        <Combined key={`joined:${person.name}`} person={person} byMe />
        <WhoLine key={person.name} person={person} named={ready} />
        {wrote ? null : <PhoneLine key={`phone:${person.name}`} person={person} startOpen={!!numberFirst} />}
      </View>
      {gone ? null : <AskGone key={`gone:${person.name}`} person={person} wrote={wrote} />}
      {gone ? (
        <T>{goneLine(person, goneWhen(mine, person.name))}</T>
      ) : (
        <BeforeCallCard card={beforeCall(person, replies[0] ?? null, met, final)} birthday={birthday ? birthdayLine(birthday) : null} add={wrote ? null : birthdayNote(person.name, life.people, mine)} />
      )}

      {drafts && !gone && !wrote ? (
        <View style={{ gap: 8 }}>
          <Button
            title={button.title}
            icon="message"
            // with a number, calling is the one thing this page asks for
            kind={numberFor(mine, person.name, files.phones) ? 'plain' : 'primary'}
            onPress={() => goTo({ pathname: '/ask', params: button.first ? { reply: person.name, first: '1' } : { reply: person.name } })}
          />
          <T kind="small" soft style={{ textAlign: 'center' }}>
            {button.line}
          </T>
        </View>
      ) : null}

      <Marks key={person.name} person={person} ofMine={ofMine} />

      {wordsFirst ? null : theirs}

      {gone ? (
        <Fold icon="message" tint="people" title="Our last words" detail="The last thing we wrote, and more of my replies">
          <BeforeCallCard card={beforeCall(person, replies[0] ?? null, met, final)} birthday={birthday ? birthdayLine(birthday) : null} />
          {once?.replies.length ? (
            <>
              <SectionHeading title={repliesHeading(person, false)} />
              <Replies found={once.replies} first={first} />
            </>
          ) : null}
        </Fold>
      ) : once?.replies.length ? (
        <>
          <SectionHeading title={repliesHeading(person, true)} />
          <Replies found={once.replies} first={first} />
        </>
      ) : null}

      {ready?.length ? (
        <>
          <SectionHeading title={`What I wrote that names ${first}`} />
          <Lines entries={ready.slice(0, shown)} />
          {more > 0 ? <Button title={`Show ${more} more`} kind="quiet" onPress={() => setShown(shown + STEP)} /> : null}
        </>
      ) : null}

      {ready && talked.fold ? (
        <Fold icon="calendar" tint="calendar" title="When we talked" detail={talked.detail}>
          <T soft>{talked.line}</T>
          <YearBars years={talked.years} />
          {talked.months.length ? (
            <>
              <SectionHeading title="The months we talked most" />
              <MonthRows months={talked.months} />
            </>
          ) : null}
        </Fold>
      ) : null}

      <View>
        <OtherNames key={`names:${person.name}`} person={person} />
        <Combined key={`same:${person.name}`} person={person} />
        {hand ? <QuietLink title={`Take ${first} out`} label={`Take out ${first}, whom I added by hand`} onPress={() => { const words = wordsAbout(mine, person.name); setTakenOut({ first, words }); words.forEach(([key]) => setMine(key, null)); }} /> : null}
        {files.people.has(person.name) ? <QuietLink title={person.group ? 'Take this chat out' : 'Take our chats out'} label={`Take out ${person.group ? 'this chat' : `my chats with ${first}`}`} onPress={() => goTo({ pathname: '/out', params: { chat: person.name } })} /> : null}
      </View>
      <Died key={`died:${person.name}`} person={person} />
    </Screen>
  );
}
