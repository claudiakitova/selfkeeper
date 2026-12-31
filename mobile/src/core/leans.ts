// "And who found it?" after "When did I lose my scarf?": what is asked next leans on what was just told, and not only on the words that were
// typed. The words are few and the line that answers often has none of them; it stands in the same talk, a message or a day away. So Ask keeps
// what was talked about: the question, the line it was told by, or the ones that stood under it. A question that can't stand by itself, and
// that nothing was found for, is looked for around them.
//
// A line is told only when it has every thing the short question asks for, in the talk of the line that was told, or beside what the question
// before was about; and by the kind of question alone ("how much?") only when one line of that talk, and no other, has such a thing. Anything
// less is shown as near. What stands by itself is left as it was, and so is everything after help or a feeling: nothing of that is kept.
//
// In English and Russian. Phone-only.

import { howManyWith, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { alike, HOW_MUCH, isNamed, timeOf } from './closest.ts';
import { mayCheck } from './choose.ts';
import { danger, tells } from './danger.ts';
import { asksHard } from './hard.ts';
import { A_SPAN, A_SUM, askedIn, countsOf, isIn, lineOf } from './holds.ts';
import { fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { linesOf } from './lookedfor.ts';
import { A_PLACE, ASKING, COUNTED, keptOut, nearest, placesOf, withWhom } from './nearest.ts';
import { namesThem } from './relatives.ts';
import { dayAsked } from './theday.ts';
import { ofThat } from './thatone.ts';
import { toldOf } from './told.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
/** What was talked about last: the question the talk began with, and the lines it stands on. */
export type Talk = { /** the last question as Ask read it: what the next one is given as the one before */ meant: string; topic: string; /** the line that was told */ told: Entry | null; /** or the ones that stood under "Nothing here says so" */ under: Entry[] };

const TALKS = new WeakMap<Entry[], Talk>();
/** The talk the question before belongs to; null when it is over, or was about help or a feeling. */
export function talkOf(life: LeadLife, before: string | undefined): Talk | null {
  const had = before ? TALKS.get(life.found) : undefined;
  return had && had.meant === before ? had : null;
}
/** Kept for the next question. `from`: the talk this one went on with. */
export function keepTalk(asked: string, meant: string, reply: Reply, from: Talk | null, life: LeadLife): void {
  TALKS.delete(life.found);
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || danger(asked) || (reply.kind === 'answer' && (reply.from === 'app' || reply.urgent))) return;
  const told = reply.kind === 'answer' ? lineOf(reply, life) ?? null : null;
  const under = reply.kind === 'answer' ? reply.lines : reply.rest;
  TALKS.set(life.found, { meant, topic: from?.topic ?? meant, told: told ?? (from && !told ? from.told : null), under: [...new Set([...under.slice(0, 3), ...(from?.under ?? [])])].slice(0, 4) });
}

/** The answer that was found is taken back before it is shown (choose.ts, smallcheck.ts): the next question doesn't stand on its line. */
export function notTold(life: LeadLife): void {
  const had = TALKS.get(life.found);
  if (had?.told) TALKS.set(life.found, { ...had, told: null, under: [...new Set([had.told, ...had.under])].slice(0, 4) });
}

// ---------- whether it leans ----------

/** "And", «а»: said first, it goes on from something. Read as it was typed, for plainly() leaves it out. */
const OPENS = /^[^\p{L}\d]*(?:(?:so|ok|okay|well|oh|ну|так|ладно|окей)[ ,]+)*(?:and|but|also|then|а|и|но)[ ,]+(?=\S)/iu;
/** Said beside the question, and nothing is asked by it. */
const ASIDE = /(?<!\p{L})(?:tho|though|please|pls|exactly|again|in the end|by the way|btw|actually|if (?:you know|possible)|in short|roughly|пожалуйста|плиз|вообще|в итоге|в общем|если (?:в двух словах|коротко|можно)|коротко|кстати|примерно|именно|конкретно|тоже|потом|тогда|там|это|все таки|же|то|else|too|also|еще)(?!\p{L})/gu;
const POINTS = /(?<!\p{L})(?:he|she|they|him|her|them|his|hers|their|that|those|these|there|then|it|its|он|она|оно|они|его|е[её]|их|ему|ей|им|ним|ней|нею|ними|н[её]м|н[её]го|нее|неё|них|(?<!как )там|туда|оттуда|тогда|этот|эта|этого|этой|тот|того|той|при этом|после этого|до этого)(?!\p{L})/u;
/** "It" that stands for nothing: "is it going to rain", "what time is it", "who is it". */
const NO_IT = /(?<!\p{L})(?:these|those) days(?!\p{L})|^(?:(?:is|was|will) it|what (?:time|day|date|year|month) is it|how is it going|who (?:is|was) (?:it|that|this)$)|(?<!\p{L})(?:is|are|was|were) there(?!\p{L})|(?<!\p{L})there (?:is|are|was|were)(?!\p{L})|(?<!\p{L})it (?:rain|snow)/u;
const ASKS = /^(?:(?:for|at|in|on|with|to|from|by|of|в|во|на|с|со|у|к|о|об|за|из|от|до|для|по|через|чей|чья) )*(?:who|whom|whose|what|whats|when|where|which|why|how|кто|кого|кому|кем|ком|что|чего|чему|чем|чём|когда|где|куда|откуда|как\p{L}*|почему|зачем|отчего|сколько|скольк\p{L}+|поч[её]м|чей|чья|чь[её]|чьи)(?!\p{L})/u;
/** Of "it" and "there" a name in the question says nothing: "what did Leo pay for it". */
const A_THING = /(?<!\p{L})(?:it|its|that|those|these|there|туда|оттуда|этот|эта|этого|этой|тот|того|той)(?!\p{L})|(?<!\p{L})(?:then|тогда)$/u;
/** The reason of something, asked in a noun: «причина закрытия?», "the reason?" */
const REASON = /^(?:the )?(?:reason|cause|причина|повод)(?!\p{L})/u;
const OF_MINE = /(?<!\p{L})(?:my|mine|our|мо[йяеёюи]|мое[гйм]\p{L}?|моих|моим|мою|наш(?:а|е|и|у|его|ей|их|им)?|у меня|у нас|me and|я и)(?!\p{L})/u;
const NOT_A_THING = new Set('причина повод reason cause него нее его ее их ним ней ними нем них чего чему чем кем кому ком'.split(' ').flatMap((one) => stemsOf(one)));
/** Words that ask, and name no thing the talk could be about. */
const LIGHT = /^(?:how|long|much|many|tr(?:y|ie|ied)|age|old|цен|возраст|числ|раз|стоил|стоит|cost|pric|pay|paid|плат\p{L}*|заплат\p{L}*)$/u;

/** The question word further in: «а до повышения сколько было». */
const ASKS_LATER = /(?<!\p{L})(?:who|what|when|where|which|why|how|кто|кого|кому|кем|что|чего|чем|когда|где|куда|откуда|как(?:ой|ая|ое|ие|ого|ую|им|их)?|почему|зачем|сколько|поч[её]м)(?!\p{L})/u;
/** A sigh can be put as one of these: "why did she have to go". */
const SIGHS = /(?<!\p{L})(?:why|what for|for what|for whom|почему|зачем|за что|отчего|для кого)(?!\p{L})/u;

const ABOUT = /^(?:what about|how about|(?:что )?насчет)(?!\p{L})/u;
const SOMETHING = [{ person: null, place: 'Paris', day: null }, { person: null, place: null, day: '2020-03-02' }];
/** Whether the question before may say what this one means. "What did Grandma call me" says it all by itself, and what was asked before it
 * only took its answer away: every question is asked after another one. */
export function mayGoOn(asked: string, before: string, life: LeadLife, marks: Marks): boolean {
  const said = plainly(asked);
  if (OPENS.test(asked) || ABOUT.test(said) || danger(asked)) return true;
  // "how did I feel" is of the trip or the day before it (thatone.ts)
  if (!/^как там(?!\p{L})/u.test(said) && SOMETHING.some((known) => ofThat(asked, before, known, life.today) !== null)) return true;
  const count = said.split(' ').length;
  if (count > 14) return false;
  const { things, others } = askedIn(asked, life, marks);
  // "how often do we write" is of the one who was asked about before
  if (count <= 6 && /(?<!\p{L})(?:we|us|мы|нас|нами)(?!\p{L})/u.test(said) && !others.some(isNamed) && (/(?<!\p{L})(?:together|вместе)(?!\p{L})/u.test(said) || ofThat(asked, before, { person: 'Leo', place: null, day: null }, life.today) !== null)) return true;
  if (POINTS.test(said) && !NO_IT.test(said) && !(others.some(isNamed) && !A_THING.test(said))) return true;
  return count <= 6 && !others.some(isNamed) && !things.some(({ stem }) => !ASKING.has(stem) && !stem.startsWith('@') && !NOT_A_THING.has(stem) && !LIGHT.test(stem));
}

type Leaning = { /** it may stand by itself, too: only a line that has all of it counts then */ maybe: boolean; /** the question without what opens it and what is said beside it */ q: string; /** the things it asks for by itself */ own: ReturnType<typeof askedIn>['things'] };
/** What a question that can't stand by itself asks for; null when it can, or tells something. */
export function leaning(asked: string, life: LeadLife, marks: Marks): Leaning | null {
  if (asked.length > 90 || danger(asked)) return null;
  const whole = plainly(asked).replace(/^(?:а|и|но|and|but|also|then) /u, '');
  const q = whole.replace(ASIDE, ' ').replace(/\s+/gu, ' ').trim();
  const opened = OPENS.test(asked);
  if (tells(asked) && !/\?\s*$/u.test(asked) && (SIGHS.test(q) || !ASKS.test(q) || q.split(' ').length > 4)) return null;
  const { things, others } = askedIn(q, life, marks);
  const named = others.some(isNamed);
  // "how old was Dad when he moved": who he is stands in it
  const points = POINTS.test(whole) && !NO_IT.test(whole) && !(named && !A_THING.test(whole));
  if (!ASKS.test(q) && !REASON.test(q) && !((points || opened) && ASKS_LATER.test(q))) return null;
  const own = things.filter(({ stem }) => !ASKING.has(stem) && !stem.startsWith('@') && !NOT_A_THING.has(stem) && !LIGHT.test(stem));
  // it has a day, a name or a thing of mine of its own
  if (OF_MINE.test(whole) || (!points && (named || !!timeOf(whole, life.today) || !!dayAsked(asked, life.today)))) return null;
  const sure = (points && own.length < 3) || opened || !own.length;
  if (own.length > (points ? 3 : 2)) return null;
  return { q, own, maybe: !sure };
}

// ---------- the lines around what was told ----------

const DAY = 86400000;
const apart = (a: string, b: string): number => (a.length === 10 && b.length === 10 ? Math.abs(Date.parse(a) - Date.parse(b)) / DAY : a.slice(0, 7) === b.slice(0, 7) ? 10 : 400);
const textIn = (entry: Entry): string => { const told = toldOf(entry); return told ? `${told.words} ${told.mine}`.trim() : entry.text; };
/** The messages of the same chat before and after a line, the nearest first; not further than three days, for a talk is over then. */
function sameTalkAs(entry: Entry, found: Entry[]): Entry[] {
  const { chats, at } = placesOf(found);
  const [from, whom] = [at.get(entry), withWhom(entry)];
  if (from === undefined || whom === null) return [];
  const go = (step: 1 | -1, most: number): Entry[] => {
    const out: Entry[] = [];
    for (let i = from + step, looked = 0; i >= 0 && i < chats.length && out.length < most && looked < 400 && apart(chats[i].day, entry.day) <= 3; i += step, looked++) if (withWhom(chats[i]) === whom) out.push(chats[i]);
    return out;
  };
  const [after, before] = [go(1, 6), go(-1, 4)];
  return Array.from({ length: 6 }, (_, i) => [after[i], before[i]]).flat().filter((one): one is Entry => !!one);
}

const WHY = /^(?:why|how come|what for|for what|почему|зачем|отчего|за что|из за чего|с чего)(?!\p{L})/u;
const WHERE = /^(?:(?:в|на|у|from) )?(?:where|где|куда|откуда|(?:в |на )?каком (?:месте|городе|этаже))(?!\p{L})/u;
const HOW_LONG = /^(?:for )?(?:how (?:long|old|many (?:years|months|weeks|days|hours))|сколько (?:\p{L}+ ){0,2}(?:лет|месяц\p{L}*|недель|дней|часов|времени)|как долго)(?!\p{L})/u;
const PRICE = /^(?:how much|what (?:price|did (?:it|that|they) cost)|поч[её]м|за сколько|сколько (?:(?:это|он|она|оно|они|я|мне|за|все|всё|мы) )*(?:стои\p{L}+|плат\p{L}+|заплат\p{L}+|отда\p{L}+|вышл\p{L}+|обош\p{L}+))(?!\p{L})/u;
/** Two figures alone may be a house or a day. */
const SURELY_A_SUM = /\d{3}|\d[ ,]\d{3}|[$€£₽]\s?\d|\d\s?(?:[$€£₽]|k(?!\p{L})|dollars|bucks|euros?|pounds|grand|руб|тыс|евро|долл|a (?:month|week|year)|в (?:месяц|день|год))/iu;
const A_NUMBER = /\d|(?<!\p{L})(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|once|twice|first|second|third|half|один|одна|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|\p{L}+надцать|двадцать|тридцать|сорок|пятьдесят|\p{L}+десят|сто|двести|триста|\p{L}+сот|тысяч\p{L}*|полтора|дважды|трижды|пол\p{L}{3,})(?!\p{L})/iu;
const A_REASON = /(?<!\p{L})(?:because|cause|cuz|coz|bc|since|so that|that'?s why|due to|потому|поэтому|из-за|чтобы|так как|раз уж)(?!\p{L})/iu;

/** Whether a line has the kind of thing that is asked for; null when the question names no kind. */
function fits(q: string, text: string): boolean | null {
  if (WHY.test(q) || REASON.test(q)) return A_REASON.test(text);
  if (WHERE.test(q)) return A_PLACE.test(text);
  if (HOW_LONG.test(q)) return A_SPAN.test(text);
  if (PRICE.test(q)) return A_SUM.test(text);
  if (HOW_MUCH.test(q)) return A_NUMBER.test(countsOf(text));
  return null;
}
/** A message that asks, with nothing after it that could be the answer. */
const onlyAsks = (entry: Entry): boolean => { const told = toldOf(entry); return /\?\s*$/u.test(told ? told.mine || told.words : entry.text) && !(told?.mine && told.words && !/\?\s*$/u.test(told.words)); };

type Close = { entry: Entry; /** how near it is to what was talked about, 0 to 1 */ close: number; /** how much it has of what the question before named */ share: number; has: number; fit: boolean | null; score: number };

type Thing = Leaning['own'][number];
const isAmong = (one: Thing, topics: Thing[]): boolean => topics.some(({ stem }) => one.stem === stem || alike(one.stem, one.root, one.groups, stem) >= 0.5);
/** "What was broken?" after "When did the car break down?" asks on about the same. */
const alreadyAsked = (lean: Leaning, talk: Talk, life: LeadLife, marks: Marks): boolean => { const { things } = askedIn(talk.topic, life, marks); return lean.own.every((one) => things.some(({ stem, root }) => one.stem === stem || one.root === root)); };

/** What a leaning question gets from the talk before it: a line, or the ones near it. Null when there is nothing to add. */
export function fromTalk(asked: string, reply: Reply, talk: Talk, life: LeadLife, marks: Marks): Reply | null {
  if ((reply.kind !== 'unknown' && reply.kind !== 'answer') || (reply.kind === 'unknown' ? reply.settled || reply.plan !== undefined : !mayCheck(reply))) return null;
  // a line that was found by the few words of the question alone may be of anything: "I found a picture"
  const alone = reply.kind === 'answer' ? lineOf(reply, life) : undefined;
  if (reply.kind !== 'unknown' && !alone) return null;
  // of a loss the rules know what to show and when to be silent
  if (asksHard(asked) || asksHard(talk.topic)) return null;
  const lean = leaning(asked, life, marks);
  // … and where the question may stand by itself, or says enough, that line stays
  if (!lean || (alone && lean.maybe && !alreadyAsked(lean, talk, life, marks)) || (alone && lean.own.length > 1)) return null;
  const { q } = lean;
  const russian = ru.isCyrillic(asked);
  const about = askedIn(talk.topic, life, marks);
  const topics = about.things.filter(({ stem }) => !ASKING.has(stem) && !LIGHT.test(stem));
  // "what else did he take" after "who took the car" asks for nothing that the first one hasn't
  const own = lean.own.filter((one) => !isAmong(one, topics));
  // the same question once more
  if (!own.length && lean.own.length && topics.every((one) => isAmong(one, lean.own))) return null;
  // its one word is said again: it is about the same
  const maybe = lean.maybe && own.length > 0;
  const people = about.others.filter(isNamed);
  const hidden = keptOut(`${talk.topic} ${asked}`, life, marks, new Set(people.map(({ name }) => name)));
  const fine = (entry: Entry): boolean => !COUNTED.has(entry.kind) && entry.kind !== 'searches' && entry.kind !== 'trip' && !hidden(entry) && (entry.day <= life.today || entry.kind === 'calendar');

  // a word that few lines have says more of what it was about
  const rare = topics.map((one) => Math.log(1 + life.found.length / (1 + (one.part ? linesOf(one.part, life.found).size : 50))));
  const sum = rare.reduce((all_, one) => all_ + one, 0) || 1;
  const shares = (text: string, stems: string[]): number => topics.reduce((all_, one, i) => all_ + (isIn(one, text, stems, 0.65) ? rare[i] : 0), 0) / sum;
  const holdsThem = (entry: Entry, text: string): boolean => people.some((who) => namesThem(who, text) || (!!who.name && withWhom(entry) === who.name));
  const shareOf = (entry: Entry): number => { const text = textIn(entry); return people.length && !holdsThem(entry, text) ? 0 : shares(text, stemsOf(text)); };
  const first = nearest(talk.topic, life, marks, 8).map(({ entry }) => entry);
  const anchors = talk.told ? [talk.told] : [...new Set([...talk.under, ...first.slice(0, 3)])].slice(0, 4);
  // where nothing was told, a line stands for what was asked only when it has most of it, and hardly another one has
  const about_ = talk.told ? [] : [...new Set([...anchors, ...first])].filter((entry) => shareOf(entry) >= 0.6);
  const worthOf = (entry: Entry, n: number): number => (talk.told ? 1 : about_.length <= 3 && about_.includes(entry) ? 0.88 : 0.5 - n * 0.06);
  const worths = anchors.map(worthOf);
  const beside = new Map<Entry, number>();
  anchors.forEach((anchor, n) => {
    const put = (entry: Entry, how: number) => { if (fine(entry) && (beside.get(entry) ?? 0) < how) beside.set(entry, how); };
    put(anchor, worths[n]);
    sameTalkAs(anchor, life.found).forEach((entry, i) => put(entry, worths[n] * (1 - Math.min(0.3, i * 0.03) - (entry.day === anchor.day ? 0 : 0.05))));
  });
  // a name of a firm or a street that hardly another line has ties two lines
  const seldom = anchors.map((anchor) => stemsOf(textIn(anchor)).filter((stem) => stem.length > 3 && !topics.some((one) => one.stem === stem) && howManyWith(life.found, stem) <= 8));

  const pool = new Set(beside.keys());
  for (const { part } of [...own, ...topics]) if (part) { const lines = linesOf(part, life.found); if (lines.size < 600) for (const [entry, how] of lines) if (how >= 0.5) pool.add(entry); }
  const all: Close[] = [];
  for (const entry of pool) {
    if (!fine(entry)) continue;
    const text = textIn(entry);
    const stems = stemsOf(text);
    const has = own.length ? own.filter((one) => isIn(one, text, stems, 0.65)).length / own.length : 0;
    const share = shares(text, stems);
    let close = beside.get(entry) ?? 0;
    const them = holdsThem(entry, text);
    anchors.forEach((anchor, n) => {
      const days = apart(anchor.day, entry.day);
      const same = withWhom(anchor) !== null && withWhom(anchor) === withWhom(entry);
      const near = same ? (days <= 7 ? 0.7 : days <= 31 ? 0.5 : days <= 120 ? 0.3 : 0.1) : days <= 2 ? 0.45 : days <= 14 ? 0.25 : 0;
      const tied = days <= 60 && seldom[n].some((stem) => stems.includes(stem));
      close = Math.max(close, Math.min(1, near + (tied ? 0.5 : 0) + share * 0.6 + (them ? 0.2 : 0)) * worths[n]);
    });
    if (close < 0.2) continue;
    const fit = fits(q, text);
    all.push({ entry, close, share, has, fit, score: close * (1 + has * 1.5 + (fit ? 0.8 : fit === false ? -0.3 : 0)) + share * 0.4 - (onlyAsks(entry) ? 0.5 : 0) - (stems.length < 3 ? 0.2 : 0) });
  }
  all.sort((a, b) => b.score - a.score || (a.entry.day < b.entry.day ? 1 : -1));
  if (!all.length) return null;

  const good = (one: Close): boolean => !onlyAsks(one.entry) && one.fit !== false && one.close >= 0.6;
  let its: Close | undefined;
  if (own.length) {
    const [one, other] = all.filter((line) => line.has === 1 && good(line));
    // two lines of the talk have it: the nearer one is meant, unless they are as near
    if (one && !(other && other.close >= one.close && other.fit === one.fit)) its = one;
  }
  if (!its && !maybe && !lean.own.length && !WHERE.test(q)) {
    // "how much?": the one line of this talk that has a sum; where nothing was told before, it has to be about that itself
    const some = all.filter((one) => one.fit === true && beside.has(one.entry) && good(one) && (talk.told || one.share >= 0.6) && (!PRICE.test(q) || SURELY_A_SUM.test(textIn(one.entry))));
    if (some.length === 1) its = some[0];
  }
  const near = all.filter((one) => one !== its && (one.has >= 0.5 ? one.close >= 0.35 : !maybe && (one.close >= 0.55 || (one.fit === true && one.share >= 0.4)))).map(({ entry }) => entry);
  if (!its && !near.length) return null;
  if (its) return { kind: 'answer', from: fromOf(its.entry), say: phrase(its.entry, russian), lines: near.slice(0, 3), rest: [], byRule: true } satisfies Answered;
  if (reply.kind === 'answer') {
    if (!alone || (all.find(({ entry }) => entry === alone)?.close ?? 0) >= 0.45) return null;
    return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: [...new Set([...near.slice(0, 3), alone])], sure: true };
  }
  const rest = [...new Set([...near.slice(0, 2), ...reply.rest.slice(0, 1), ...near.slice(2)])].slice(0, 4);
  return { ...reply, why: /не видно, кто|says who “/u.test(reply.why) ? (russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.') : reply.why, rest };
}
