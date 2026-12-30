// "What am I worried about?", "What is on my list?", "How many of my wishes came true?", "How many times did I tell the canoe story?",
// «Чего я хочу?»: the pages about what is ahead of me, asked about. An answer says what its page says, in the page's own words where
// it has them (dread.ts, wishes.ts, chores.ts, move.ts, wanted.ts, retold.ts), and a button opens the page.
//
// The rules are the pages' own too. What is closed stays closed: only until when is said, never a word of it. What I took out or let
// go, what names someone who has died, what is from a time I handle with care and what I kept after the ways to get help had come
// first isn't told here.
//
// In English and Russian. Only a whole question is read, so "What do I want for dinner?" is none of these. Phone-only.

import { tidy } from './again.ts';
import { timesIn, words as wordsIn } from './ask.ts';
import { apartIn, awayIn, inDanger, type Around } from './ahead-me.ts';
import { readPeople, timesNow, writeNow } from './ahead-people.ts';
import { chores, laterChores, openChores, runningChore, type Chore } from './chores.ts';
import { askedToday, better, betterWords, closedOnes, dreads, type Dread } from './dread.ts';
import { joined, MONTH_NAMES, when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { letters, sealed, unread, type Letter } from './letters.ts';
import type { Note } from './life.ts';
import type { Mine } from './mine.ts';
import { askOn, askWords, moves, myBirthYear, saidWords, thenWords, waiting, type Move } from './move.ts';
import type { OneThing } from './onething.ts';
import type { WaitingReminder } from './phone.ts';
import type { Towns } from './places.ts';
import { heldBack, inMyNotes, lookFor, storiesOf, tellings, timesOf, timesWords, type Story, type Times } from './retold.ts';
import { silenceWords } from './silence.ts';
import type { ChatEnds } from './today.ts';
import { townIndex, townsIn } from './townwords.ts';
import { decided, sampleSearches, wantedPlaces, wentThere, type Looked, type WantedPlace, type Went } from './wanted.ts';
import { cameTrue, cameTrueWords, happened, wanted, wishes, type Wish } from './wishes.ts';
import * as ru from './words.ts';

/** What the pages have, each worked out when a question asks for it. */
export type MyPages = {
  wishes: () => Wish[];
  dreads: () => Dread[];
  chores: () => Chore[];
  letters: () => Letter[];
  moves: () => Move[];
  stories: () => Story[];
  /** every day a story of mine was told */
  told: (story: Story) => Times;
  /** the places that keep coming up and that I haven't decided about; null when the towns aren't here */
  places: () => WantedPlace[] | null;
  /** one of them by its name, also when I decided about it, but not when I took it off the list */
  comesUp: (name: string) => WantedPlace | null;
  /** the town these words name, or null */
  town: (words: string) => string | null;
  /** who waits for a word from me after a long silence: the same one as on People */
  silent: () => OneThing | null;
  /** the times I wrote first after a long silence, as that page counts them; null while there are too few */
  wroteFirst: () => { words: string; all: number; sameDay: number; later: number } | null;
  /** how often I went to a place that kept coming up (wanted.ts), and null while there are too few of them. It reads all my years:
   * `reckon` does that a little at a time, before a question that needs it */
  went: () => Went | null;
  reckon: () => Promise<void>;
  /** the year I was born, if I said it */
  born: () => number | null;
};
export type Given = Around & { notes: Note[]; reminders?: readonly WaitingReminder[]; towns?: Towns | null; ends?: ChatEnds; sample?: boolean; day: string };

const SLICE = 12; // milliseconds of work at a time, so that nothing I tap waits for it
let rested = 0;
const rest = (): Promise<number> => new Promise((done) => setTimeout(() => done(Date.now()), 0));

export function myPages({ life, files, mine, today, notes, reminders = [], towns = null, ends = null, sample = false, day }: Given): MyPages {
  const apart = apartIn({ life, files, mine, today });
  const away = awayIn({ life, files, mine, today });
  const once = <T,>(make: () => T) => { let had: { is: T } | null = null; return () => (had ??= { is: make() }).is; };
  const kept = new Map<string, Times>();
  const looked = life && towns ? { life, towns, mine, today, more: sample ? sampleSearches(today) : [] } : null;
  const coming = once(() => looked && wantedPlaces(looked));
  let went: { is: Went | null } | null = looked ? null : { is: null };
  return {
    wishes: once(() => wishes(mine, today, apart, away)),
    dreads: once(() => dreads(mine, today, apart)),
    chores: once(() => chores(mine, reminders, today, apart)),
    letters: once(() => letters(mine, today, apart)),
    moves: once(() => moves(mine, today)),
    stories: once(() => storiesOf(mine)),
    told: (story) => {
      let times = kept.get(story.id);
      if (!times) {
        const looks = tellings(files, [story]);
        let step = looks.next();
        while (!step.done) step = looks.next();
        kept.set(story.id, (times = timesOf(story, [...(step.value.get(story.id) ?? []), ...inMyNotes(story, notes, mine)], mine, day)));
      }
      return times;
    },
    places: () => coming()?.filter(({ name }) => decided(mine, notes, name, today) === null) ?? null,
    comesUp: (name) => coming()?.find((place) => place.name === name && decided(mine, notes, name, today)?.kind !== 'out') ?? null,
    town: (text) => {
      const [found, more] = towns ? townsIn(`trip to ${text}`, townIndex(towns)) : [];
      return found && !more ? found.name : null;
    },
    silent: once(() => (life ? writeNow(readPeople({ life, files, mine, ends, today, sample })) : null)),
    wroteFirst: once(() => {
      const times = life && timesNow(readPeople({ life, files, mine, ends, today, sample }));
      const said = times && silenceWords(times, today);
      return said ? { words: said.words, all: times.times.length, sameDay: times.sameDay, later: times.later } : null;
    }),
    went: () => {
      if (went) return went.is;
      const steps = wentThere(looked as Looked);
      let step = steps.next();
      while (!step.done) step = steps.next();
      return (went = { is: step.value }).is;
    },
    reckon: async () => {
      if (went) return;
      const steps = wentThere(looked as Looked);
      for (let step = steps.next(); ; step = steps.next()) {
        if (step.done) return void (went ??= { is: step.value });
        if (Date.now() - rested > SLICE) rested = await rest();
      }
    },
    born: once(() => myBirthYear(mine, notes)),
  };
}

// ---------- the questions ----------

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const NOW = '(?: (?:now|right now|today|these days|at the moment|currently|this week|this month|most|the most|most of all|still|already))*';
const VERY = '(?:(?:still|currently|really|actually|also|even|most|so|very|always|kind of) )*';
const NOW_RU = '(?: (?:сейчас|сегодня|теперь|больше всего|на самом деле|в последнее время|очень|уже|еще))*';
const VERY_RU = '(?:(?:сейчас|сегодня|теперь|больше всего|на самом деле|правда|действительно|очень|так|все|еще|вообще) )*';

const DREAD = [
  re(`what (?:am i|have i been|i'm|i am) ${VERY}dreading${NOW}|what do i ${VERY}dread${NOW}|(?:show me |list |what are )?(?:the |my )?(?:things|what) (?:that )?i(?:'m| am)? ${VERY}(?:dread|dreading)${NOW}|(?:what are )?my dreads${NOW}|(?:am i|is there (?:anything|something) (?:that )?i(?:'m| am)) ${VERY}dreading(?: (?:anything|something))?${NOW}|do i dread anything${NOW}`),
  re(`чего я ${VERY_RU}(?:страшусь|жду со страхом|жду с ужасом)${NOW_RU}|что я ${VERY_RU}жду (?:со страхом|с ужасом)`),
];
/** Fear in other words: what I wrote about it myself is told too (self.ts). */
const AFRAID = [
  re(`(?:what (?:am i|have i been|i'm|i am)|(?:show me |list )?(?:the )?things (?:that )?i(?:'m| am)) ${VERY}(?:afraid|scared|frightened|worried|nervous|anxious|terrified) (?:of|about)${NOW}|what do i ${VERY}(?:fear|worry about)${NOW}|what are my (?:biggest |greatest |worst )?(?:fears|worries)${NOW}|what (?:scares|worries|frightens) me${NOW}`),
  re(`чего я ${VERY_RU}(?:боюсь|опасаюсь)${NOW_RU}|что меня ${VERY_RU}(?:пугает|тревожит|беспокоит)${NOW_RU}|(?:какие у меня|какие мои|мои) (?:главные |самые большие )?страхи|(?:о чем|за что) я ${VERY_RU}(?:тревожусь|беспокоюсь|переживаю)${NOW_RU}`),
];
const BETTER = [
  re("how (?:many|often|much)(?: of)?(?: the| my)?(?: things)?(?: (?:that |what )?i(?:'ve| have|'d| had| was)?(?: been)? (?:dread(?:ed|ing)?|worr(?:y|ied) about)| dreads| worries) (?:went|go|did go|turned out|were|was) (?:better|well|fine|ok)(?: than i (?:thought|feared|wrote|expected))?|how did (?:the )?(?:things (?:that )?i(?:'ve| had| was)? (?:dreaded|worried about)|what i (?:dreaded|was worried about)) (?:go|turn out)"),
  re('(?:как|чем) (?:прошло|закончилось|кончилось) (?:то, )?чего я (?:боял(?:ась|ся)|опасал(?:ась|ся))'),
];
const WISH = [
  re(`what do i ${VERY}want(?: (?:in|from|out of) (?:my )?life)?(?: more than anything)?${NOW}|what (?:are|were) my (?:big |biggest )?wishes${NOW}|(?:my |show me my |list my )(?:big |biggest )?wishes|what (?:big )?things do i ${VERY}want${NOW}|(?:the )?big things i want|what(?:'s| is) on my (?:wish ?list|list of wishes)|my wish ?list|what (?:am i wishing|do i ${VERY}wish) for${NOW}|what (?:have|did) i (?:wish(?:ed)?|wrote|written|write)(?: down)? (?:for|that i want)`),
  re(`(?:чего|что) я ${VERY_RU}хочу(?: (?:от|в) жизни)?${NOW_RU}|чего мне ${VERY_RU}хочется${NOW_RU}|(?:какие у меня|какие мои|мои|покажи мои) (?:большие |главные |самые большие )?(?:желания|мечты)|о чем я ${VERY_RU}мечтаю${NOW_RU}|что (?:у меня )?в (?:моем )?списке желаний|мой список желаний`),
];
/** The first step toward a big wish. */
const FIRST_STEP = [re('what (?:is|was|are|were)(?: my)? first steps?(?: (?:to|toward|towards|for) .+)?|my first steps?'), re('(?:какой|каков)(?: у меня| мой)* первый шаг(?: к .+)?|мой первый шаг')];
const CAME = [
  re('(?:how many|which|what)(?: (?:ones|things))?(?: of)?(?: (?:my|the))?(?: (?:big |biggest ))?(?: ?(?:wishes|dreams))(?: (?:that )?i (?:had|wrote down|have))? (?:came|have come|come|did come|happened|have happened)(?: true)?(?: so far| already| yet)?|(?:did|have) (?:any(?: of)? )?my (?:wishes|dreams) (?:come|came|happen|happened)(?: true)?(?: yet)?|how often do my (?:wishes|dreams) come true'),
  re('(?:сколько|какие|что)(?: из)?(?: (?:моих|мои))? (?:желани[йяе]|мечт[ыа]?)(?: уже)? (?:сбыл[а-я]+|исполнил[а-я]+)|(?:сбыл[а-я]+|исполнил[а-я]+) ли(?: мои)? (?:желания|мечты)|(?:сколько|какие) (?:сбыл[а-я]+|исполнил[а-я]+)(?: моих| мои)? (?:желани[йяе]|мечт[ыа]?)'),
];
const LIST = [
  re(`what(?:'s| is| things are| all is)(?: still| left| waiting)? on my (?:to-?do |to do |todo |chore |chores )?list${NOW}|(?:show me |read me )?my (?:to-?do |to do |todo |chore )?list${NOW}|what (?:chores|errands|to-?dos|to dos)(?: (?:do i (?:still )?have|are (?:waiting|left|open|there|on my list)|are still waiting|wait|are waiting for me|wait for me))?(?: to do)?${NOW}|(?:what are )?my (?:chores|errands|to-?dos|to dos)${NOW}|what (?:am i|have i been|do i keep) putting off${NOW}|how many (?:chores|things|to-?dos|errands) (?:are|do i (?:still )?have)(?: (?:left|waiting|still))? ?(?:on my (?:to-?do )?list)?${NOW}`),
  re(`что (?:у меня )?(?:сейчас |еще )?(?:в|на) (?:моем )?списке(?: дел)?${NOW_RU}|какие (?:у меня )?(?:есть )?(?:дела|задачи)(?: (?:меня )?(?:ждут|висят|остались|накопились|отложены|в списке))?(?: меня)?${NOW_RU}|мой список(?: дел)?|мои дела|(?:какие дела|что) я (?:все время |все |постоянно |давно )?откладываю${NOW_RU}|сколько (?:у меня )?(?:дел|задач)(?: (?:в списке|ждет|ждут|осталось))?${NOW_RU}`),
];
const MOVING = [
  re("(?:do|did) i (?:still )?(?:expect|think i(?:'ll| will|'d| would)|expect that i(?:'ll| will))(?: to)? (?:move|be moving)(?: (?:house|home|homes|away|again|soon|out|this year|next year|within a year|in the next year|in a year|in the coming year))*|am i expecting to move(?: (?:house|home|again|soon|this year|next year|within a year))*|what did i (?:say|answer) about moving"),
  re('(?:ожидаю|жду|думаю|считаю) ли я,? (?:что )?(?:перееду|переезда|переехать|переезд)(?: (?:в этом году|в следующем году|за год|в ближайший год|скоро))?|что я (?:сказала?|ответила?|говорила?) (?:о|про) переезде?'),
];
/** The letters I wrote to myself, and how to write one. */
const LETTERS = [
  re("(?:(?:show me |where (?:are|is) |open |read (?:me )?|do i have (?:any )?|what (?:about|are) )?(?:the |my |a )?letters? (?:to|for) (?:myself|me|my future self|future me)(?: (?:from last year|from a year ago|open|closed|yet))?)|when (?:does|will|do|can i open|can i read) (?:the |my )?(?:next )?letters?(?: (?:to|for) (?:myself|my future self|future me))?(?: open(?: up)?)?|(?:(?:can i|how do i|how can i|i want to|let me|i'd like to|where (?:do|can) i) )?(?:write|send|leave)(?: down)? (?:(?:a |the )?(?:letter|note|message) (?:to|for) (?:myself(?: in (?:a year|the future|\\d+ years))?|my future self|future me|me in (?:a year|the future|\\d+ years))|(?:to )?my future self(?: a (?:letter|note|message))?|myself a letter)|what did i write (?:to myself|to my future self|in my letter)(?: (?:a year ago|last year|to myself|in a letter))?"),
  re('(?:(?:покажи|открой|где) )?(?:мои |мо[её] |последн(?:ее|ие) )?письм[оа] (?:(?:самой|самому) )?себе(?: (?:в будущее|через год|в будущем))?|когда (?:я )?(?:откро(?:ется|ются|ю)|смогу (?:открыть|прочитать)|можно (?:открыть|прочитать))(?: (?:мо[её]|мои))? письм[оа](?: (?:самой |самому )?себе)?|(?:(?:хочу|можно|как|я хочу) )?(?:написать|оставить|отправить) (?:(?:самой |самому )?себе письмо|письмо (?:самой |самому )?себе|письмо в будущее)(?: (?:в будущее|через год|на год вперед))?|что я писала? (?:самой |самому )?себе(?: (?:год назад|в письме))?'),
];
const PLACES = [
  re("(?:which|what) (?:places?|towns?|cities|city|countries) (?:keeps?|kept) (?:on )?(?:coming (?:up|back)|popping up|showing up)(?: (?:in my (?:searches|posts|life)|for me|lately|recently))*|(?:which|what) (?:places?|towns?|cities|city) do i keep (?:on )?(?:looking up|coming back to|searching(?: for)?|googling|thinking (?:of|about)|writing about|mentioning)(?: (?:lately|recently))?|(?:the )?places (?:that )?keep coming up|where do i keep (?:wanting|thinking of going) (?:to go)?"),
  re('какие (?:места|города|страны) (?:(?:все время|постоянно|часто|все|снова) )*(?:всплывают|повторяются|появляются|возникают|возвращаются)(?: (?:снова|опять|у меня|в моих (?:запросах|постах)))*|какие (?:места|города) я (?:(?:все время|постоянно|часто|все) )*(?:ищу|гуглю|вспоминаю|упоминаю)'),
];
const THEN = '(?<time>(?: (?:in|during|last|this|back in|as of|that|since|before) .+)?)';
const THEN_RU = '(?<time>(?: (?:в|за|летом|зимой|весной|осенью) .+)?)';
/** What I wanted once: the wishes I wrote down then. */
const WISHED = [
  re(`what (?:did|have) i ${VERY}(?:want(?:ed)?|wish(?:ed)? for|dream(?:ed|t)? of)(?: (?:to (?:do|be|have|achieve|try)|(?:from|out of|in) life))?${THEN}|what (?:were|was) my (?:big |biggest )?(?:wish(?:es)?|dreams?|goals?)${THEN.replace('time', 'time2')}|which (?:wishes|dreams) did i (?:have|write(?: down)?)${THEN.replace('time', 'time3')}`),
  re(`(?:чего|что) я ${VERY_RU}(?:хотел[аи]?|желал[аи]?)(?: (?:сделать|успеть|достичь|попробовать))?(?: (?:от|в) жизни)?${THEN_RU}|о ч[её]м я ${VERY_RU}мечтал[аи]?${THEN_RU.replace('time', 'time2')}|(?:какие|что за) (?:у меня )?были (?:желания|мечты)${THEN_RU.replace('time', 'time3')}`),
];
const FIRST_WISH = [
  re("(?:when did i (?:write(?: down)?|have|make|add) my (?:very )?first (?:wish|dream)|(?:what(?:'s| was| is) )?my (?:very )?(?:first|oldest|earliest) (?:wish|dream)(?: (?:i (?:wrote|had|made)(?: down)?|here))*)"),
  re('(?:(?:какое|когда) (?:у меня )?(?:было )?)?мо[её] (?:самое )?первое желание|когда я записал[аи]? (?:мо[её] )?первое желание'),
];
/** What I was afraid of once: the worries whose day is over. The closed ones stay closed. */
const FEARED = [
  re(`(?:what|which things) (?:was|were|have) i ${VERY}(?:been )?(?:afraid|scared|worried|nervous|anxious|terrified|dreading)(?: (?:of|about))?${THEN}|what did i ${VERY}(?:fear|worry about|dread|be afraid of)${THEN.replace('time', 'time2')}|(?:what were )?my (?:old|past) (?:fears|worries)`),
  re(`чего я ${VERY_RU}(?:боял(?:ась|ся|ись)|опасал(?:ась|ся|ись))${THEN_RU}|(?:о ч[её]м|из-за чего|из за чего) я ${VERY_RU}(?:волновал(?:ась|ся|ись)|переживал[аи]?|беспокоил(?:ась|ся|ись)|тревожил(?:ась|ся|ись))${THEN_RU.replace('time', 'time2')}|мои (?:старые|прошлые|прежние) страхи`),
];
const TELL = [
  re('how (?:many times|often) (?:did|have|do|had) i (?:ever )?(?:tell|told|retell|retold|mention(?:ed)?)(?: (?:people|everyone|everybody|anyone|them))?(?: (?:about|of))? (?<what>.+?)'),
  re('(?:сколько раз|как часто) я (?:уже )?(?:рассказ|пересказ|упомина|вспомина)\\p{L}+ (?:(?:про|о|об|обо|историю|историю про|историю о|историю об|ту|эту) )*(?<what>.+?)'),
];

const answered = (say: string, more: Partial<Extract<Reply, { kind: 'answer' }>> = {}): Reply => ({ kind: 'answer', say, from: 'mine', lines: [], rest: [], sure: true, apart: true, ...more });
const day = (at: string, today: string, russian: boolean): string => {
  const said = when(at);
  if (russian) return at.slice(0, 4) === today.slice(0, 4) ? ru.date(said).replace(/ \d{4}$/u, '') : ru.date(said);
  return `${MONTH_NAMES[Number(at.slice(5, 7)) - 1]} ${Number(at.slice(8, 10))}${at.slice(0, 4) === today.slice(0, 4) ? '' : `, ${at.slice(0, 4)}`}`;
};
const bare = (text: string) => text.trim().replace(/\s+/gu, ' ').replace(/[.…]+$/u, '');
const quoted = (text: string, russian: boolean) => (russian ? `«${bare(text)}»` : `“${bare(text)}”`);
/** "“Learn to sail”, “A cat” and 6 more": three at most by their names. */
function named(texts: string[], all: number, russian: boolean): string {
  const some = texts.slice(0, all === 4 && texts.length === 4 ? 4 : 3).map((text) => quoted(text, russian));
  const more = all - some.length;
  const said = more > 0 ? [...some, russian ? `ещё ${more}` : `${more} more`] : some;
  return russian ? ru.inWords(said) : joined(said);
}

/** What is said of what I dread: how many are closed and until when. Null when nothing of mine is written there. */
function dreadSaid(all: Dread[], today: string, russian: boolean): string | null {
  const closed = closedOnes(all);
  const until = (one: Dread) => day(one.opens, today, russian);
  if (closed.length) {
    const same = closed.every(({ opens }) => opens === closed[0].opens);
    // the one that opened comes first, as on Me: "One is open again"
    if (askedToday(all, today)) {
      const n = closed.length;
      const first = n > 1 && !same;
      return russian ? `Одно открылось. Ещё ${n === 1 ? 'одно закрыто' : `закрыто: ${n}, ${first ? 'первое' : 'все'}`} до ${until(closed[0])}.` : `One is open again. ${n === 1 ? 'One more is' : `${n} more are`} closed${first ? ', the first' : ''} until ${until(closed[0])}.`;
    }
    if (closed.length === 1) return russian ? `Одно закрыто до ${until(closed[0])}. До этого дня написанное не откроется.` : `One is closed until ${until(closed[0])}. What I wrote stays closed until then.`;
    return russian ? `Закрыто: ${closed.length}, ${same ? 'все' : 'первое'} до ${until(closed[0])}. До своего дня написанное не откроется.`
      : `${closed.length} are closed, ${same ? 'all' : 'the first'} until ${until(closed[0])}. What I wrote stays closed until then.`;
  }
  if (!all.length) return null;
  if (askedToday(all, today)) return russian ? 'Закрытого сейчас нет. Одно открылось.' : 'Nothing is closed now. One is open again.';
  const count = better(all);
  return russian ? `Закрытого сейчас нет.${count ? ` Из ${count.all} записанных страхов ${count.yes} прошли лучше, чем мне казалось.` : ''}` : `Nothing is closed now.${count ? ` ${betterWords(count)}` : ''}`;
}

/** "What is on my list?": what waits, by its names, the longest waiting first. */
function listSaid(all: Chore[], mine: Mine, today: string, russian: boolean): string {
  const told = ({ apart, text }: Chore) => !apart && !inDanger(text, 'chore', mine); // the page keeps the others folded
  const clock = runningChore(all);
  const waits = openChores(all, today).filter((one) => one !== clock);
  const texts = waits.filter(told).map(({ text }) => text);
  const first = clock && told(clock) ? (russian ? `Идёт время: ${quoted(clock.text, true)}. ` : `The clock is running: ${quoted(clock.text, false)}. `) : '';
  const [later] = laterChores(all, today);
  if (!waits.length) {
    if (first) return first.trim();
    const back = later ? (russian ? ` Одно вернётся ${day(later.back as string, today, true)}.` : ` One comes back on ${day(later.back as string, today, false)}.`) : '';
    return russian ? `Сейчас в списке ничего не ждёт.${back}` : `Nothing waits on my list now.${back}`;
  }
  const n = waits.length;
  const list = texts.length ? named(texts, n, russian) : '';
  if (russian) return `${first}В списке ${n} ${ru.plural(n, 'дело', 'дела', 'дел')}${list ? `${n > 1 ? ' (сначала то, что ждёт дольше)' : ''}: ${list}` : ''}.`;
  return `${first}${n === 1 ? 'One thing waits' : `${n} things wait`} on my list${list ? `${n > 1 ? ', the longest first' : ''}: ${list}` : ''}.`;
}

/** Whether what I typed names a story of mine: every word of its name is in it, and nothing else but words like "story". */
function storyAsked(what: string, stories: Story[]): Story | null {
  const said = lookFor(what);
  const fits = stories.filter(({ name }) => {
    const own = lookFor(name);
    return own.length > 0 && said.length > 0 && said.every((some) => own.some((other) => other.some((word) => some.includes(word))));
  });
  return fits.length === 1 ? fits[0] : (fits.find(({ name }) => wordsIn(name).join(' ') === wordsIn(what).join(' ')) ?? null);
}

function toldSaid({ days, often }: Times, today: string): string {
  if (!days.length) return 'Пока не нашлось.';
  if (often) return 'В моих словах больше чем в 60 разных днях.';
  const first = days[days.length - 1].day;
  const n = days.length;
  if (n === 1) return `Один раз, ${first.length === 10 ? day(first, today, true) : first}.`;
  return `${n} ${ru.plural(n, 'раз', 'раза', 'раз')} ${first.slice(0, 4) === days[0].day.slice(0, 4) ? `в ${first.slice(0, 4)} году` : `с ${first.slice(0, 4)} года`}.`;
}

const SAID_RU: Record<Move['said'], string> = { yes: 'да', no: 'нет', unsure: 'не знаю' };

/**
 * The answer from one of my pages, or null when the question is another one. `written` is what Ask found before in my own lines for
 * "What do I want?" and "What am I afraid of?" (plan.ts, self.ts): those lines still stand under it.
 */
export function aboutMyPages(question: string, { pages, mine, today }: LeadLife, written: () => Reply | null = () => null): Reply | null {
  if (!pages) return null;
  const q = tidy(question).replace(/,/gu, '');
  const russian = ru.isCyrillic(q);
  const asks = (some: RegExp[]) => some[+russian].exec(q);

  if (asks(BETTER)) {
    const count = better(pages.dreads());
    return count ? answered(russian ? `Из ${count.all} записанных страхов ${count.yes} прошли лучше, чем мне казалось.` : betterWords(count), { open: 'dread' }) : null;
  }
  if (asks(DREAD) || asks(AFRAID)) {
    const said = dreadSaid(pages.dreads(), today, russian);
    if (asks(AFRAID)) {
      const wrote = written();
      if (wrote?.kind === 'answer') return said && closedOnes(pages.dreads()).length ? { ...wrote, say: `${wrote.say} ${said}`, open: 'dread' } : wrote;
      if (!said) return wrote;
    }
    return answered(said ?? (russian ? 'Здесь пока ничего не записано.' : "Nothing I'm worried about is written down here."), { open: 'dread' });
  }

  if (asks(CAME)) {
    const all = pages.wishes();
    if (!all.length) return null;
    const came = happened(all);
    if (!came.length) return answered(russian ? 'Пока ни одно не отмечено как сбывшееся.' : 'None of them is marked as happened yet.', { open: 'wishes' });
    const n = came.length;
    const count = cameTrue(all, today);
    if (russian) return answered(`${ru.plural(n, 'Сбылось', 'Сбылись', 'Сбылось')} ${n}: ${named(came.map(({ text }) => text), n, true)}.${count ? ` Из ${count.count.all}, записанных хотя бы два года назад, за два года ${ru.plural(count.count.yes, 'сбылось', 'сбылись', 'сбылось')} ${count.count.yes}.` : ''}`, { open: 'wishes' });
    return answered(`${n === 1 ? 'One' : n} came true: ${named(came.map(({ text }) => text), n, false)}.${count ? ` ${cameTrueWords(count)}` : ''}`, { open: 'wishes' });
  }
  if (asks(WISH) || asks(FIRST_STEP)) {
    const all = pages.wishes();
    const some = wanted(all);
    const steps = some.filter(({ step }) => step);
    if (asks(FIRST_STEP)) return !steps.length ? null : answered(steps.map(({ text, step }) => (russian ? `Первый шаг к «${text}»: ${step}` : `My first step to “${text}”: ${step}`).replace(/(?<![.!?…])$/u, '.')).join(' '), { open: 'wishes' });
    if (!some.length) return null; // what I wrote elsewhere about what I want, if anything (plan.ts)
    const wrote = written();
    const lines = wrote?.kind === 'answer' ? { lines: wrote.lines, rest: wrote.rest } : {};
    const n = some.length;
    const list = named(some.map(({ text }) => text), n, russian);
    if (russian) return answered(`${n === 1 ? 'Моё большое желание' : 'Мои большие желания, сначала последние'}: ${list}.`, { ...lines, open: 'wishes' });
    return answered(`${n === 1 ? 'One big thing I want' : 'The big things I want, the latest first'}: ${list}.`, { ...lines, open: 'wishes' });
  }

  const inTime = (on: string, times: ReturnType<typeof timesIn>['times']) => { const n = Number(on.slice(0, 4)) * 12 + Number(on.slice(5, 7)) - 1; return !times.length || times.some(([, from, until]) => n >= from && n <= until); };
  if (asks(FIRST_WISH)) {
    const first = pages.wishes().filter(({ apart, away, gone }) => !apart && !away && !gone).sort((a, b) => (a.on < b.on ? -1 : 1))[0];
    if (!first) return null;
    return answered(russian ? `Моё первое желание здесь: ${quoted(first.text, true)}, ${day(first.on, today, true)}.` : `My first wish here is ${quoted(first.text, false)}, from ${day(first.on, today, false)}.`, { open: 'wishes' });
  }
  const wished = asks(WISHED);
  if (wished) {
    const { times, vague } = timesIn(q, today);
    const all = pages.wishes().filter(({ on, apart, away, gone }) => !apart && !away && !gone && inTime(on, times));
    // "What did I want?" with no time is asked about now, or about something else
    if (vague || !times.length || !all.length) return null;
    const came = happened(all);
    const n = all.length;
    const then = times.length === 1 ? (russian ? ru.during(times[0][1], times[0][2]) : `${times[0][0].includes(' to ') ? 'from' : 'in'} ${times[0][0]}`) : russian ? 'тогда' : 'then';
    const list = named(all.map(({ text }) => text), n, russian);
    const true_ = came.length ? (russian ? ` ${ru.plural(came.length, 'Сбылось', 'Сбылись', 'Сбылось')}: ${named(came.map(({ text }) => text), came.length, true)}.` : ` ${came.length === n && n > 1 ? (n === 2 ? 'Both' : 'All of them') : named(came.map(({ text }) => text), came.length, false)} came true.`) : '';
    return answered(russian ? `${capital(then)} ${n === 1 ? 'записано желание' : 'записаны желания'}: ${list}.${true_}` : `${capital(then)} I wrote down ${n === 1 ? 'that I wanted' : 'these wishes'}: ${list}.${true_}`, { open: 'wishes' });
  }
  const feared = asks(FEARED);
  if (feared) {
    const { times, vague } = timesIn(q, today);
    const all = pages.dreads().filter(({ on, closed, apart, opens }) => !apart && !closed && opens <= today && inTime(on, times)).sort((a, b) => (a.on < b.on ? 1 : -1));
    if (vague || !all.length) return null;
    const count = better(all);
    return answered(`${russian ? 'Мои записанные страхи, сначала последние' : 'What I was worried about, the latest first'}: ${named(all.map(({ text }) => text), all.length, russian)}.${count ? ` ${russian ? `Из ${count.all} прошли лучше, чем мне казалось: ${count.yes}.` : betterWords(count)}` : ''}`, { open: 'dread' });
  }

  if (asks(LIST)) return answered(listSaid(pages.chores(), mine, today, russian), { open: 'waiting' });

  if (asks(MOVING)) {
    const all = pages.moves();
    const open = waiting(all);
    if (open) return answered(russian ? `Мой ответ ${day(open.on, today, true)}: «${SAID_RU[open.said]}». ${capital(day(askOn(open), today, true))} я смогу сказать, как вышло.` : `${saidWords(open, today)}. ${askWords(open, today)}`, { open: 'move' });
    const [last] = all;
    if (!last) return answered(russian ? 'Ответа здесь пока нет.' : 'I haven’t answered that here yet.', { open: 'move' });
    return answered(russian ? `Для года впереди ответа пока нет. В прошлый раз, ${day(last.on, today, true)}, мой ответ был «${SAID_RU[last.said]}», а вышло так: ${last.came === 'yes' ? 'переезд был' : 'переезда не было'}.`
      : `I haven’t answered it for the year ahead. The last time, on ${day(last.on, today, false)}: ${thenWords(last)}.`, { open: 'move' });
  }

  if (asks(LETTERS)) {
    const all = pages.letters();
    const [open, closed] = [unread(all), sealed(all)];
    const read = all.find(({ seen }) => seen);
    const until = closed.length ? day(closed[0].opens, today, russian) : '';
    const say = russian
      ? [open.length ? (open.length === 1 ? 'Одно письмо открыто, его ещё не читали.' : `Открытых писем: ${open.length}.`) : '', closed.length === 1 ? `${open.length ? 'Ещё одно закрыто' : 'Моё письмо себе закрыто'} до ${until}.` : closed.length ? `Закрыто: ${closed.length}, первое до ${until}.` : '', read && !open.length ? `Последнее прочитанное написано ${day(read.on, today, true)}.` : '']
      : [open.length ? (open.length === 1 ? 'One letter is open, and I haven’t read it yet.' : `${open.length} letters are open.`) : '', closed.length === 1 ? `${open.length ? 'One more is' : 'My letter to myself is'} closed until ${until}.` : closed.length ? `${closed.length} are closed, the first until ${until}.` : '', read && !open.length ? `The last one I read is from ${day(read.on, today, false)}.` : ''];
    return answered(say.filter(Boolean).join(' ') || (russian ? 'Здесь пока нет ни одного. Письмо, написанное сейчас, откроется через год.' : 'There is none yet. One that I write now opens in a year.'), { open: 'letters' });
  }

  if (asks(PLACES)) {
    const some = pages.places();
    if (!some) return answered(russian ? 'Для этого есть своя страница.' : 'They have a page of their own.', { from: 'data', open: 'wanted' });
    if (!some.length) return answered(russian ? 'Сейчас ни одно место не повторяется.' : 'No place keeps coming up now.', { from: 'data', open: 'wanted' });
    const names = some.slice(0, 5).map(({ name }) => (russian ? ru.placeRu(name) : name));
    const months = [...new Set(some[0].months)].map((month) => (russian ? ru.IN_MONTHS[Number(month.slice(5, 7)) - 1] : MONTH_NAMES[Number(month.slice(5, 7)) - 1]));
    const one = names.length === 1; // its name isn't said twice
    if (russian) return answered(`${one ? '' : `${ru.inWords(names)}. `}${names[0]}: в ${ru.inWords(months)}.`, { from: 'data', open: 'wanted' });
    return answered(`${one ? '' : `${joined(names)}. `}${names[0]} came up in ${joined(months)}.`, { from: 'data', open: 'wanted' });
  }

  const what = asks(TELL)?.groups?.what;
  const story = what ? storyAsked(what, pages.stories()) : null;
  if (story) {
    if (heldBack(story)) return answered(russian ? 'У этой истории есть своя страница.' : 'That story has a page of its own.', { open: 'told', openId: story.id });
    const times = pages.told(story);
    return answered(russian ? toldSaid(times, today) : `${timesWords(times)}.`, { from: 'chats', open: 'told', openId: story.id });
  }
  return null;
}
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
