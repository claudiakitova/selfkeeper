// Ask: one conversation with my digital self, one field. A question about my life in my own words gets what my life
// says, with the lines it comes from (Ask in src/core/ask.ts, the same as Selfkeeper on a computer). One more thing can
// be done from the same field, Draft my reply to a message: I paste what someone sent me and can say who wrote it, and
// my twin drafts my reply the way I'd write it, from the replies I wrote in my chats (src/core/twin.ts); it lands in
// the same thread. Where the phone has its own AI (Apple Intelligence, or Gemini Nano on Android) it writes the
// draft on the phone, and for a question it only chooses which of the nearest lines answers (src/core/choose.ts); on any
// phone the lines and the replies I really wrote show. Where the phone can turn speech into text on the
// phone, the microphone takes a question (src/data/speech.ts). The thread stays while the screen is open, and
// goes with it; a question about somebody who hurts or watches me goes when I leave the app (src/core/leaving.ts).
// Kept are only my yes or no to "Is this it?" (src/core/saidyes.ts) and what I write down.
//
// Links: /ask, /ask?q=<question> asks at once, /ask?listen=1 starts the microphone, /ask?reply=<person, or nothing>
// opens Draft my reply to a message, and with &say=<message> drafts at once. /ask?reply=<person>&first=1 is for writing
// first, when they didn't write (Get back in touch): how I wrote to them last, and a first message where the phone has
// its own AI (ui/ask/first.tsx); what they answer can then be pasted as a reply.

import { Stack, useLocalSearchParams, useNavigation } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Keyboard, Platform, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MODEL_NAME, modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../../../modules/on-device-model';
import { hasSmallModel } from '../../../../modules/small-model';
import { examples, goneSaid, type Entry } from '../../../core/ask.ts';
import { guessingDay } from '../../../core/ahead.ts';
import { firstAnswer, lifeToAsk } from '../../../core/asked.ts';
import { notTold } from '../../../core/leans.ts';
import { check, choose, mayCheck, mayChoose, underASigh } from '../../../core/choose.ts';
import { lineOf, nearParts } from '../../../core/holds.ts';
import { asksForgotten, type Told } from '../../../core/known.ts';
import { afterGuess, futureQuestion, futureQuestions } from '../../../core/future.ts';
import { lively } from '../../../core/lively.ts';
import { myName } from '../../../core/me.ts';
import { marksOf } from '../../../core/mywords.ts';
import { onlyTold } from '../../../core/asking.ts';
import { itAsks } from '../../../core/itasks.ts';
import { danger, helpWords, tells } from '../../../core/danger.ts';
import type { LeadLife, Reply } from '../../../core/lead.ts';
import { stays, whatGoes } from '../../../core/leaving.ts';
import { toAnswerSomeone } from '../../../core/noanswer.ts';
import { readAhead } from '../../../core/readahead.ts';
import { isIt, orIsIt, saidOf, withoutIsIt, withoutMyNo, type YesOrNo } from '../../../core/saidyes.ts';
import { SAMPLE_PERSON, sampleWaiting } from '../../../core/sample.ts';
import { toTryInRussian } from '../../../core/theapp.ts';
import { askKey, askLife, landing, questionById, yearProblem } from '../../../core/questions.ts';
import { count, localDay, when } from '../../../core/dates.ts';
import { saidOver, saidWithout } from '../../../core/nearsaid.ts';
import { linesFor, pairsFor } from '../../../core/drafting.ts';
import { calledNames, isGone } from '../../../core/people.ts';
import { draft, first, pairs, type First, type Turn } from '../../../core/twin.ts';
import { typedPrint } from '../../../core/typed.ts';
import { undatedFor, undatedLine } from '../../../core/undated.ts';
import { checkSmall } from '../../../data/smallmodel';
import { openRules } from '../../../ui/ahead/rules.ts';
import { useSlowly } from '../../../ui/ahead/slowly.ts';
import { AboveKeyboard } from '../../../ui/ask/above';
import { boxWords, messagesToTry, whoCanWrite } from '../../../ui/ask/box.ts';
import { android } from '../../../ui/device';
import { Composer, DraftBar } from '../../../ui/ask/composer';
import { WriteFirst } from '../../../ui/ask/first';
import { useFront, useKeyboard, useMic } from '../../../ui/ask/hooks';
import { LifeTurn, type Asked } from '../../../ui/ask/life';
import { helpSince } from '../../../ui/ask/nearhelp.ts';
import { dateIn, followUps, langOf, lifeWords, replyWords, tellWords, twinWords, type Lang } from '../../../ui/ask/say.ts';
import { Thread } from '../../../ui/ask/thread';
import { useHideTabBar } from '../../../ui/tabs';
import { TwinTurn, type Said } from '../../../ui/ask/twin';
import { FIRST_PAGE, LIFE_WORDS, TWIN_WORDS, UNHEARD, UNHEARD_RU } from '../../../ui/ask/words';
import { goTo } from '../../../ui/go';
import { Button, Chip, Label, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import type { Tell } from '../../../ui/ask/reply';
import { sharedRecords } from '../../../ui/records';
import { useLargeText } from '../../../ui/me/parts';
import { ModelLine } from '../../../ui/model';
import { Loading } from '../../../ui/start';

// after a question or a message: in a browser the focus stays in the box, for the next one; on a phone the keyboard
// goes down, so the answer has the room
const settle = (field: TextInputInstance | null) => (Platform.OS === 'web' ? field?.focus() : Keyboard.dismiss());

// a new answer is read out: the answer's area is a live region (aria-live) in a browser and on Android; an iPhone's
// screen reader needs to be told
const announce = (text: string | undefined) => {
  if (Platform.OS === 'ios' && text) AccessibilityInfo.announceForAccessibility(text);
};

/** What a screen reader says when the first answer comes. */
function spoken(reply: Reply | undefined, lang: Lang, question: string): string | undefined {
  if (!reply || reply.kind === 'written') return undefined;
  if (reply.kind === 'answer') return reply.say;
  if (reply.kind === 'unknown') {
    const over = reply.maybe ? replyWords(lang).isIt : reply.otherTime ? null : saidOver(reply.why, reply.rest.length, lang === 'ru');
    return over ? `${over} ${dateIn(lang, when(reply.rest[0].day))}. ${reply.rest[0].text}` : saidWithout(reply.why, lang === 'ru', question);
  }
  if (reply.kind === 'help') return undefined; // said by the screen, in the question's language
  const kind = reply.quote ? `${reply.quote.who}: ${reply.quote.said}` : (reply.note ?? undefined);
  return [reply.past, kind].filter(Boolean).join(' ') || undefined;
}

const NONE: Entry[] = [];
/** What I was told when I asked for something I forgot, while the app is open: it begins somewhere else each time. */
const TOLD: Told = { from: Math.random(), lines: new Set() };

/** A link that comes while Ask is open begins afresh with what it asks, as a question from any other page does. */
export default function Ask() {
  return <AskPage key={JSON.stringify(useLocalSearchParams())} />;
}

function AskPage() {
  const given = useLocalSearchParams<{ q?: string; listen?: string; reply?: string; say?: string; first?: string }>();
  const { life, files, ends, notes, photos, source, me, myNameTyped, mine: allMine, setMine, saveNote, opens, homes, towns, phone, saved, typed } = useLife();
  const events = source === 'sample' ? undefined : phone.ahead; // what is still to come in my calendar
  const waiting = phone.waiting; // the reminders on my phone that wait without a day
  const insets = useSafeAreaInsets();
  useHideTabBar(); // the field at the bottom takes the tab bar's place

  // what I typed, without my yeses and nos to "Is this it?": they are looked up on their own, and one more of them changes nothing else (core/saidyes.ts)
  const mine = useMemo(() => withoutIsIt(allMine), [allMine]);
  // my marks: who has died or is kept out of Today, and the times I handle with care (core/ask.ts: Marks)
  const marks = useMemo(() => marksOf(mine), [mine]);
  // someone who has died is never written to: a link to draft a reply to them, or to write to them first, opens Ask
  const gone = given.reply ? goneSaid(marks, given.reply) : null;
  const params = gone ? { ...given, reply: undefined, first: undefined, say: undefined } : given;

  // ---------- what there is to ask, and to answer from ----------
  const asks = useMemo(() => askLife(life), [life]);
  const [today] = useState(() => localDay(Date.now())); // the day the screen opened
  const replies = useMemo(() => pairs(files), [files]);
  // everything the first answer needs: the lines, what I typed, today, the people and their words to me (core/asked.ts)
  const leadLife = useMemo<LeadLife | null>(() => {
    if (!life) return null;
    const name = source === 'sample' ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
    return { ...lifeToAsk({ life, files, notes, mine, today, name, records: sharedRecords(files, life, notes), pairs: replies, guessFrom: guessingDay(today, source === 'sample', life.people), ends, homes, events, reminders: source === 'sample' ? sampleWaiting(today) : waiting, towns, sample: source === 'sample', placeOf: (id) => photos.get(id)?.place }), told: TOLD, android };
  }, [life, files, ends, notes, photos, mine, homes, events, waiting, towns, today, replies, source, me, myNameTyped]);
  const found = leadLife?.found ?? NONE;
  // so the first question doesn't wait for it: the rules are opened, then my lines are read
  useSlowly(leadLife ? found : null, `read ahead ${today}`, function* () {
    yield* openRules();
    return yield* readAhead(leadLife as LeadLife);
  });
  const tries = useMemo(
    () => {
      if (!life) return [];
      const ahead = leadLife?.toCome ? futureQuestion(leadLife.toCome(), opens) : null; // one about what comes next
      return [...examples(life, source === 'sample' ? 'When did I meet Leo?' : undefined, found, marks, today), ...(ahead ? [ahead] : [])];
    },
    [life, source, found, marks, leadLife, opens, today],
  );
  // my replies are already here, as what I answered before: the lines of my life come without the chat lines
  const lines = useMemo(() => (life ? sharedRecords(files, life, notes, false) : []), [life, files, notes]);
  // what a draft for one person is made from: nothing of someone who has died or is kept out of Today, and nothing from a
  // time in care (core/drafting.ts)
  const linesOf = useCallback(
    (who: string | null) => {
      const all = life?.people ?? [];
      return linesFor(lines, who, marks, (name) => {
        const one = all.find((person) => person.name === name);
        return one ? calledNames(mine, one, all) : [];
      });
    },
    [lines, life, marks, mine],
  );
  // who a message can be from, and messages I got to try: never someone who has died or that I keep out of Today
  const people = useMemo(() => whoCanWrite(replies, marks, mine), [replies, marks, mine]);
  const received = useMemo(() => messagesToTry(replies, marks, mine), [replies, marks, mine]);

  // ---------- the conversation: questions and drafted replies in one thread, in the order they came ----------
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<Asked[]>([]);
  const [said, setSaid] = useState<Said[]>([]);
  const [drafting, setDrafting] = useState(params.reply !== undefined);
  const [person, setPerson] = useState<string | null>(params.reply || null);
  const [status, setStatus] = useState<ModelStatus>('none');
  // with someone chosen, only what they really wrote: an example never puts words in another person's mouth
  const messages = (person ? received.filter((one) => one.person === person) : received).slice(0, 3);
  const next = useRef(1);
  const before = useRef<string | undefined>(undefined); // the last question, for "there" and "her" in the next one
  useEffect(() => {
    before.current = asked.findLast((one) => one.meant !== undefined)?.meant; // so it goes with its question
  }, [asked]);
  const fromLink = useRef(false);
  const keyboard = useKeyboard();
  const large = useLargeText();
  const field = useRef<TextInputInstance>(null);

  // ---------- writing first: they didn't write, so how I wrote to them last ----------
  const writeFirst = params.first === '1' && !!params.reply;
  const [opening, setOpening] = useState<First | null>(null);
  const [openingWriting, setOpeningWriting] = useState(false);
  const [openingFailed, setOpeningFailed] = useState(false);
  useEffect(() => {
    if (writeFirst && params.reply) first(pairsFor(replies, params.reply, marks), params.reply).then(setOpening);
  }, [writeFirst, params.reply, replies, marks]);
  const writeOpening = async () => {
    if (!params.reply) return;
    setOpeningWriting(true);
    setOpeningFailed(false);
    try {
      setOpening(await first(pairsFor(replies, params.reply, marks), params.reply, writeOnPhone, PHONE_CHARS));
    } catch {
      setOpeningFailed(true);
    }
    setOpeningWriting(false);
  };

  useEffect(() => {
    modelStatus().then(setStatus);
  }, []);

  const ask = useCallback(
    async (given: string) => {
      const question = given.trim();
      if (!question) return;
      settle(field.current);
      const id = next.current++;
      const show = (change: Partial<Asked>) => setAsked((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
      setAsked((all) => [...all, { id, question, result: null, writing: false, failed: false }]);
      setText('');
      if (!leadLife) return;
      // the names I call people by are read as my chats have them («дед» is Grandpa); the question shows as I typed it
      const at: LeadLife = { ...leadLife, saved: () => ({ on: saved?.on ?? null, fresh: saved?.print !== typedPrint(typed) }) };
      const answered = await firstAnswer(question, at, before.current).catch(() => null);
      if (!answered) {
        // a fault of the app's own: said as one, and never a question that hangs without an answer
        const why = lifeWords(langOf(question), MODEL_NAME).broke;
        show({ result: { kind: 'nothing' }, reply: { kind: 'unknown', why, rest: [], sure: true } });
        announce(why);
        return;
      }
      const { meant, heard } = answered;
      let { matches, reply: found } = answered;
      show({ meant });
      // a line I said no to under this question is never its answer again (core/saidyes.ts)
      const itsLine = found.kind === 'answer' ? lineOf(found, leadLife) : undefined;
      const said = itsLine ? saidOf(allMine, meant, itsLine) : null;
      if (said === 'no') matches = { kind: 'nothing', meant: matches.meant };
      found = withoutMyNo(meant, found, leadLife, marks, allMine);
      // Apple Intelligence reads no Russian
      const reads = !onlyTold(question) && !(Platform.OS === 'ios' && langOf(question) === 'ru');
      // an answer that stands on a line: the phone's AI says whether it tells what was asked, before it is shown (core/choose.ts), unless I said
      // so myself
      let refused: Entry | undefined;
      if (said !== 'yes' && mayCheck(found)) {
        let checked: Awaited<ReturnType<typeof check>> = null;
        if (reads && (await modelStatus()) === 'ready') {
          show({ writing: true, choosing: true });
          checked = await check(heard, found, leadLife, marks, writeOnPhone);
          show({ writing: false, choosing: false });
        } else if (!onlyTold(question) && hasSmallModel) {
          // without an AI, or in a language it can't read, the small model that comes with the app does it, in a blink (core/smallcheck.ts)
          checked = await checkSmall(heard, found, leadLife, marks);
        }
        // whichever check took it back, I'm asked about its line (core/saidyes.ts), but for a sigh: no line stands under that
        if (checked) notTold(leadLife);
        if (checked) [found, matches, refused] = [withoutMyNo(meant, orIsIt(question, underASigh(question, checked), found, meant), leadLife, marks, allMine), { kind: 'nothing', meant: matches.meant }, checked.rest[0]];
      }
      // of a long line under "I don't know yet", the part that has what was asked (core/holds.ts)
      const first = nearParts(heard, found, leadLife, marks);
      if (first.kind === 'help') {
        // words that may mean I'm in danger: how to reach a person now. No titles, no notes, and no AI after it
        show({ result: matches, reply: first });
        const words = helpWords(langOf(question) === 'ru');
        if (!(first.hurt && AppState.currentState === 'background')) announce(first.now ? words.urgent : words.calm); // not aloud once I left (core/leaving.ts)
        return;
      }
      // shows and books without a date, unless the answer counted them already
      const undated = first.kind === 'answer' && first.titles ? [] : undatedFor(files, question, langOf(question) === 'ru', today, mine);
      // a guess about my year ahead: the phone's own AI may say it better, checked against the plain sentence, which is
      // one tap below; without the AI, or when it says anything else, the plain one is the answer (core/lively.ts)
      if (first.kind === 'answer' && first.from === 'guess' && !first.forecast && (await modelStatus()) === 'ready') {
        show({ writing: true });
        const better = await lively(first.say, writeOnPhone);
        const told = better ? { ...first, say: better, full: first.say, worded: true as const } : first;
        show({ result: matches, reply: told, undated, writing: false });
        announce(told.say);
        return;
      }
      const lang = langOf(question);
      const tellIt = (more: Partial<Asked> = {}, aloud = true) => {
        show({ result: matches, reply: first, undated, ...more });
        const listed = undated[0];
        if (aloud) announce((listed && first.kind === 'unknown' ? `${listed.title}. ${listed.detail}` : spoken(first, lang, question)) ?? lifeWords(lang, MODEL_NAME).nothing);
      };
      if (!refused) tellIt();
      const now = await modelStatus();
      setStatus(now);
      const looksOn = now === 'ready' && reads && (!tells(question) || itAsks(question) === 'plainly') && mayChoose(found);
      const looking = { writing: true, choosing: true };
      // while a better line is looked for, "Is this it?" isn't asked yet (ui/ask/life.tsx)
      const waits = looksOn && !!refused;
      if (refused) tellIt(looksOn ? looking : {}, !looksOn);
      else if (looksOn) show(looking);
      // where nothing said so, the phone's AI may choose among the nearest lines; it writes nothing (core/choose.ts).
      // A feeling is held, what I tell is no question, and what my own words and marks settle is settled
      if (!looksOn) return;
      const picked = await choose(heard, found, leadLife, marks, writeOnPhone, undefined, refused ?? itsLine);
      const mayStand = picked && withoutMyNo(meant, picked, leadLife, marks, allMine);
      const chosen = mayStand?.kind === picked?.kind ? mayStand : null; // it chose a line I said no to
      show({ ...(chosen ? { reply: nearParts(heard, chosen, leadLife, marks), result: { kind: 'nothing' as const } } : {}), writing: false, choosing: false });
      if (waits || (chosen && chosen.kind !== first.kind)) announce(spoken(chosen ?? first, lang, question) ?? '');
    },
    [marks, leadLife, files, today, mine, allMine, saved, typed],
  );
  // my yes or no to "Is this it?" is kept for that question and that line
  const keep = useCallback((question: string, meant: string, line: Entry, which: YesOrNo) => setMine(...isIt(question, meant, line, which, today)), [setMine, today]);
  const about = useMemo(() => (leadLife ? { life: leadLife, marks, keep, announce } : null), [leadLife, marks, keep]);
  // my question back in the field, with the keyboard, to change a word of it; what I have begun to type since stays
  const [again, setAgain] = useState<{ question: string } | null>(null);
  const change = useCallback((question: string) => {
    setDrafting(false); // the field may be waiting for a message to answer
    setText((now) => (now.trim() ? now : question));
    setAgain({ question });
  }, []);
  useEffect(() => {
    if (!again) return;
    // once the words are in the field, so that I go on at their end
    const end = again.question.length;
    field.current?.focus();
    if (Platform.OS !== 'web') field.current?.setSelection(end, end);
  }, [again]);

  // ---------- leaving the app: a question about somebody who hurts or watches me doesn't wait here for whoever comes next ----------
  const front = useFront();
  const goes = whatGoes(front, asked, drafting ? '' : text);
  const hides = goes.from < Infinity;
  const [cleared, setCleared] = useState(0); // how many times it went: the thread then begins at its top, as a fresh one
  if (front === 'gone' && goes.field) {
    setText('');
    if (hides) {
      setAsked(asked.filter((one) => stays(goes, one)));
      setSaid(said.filter((one) => stays(goes, one)));
      setDrafting(params.reply !== undefined);
      setPerson(params.reply || null);
      setAgain(null);
      setCleared(cleared + 1);
    }
  }
  // the page of urgent help, opened from under it, goes too
  const navigation = useNavigation();
  useEffect(() => {
    const stack = cleared ? navigation.getState() : undefined;
    if (stack?.routes.at(-1)?.name === 'help') navigation.dispatch({ ...StackActions.pop(), target: stack.key });
  }, [cleared, navigation]);

  // what only I can tell, kept where the question card keeps its answers (core/questions.ts: landing), so the same
  // question answers it next time, here and on Me
  const tell = useCallback(
    (id: string, question: string): Tell | null => {
      const asked = questionById(id, asks, mine);
      if (!asked) return null;
      const lang = langOf(question);
      return {
        ...tellWords(lang, asked, asked.person ? isGone(mine, asked.person) : false),
        askYear: Boolean(asked.askYear),
        keep: (words, year) => {
          // a year that can't be is said, and nothing is kept until it's right, as on the question's own page
          const wrong = yearProblem(asked, words, year, asks, mine, today, lang === 'ru');
          if (wrong) {
            announce(wrong);
            return wrong;
          }
          const land = landing(asked, words, year, asks, mine, today);
          if (land.note) {
            const id = newId();
            saveNote({ id, ...land.note });
            setMine(askKey.note(asked.id), id); // so correcting or removing the answer does the same to the note
          }
          for (const [key, value] of land.keep) setMine(key, value);
          announce(lang === 'ru' ? replyWords(lang).kept : land.said);
          return null;
        },
        again: () => ask(question),
      };
    },
    [asks, mine, today, saveNote, setMine, ask],
  );

  const reply = async (given: string, who: string | null) => {
    const message = given.trim();
    if (!message) return;
    settle(field.current);
    const id = next.current++;
    const from = pairsFor(replies, who, marks);
    const mineOf = linesOf(who);
    const show = (change: Partial<Said>) => setSaid((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
    // what I answered before shows at once
    const first: Said = { id, message, person: who, result: await draft(from, mineOf, message, undefined, who), writing: false, failed: false };
    // what the same person wrote before, and the replies drafted to it, for my twin to keep to the talk
    const before: Turn[] = said.flatMap((one): Turn[] =>
      one.person === who && one.result.kind === 'written' ? [[one.message, one.result.text]] : [],
    );
    setSaid((all) => [...all, first]);
    setText('');
    if (first.result.kind === 'danger') {
      announce(helpWords(langOf(message) === 'ru').worried);
      return; // no draft for a message like that
    }
    if (first.result.kind !== 'nothing' && first.result.examples.length) {
      announce(`${twinWords(langOf(message), MODEL_NAME, first.result).heading}: ${first.result.examples[0].reply}`);
    } else announce(twinWords(langOf(message), MODEL_NAME).never);
    // the box stays for messages, and who wrote it stays chosen, until I close Draft my reply myself
    const now = await modelStatus();
    setStatus(now);
    if (now !== 'ready') return;
    show({ writing: true });
    try {
      show({ result: await draft(from, mineOf, message, writeOnPhone, who, before, PHONE_CHARS), writing: false });
    } catch {
      show({ writing: false, failed: true });
    }
  };

  // "Help me answer a message", typed or said: what the button with these words does
  const askOrAnswer = (given: string) => {
    const answering = replies.length ? toAnswerSomeone(given, people) : null;
    if (!answering) return ask(given);
    setText('');
    setPerson(answering.person);
    setDrafting(true);
  };
  const send = (given: string) => (drafting ? reply(given, person) : askOrAnswer(given));
  const { listening, unheard, speak, mic } = useMic(setText, askOrAnswer);

  // what comes with the link happens at once
  useEffect(() => {
    if (fromLink.current || !life) return;
    if (params.say && params.reply !== undefined) {
      if (!replies.length) return;
      fromLink.current = true;
      reply(params.say, params.reply || null);
    } else if (params.q) {
      // titles without a date can be asked about too, and words that may mean I'm in danger wait for nothing
      if (!found.length && !undatedLine(files, mine) && !danger(params.q)) return;
      fromLink.current = true;
      ask(params.q);
    } else if (params.listen) {
      fromLink.current = true;
      speak();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [life, found.length, replies.length]);

  const seen = useMemo(() => (hides ? asked.filter((one) => stays(goes, one)) : asked), [asked, hides, goes]); // all of them, but on the way out
  const lastAsked = seen.length ? seen[seen.length - 1] : null;
  // the questions to ask next search my life: once per answer, not on every letter typed in the box
  // a feeling held gets no questions about months and counts
  // nor do "I don't know yet" and what my own words settle: the closest lines' months have nothing to do with "who am I"
  const more = useMemo(() => {
    const first = lastAsked?.reply;
    if (lastAsked && first?.kind === 'answer' && asksForgotten(lastAsked.question)) return [lastAsked.question]; // another one
    if (lastAsked && first?.kind === 'answer' && first.offer) {
      // "What can I ask?": the questions this life has an answer to, without the ones I asked already
      const done = new Set(asked.map((one) => one.question));
      const all = langOf(lastAsked.question) === 'ru' ? toTryInRussian(tries, leadLife?.toCome ? futureQuestions(leadLife.toCome(), true) : []) : tries;
      return all.filter((one) => !done.has(one));
    }
    if (lastAsked && first?.kind === 'answer' && first.from === 'guess' && leadLife?.toCome) return afterGuess(lastAsked.question, leadLife.toCome(), asked.map((one) => one.question), Boolean(first.forecast));
    if (!lastAsked || first?.kind === 'held' || first?.kind === 'help' || first?.kind === 'unknown' || (first?.kind === 'answer' && first.sure)) return [];
    return followUps(found, lastAsked, marks, today);
  }, [found, lastAsked, marks, leadLife, today, asked, tries]);
  // once help came up, the way to it stays under every answer after it, for as long as this talk is on the screen
  const since = useMemo(() => helpSince(asked, said), [asked, said]);
  // the screen is named for what the box does now
  const mode = drafting ? (writeFirst && !said.length ? 'first' : 'reply') : 'ask';
  const boxLang = lastAsked ? langOf(lastAsked.question) : 'en'; // the field under a Russian answer is in Russian
  const words = boxWords({ mode, writes: status === 'ready', person, drafted: said.length, asked: seen.length, listening, large, lang: boxLang });
  if (!life) return <Loading />;
  const turns = [
    ...asked.map((one) => ({ id: one.id, node: <LifeTurn asked={one} afterHelp={one.id > since} ask={ask} tell={tell} about={about} change={!text.trim() && one === lastAsked && !said.some((s) => s.id > one.id) ? change : undefined} next={one === lastAsked && !said.some((s) => s.id > one.id) ? more : undefined} /> })),
    ...said.map((one) => ({ id: one.id, node: <TwinTurn said={one} /> })),
  ].sort((a, b) => a.id - b.id);
  const cover = hides ? turns.filter((one) => stays(goes, one)) : null;
  // after words that may mean I'm in danger, nothing else is offered
  const held = lastAsked?.reply?.kind === 'help' && !said.some((one) => one.id > lastAsked.id);
  // Draft my reply shows before the first question, and stays once I came for it (from a person, from My twin, or
  // after a first draft). Under an answer about something else it would only be in the way.
  const canDraft = !held && replies.length > 0 && (seen.length === 0 || drafting || said.length > 0 || params.reply !== undefined);

  const draftBar = canDraft ? (
    <DraftBar
      on={drafting}
      writes={status === 'ready'}
      first={mode === 'first' ? person : null}
      toggle={() => setDrafting(!drafting)}
      people={people}
      person={person}
      choose={setPerson}
    />
  ) : null;

  return (
    <AboveKeyboard covers={keyboard}>
      <Stack.Screen options={{ title: words.title }} />
      <Thread
        key={cleared}
        turns={turns}
        cover={cover}
        before={
          (cover ?? turns).length ? null : mode === 'first' && params.reply ? (
            <>
              <WriteFirst
                person={params.reply}
                last={files.people.get(params.reply)?.last ?? null}
                result={opening}
                writing={openingWriting}
                failed={openingFailed}
                canWrite={status === 'ready'}
                write={writeOpening}
              />
              <ModelLine status={status} changed={setStatus} words={TWIN_WORDS} />
            </>
          ) : drafting ? (
            <>
              <View style={{ gap: 6 }}>
                <T>
                  {status === 'ready'
                    ? "Someone wrote to me? I paste the message below, and Selfkeeper drafts my reply the way I'd write it."
                    : 'Someone wrote to me? I paste the message below, and see how I answered a message like it before.'}
                </T>
                <T kind="small" soft>
                  {`It looks through ${count(replies.length, 'reply', 'replies')} I wrote to ${count(people.length, 'person', 'people')}.`}
                </T>
              </View>
              {messages.length ? (
                <View style={{ gap: 10 }}>
                  <Label>Try a message I got</Label>
                  <View style={styles.chips}>
                    {messages.map((one) => (
                      <Chip key={one.text} title={one.text} onPress={() => reply(one.text, one.person)} />
                    ))}
                  </View>
                </View>
              ) : null}
              <ModelLine status={status} changed={setStatus} words={TWIN_WORDS} />
            </>
          ) : (
            <>
              {gone ? <T>{`${gone} What we wrote is still here, to ask about.`}</T> : null}
              {leadLife && !found.length && !undatedLine(files, mine) ? (
                <>
                  <T>There is nothing here to look through yet. What I write in Selfkeeper, and the photos and chats I add, can be asked about here.</T>
                  <Button title="Add to my digital self" icon="download" kind="outline" onPress={() => goTo('/more')} />
                </>
              ) : (
                <T kind="small" soft>
                  {FIRST_PAGE[boxLang]}
                </T>
              )}
              {tries.length ? (
                <View style={{ gap: 10 }}>
                  <Label>Try asking</Label>
                  <View style={styles.chips}>
                    {tries.map((q) => (
                      <Chip key={q} title={q} onPress={() => ask(q)} />
                    ))}
                  </View>
                </View>
              ) : null}
              <ModelLine status={status} changed={setStatus} words={LIFE_WORDS} />
            </>
          )
        }
        after={
          <>
            {unheard ? (
              <T kind="small" soft>
                {(boxLang === 'ru' ? UNHEARD_RU : UNHEARD)[unheard]}
              </T>
            ) : null}
            {large ? draftBar : null}
          </>
        }
      />

      <Composer
        value={goes.field ? '' : text}
        change={setText}
        send={() => send(text)}
        placeholder={words.placeholder}
        label={words.label}
        action={words.action}
        speak={words.speak}
        returnKey={words.returnKey}
        field={field}
        mic={drafting ? null : mic}
        multiline={drafting}
        // with large text it would take the room of the answers, so there it scrolls with them
        above={large ? null : draftBar}
        bottom={keyboard ? 10 : insets.bottom + 10}
        // a browser draws a frame around a field that has the focus; the screenshots are of a browser
        autoFocus={Platform.OS !== 'web' && !params.q && !params.say && !params.listen}
      />
    </AboveKeyboard>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
