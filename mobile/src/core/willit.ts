// "Will I move this year?", "Will my wishes come true?", "Will it be as bad as I think?", "Will an old friend write back?",
// «Сбудутся ли мои желания?»: what the pages about what is ahead of me say about it, where Ask itself has no answer. Nobody can know,
// so what it says is how it went before: my own counts (wishes.ts, dread.ts, silence.ts), and for a move what I expect and how it went
// for people who said the same (move.ts). Without such a count the answer stays "I don't know yet".
//
// What tells of a death, an illness or a parting gets no count here: "Will the chemo be as bad as I think?" is not a thing to say
// "6 went better" to. And no count is said of a person by name: "Will Daniel write back?" is told when we last wrote (future.ts).
//
// In English and Russian. Phone-only.

import { hard } from './ahead-me.ts';
import { tidy } from './again.ts';
import { joined, MONTH_NAMES } from './dates.ts';
import { better, betterWords } from './dread.ts';
import type { From, LeadLife, Page, Reply } from './lead.ts';
import { askWords, hasNumbers, saidWords, study, thenWords, waiting } from './move.ts';
import { stayOrGo } from './stayorgo.ts';
import type { WantedPlace } from './wanted.ts';
import { cameTrue, cameTrueWords } from './wishes.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const EVER = '(?:(?:ever|really|actually|probably|finally|all|still) )*';
const WHEN = "(?: (?:house|home|homes|away|again|soon|out|one day|some day|someday|this year|next year|within a year|in the next year|in a year|in the coming year|(?:in|this|next) (?:spring|summer|fall|autumn|winter)|in 20\\d\\d))*";
const WISHES = [
  re(`(?:will|are) (?:any of |some of |all of )?(?:my |the )?(?:big |biggest )?(?:wish|wishes|dream|dreams)(?: (?:that )?i (?:have|wrote down))? ${EVER}(?:going to )?${EVER}(?:come true|happen|work out)|will i ${EVER}(?:get|do|have) (?:what|everything|all|the things|the big things) (?:that )?i ${EVER}(?:want|wish for|wished for|dream of|wanted)(?: to do)?`),
  re('(?:сбудутся|сбудется|исполнятся|исполнится)(?: ли)?(?: когда-нибудь)?(?: мои| моя| моё| мое)? (?:желани[яе]|мечт[аы])|(?:мои |моя |моё |мое )?(?:желани[яе]|мечт[аы]) (?:когда-нибудь )?(?:сбудутся|сбудется|исполнятся|исполнится)'),
];
const AS_BAD = [
  re(`(?:will|is) (?:it|this|that|tomorrow|today|the .+|my .+) (?:going to )?${EVER}be ${EVER}(?:as|that|so|this) (?:bad|awful|terrible|hard|scary|horrible|painful)(?: as (?:i|i'm|i am)(?: ${EVER}(?:think|fear|feared|expect|imagine|thinking|afraid|imagining|feel))?(?: it (?:is|will be))?)?|how bad will (?:it|this|that|tomorrow|the .+|my .+) ${EVER}be`),
  re('(?:будет ли |неужели )?(?:это |все |всё )?(?:и правда |действительно )?(?:будет )?(?:так|настолько)(?: же)? (?:плохо|ужасно|страшно|тяжело), как я (?:думаю|боюсь|представляю)|насколько (?:плохо|страшно) (?:это )?будет'),
];
const MOVE = [
  re(`(?:when will|will|am) i ${EVER}(?:going to |gonna )?${EVER}(?:move|be moving|relocate|change homes|moving)${WHEN}|will i (?:have|get) a new (?:home|address|place)${WHEN}`),
  re('(?:я )?(?:перееду|переезжаю)(?: ли)?(?: я)?(?: (?:в этом году|в следующем году|за год|в ближайший год|скоро|когда-нибудь|снова|опять|в 20\\d\\d(?: году)?))*'),
];
const ANYONE = "(?:they|people|someone|somebody|anyone|anybody|friends|(?:an?|the|my|any|some) (?:old )?friends?|old friends?|someone (?:i haven't written to in (?:years|a long time|a while)|from (?:the past|my past|years ago|long ago)))";
const ANYONE_RU = '(?:они|люди|кто-нибудь|кто-то|(?:мой |моя |мои )?(?:старый |старая |старые )?(?:друг|подруга|друзья|подруги))';
const IF_RU = '(?:,? если я (?:напишу|первой напишу|первым напишу|напишу первой|напишу первым))?';
const BACK = [
  re(`(?:will|would|do) ${ANYONE} ${EVER}(?:write|text|answer|reply|respond|message|write to|get)(?: to)?(?: me)?(?: back)?(?: to me)?(?: (?:if|when) i (?:write|text|message|reach out)(?: to)?(?: them| him| her)?(?: first)?| after (?:a |such a |so |all this )?(?:long )?(?:silence|time|while|years))*`),
  re(`${ANYONE_RU} (?:мне )?(?:ответ(?:ит|ят)|напиш(?:ет|ут) в ответ)(?: ли)?(?: мне)?${IF_RU}|ответ(?:ит|ят)(?: ли)?(?: мне)? ${ANYONE_RU}${IF_RU}`),
];

const answered = (say: string, open: Page, from: From = 'mine'): Reply => ({ kind: 'answer', say, from, lines: [], rest: [], sure: true, apart: true, open });
const small = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Whether a question asks if I'll move: a day I wrote down for it comes first (asked.ts). */
export const asksMove = (question: string): boolean => { const q = tidy(question); return MOVE[+ru.isCyrillic(q)].test(q); };

/** What a page says to the question, or null. */
export function foretold(question: string, life: LeadLife): Reply | null {
  const { pages, today } = life;
  if (hard(question)) return null;
  const said = stayOrGo(question, life);
  if (said || !pages) return said;
  const q = tidy(question).replace(/,(?= если)/gu, '');
  const russian = ru.isCyrillic(q);
  const asks = (some: RegExp[]) => some[+russian].exec(q);

  if (asks(WISHES)) {
    const count = cameTrue(pages.wishes(), today);
    if (!count) return null;
    const { all, yes } = count.count;
    return answered(russian ? `Какие из них, знать нельзя. Из ${all}, записанных хотя бы два года назад, за два года ${ru.plural(yes, 'сбылось', 'сбылись', 'сбылось')} ${yes}.` : `Nobody can know which. ${cameTrueWords(count)}`, 'wishes');
  }
  if (asks(AS_BAD)) {
    const count = better(pages.dreads());
    return count && count.yes * 2 >= count.all ? answered(russian ? `Из ${count.all} записанных страхов ${count.yes} прошли лучше, чем мне казалось.` : betterWords(count), 'dread') : null;
  }
  if (asks(MOVE)) {
    const all = pages.moves();
    const born = pages.born();
    const open = waiting(all);
    if (open) {
      const found = study(born, open.said, today);
      if (russian) return answered(`Мой ответ на это уже есть.${found ? ` Из ста человек моего возраста, которые ответили так же, новый адрес появился у ${found.count.yes}.` : ''}`, 'move', found ? 'others' : 'mine');
      return answered(`${saidWords(open, today)}. ${found ? found.words : askWords(open, today)}`, 'move', found ? 'others' : 'mine');
    }
    const [last] = all;
    if (russian) return answered('Этого пока нельзя знать. Сначала отвечаю я, а потом видно, как вышло у людей, которые ответили так же.', 'move', 'app');
    const then = hasNumbers(born, today) === false ? 'I say what I expect, and in a year it asks me how it went.' : 'I say what I expect first. Then I see how many of the people who said the same moved.';
    return answered(`Nobody can know that yet. ${then}${last ? ` The last time ${small(thenWords(last)).replace(/^i /u, 'I ')}.` : ''}`, 'move', last ? 'mine' : 'app');
  }
  if (asks(BACK)) {
    const words = pages.wroteFirst();
    if (!words) return null;
    return answered(russian ? `Первых сообщений после долгого молчания у меня ${words.all}. В тот же день ответили на ${words.sameDay}.` : words.words, 'silence');
  }
  return null;
}

/** "Lisbon keeps coming up in what I look up and write, in November, December and January.": said after "No trip is written down yet". */
export function keepsComing({ name, months }: Pick<WantedPlace, 'name' | 'months'>, russian: boolean): string {
  const of = [...new Set(months)].map((month) => Number(month.slice(5, 7)) - 1);
  if (russian) return `В запросах и постах повторяется ${ru.placeRu(name)}: в ${ru.inWords(of.map((month) => ru.IN_MONTHS[month]))}.`;
  return `${name} keeps coming up in what I look up and write: in ${joined(of.map((month) => MONTH_NAMES[month]))}.`;
}
