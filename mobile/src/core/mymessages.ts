// "How many messages did I send this year?", «Сколько сообщений я написала в 2024?»: only mine, and theirs after them. The count of the
// search is both together. With somebody named it is told by self.ts.
//
// Phone-only.

import { tidy } from './again.ts';
import { monthNumber, timesIn } from './ask.ts';
import { careOf } from './chapters.ts';
import { count, thousands } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { dayAsked } from './theday.ts';
import * as ru from './words.ts';

const TIME = '(?<time>(?: (?:in|during|before|after|until|this|last|over|since|so far|from|between|altogether|total|overall|per|a)(?!\\p{L}).*)?)';
const TIME_RU = '(?<time>(?: (?:в|за|с|до|после|на|этой|этим|прошл\\p{L}+|летом|зимой|весной|осенью|всего)(?!\\p{L}).*)?)';
const SENT = new RegExp(`^how many (?:messages|texts|text messages|dms) (?:did|have) i (?:send|sent|write|written|text|texted|type|typed)(?: out)?${TIME}$`, 'u');
const GOT = new RegExp(`^how many (?:messages|texts|text messages|dms) (?:did|have) i (?:get|got|gotten|receive|received)${TIME}$`, 'u');
const SENT_RU = new RegExp(`^сколько (?:всего )?(?:сообщений|смс) я (?:всего )?(?:написал[аи]?|отправил[аи]?|послал[аи]?|пишу)${TIME_RU}$`, 'u');
const GOT_RU = new RegExp(`^сколько (?:всего )?(?:сообщений|смс) (?:я (?:всего )?получил[аи]?|мне (?:пришло|написали|прислали|отправили))${TIME_RU}$`, 'u');

export function aboutMyMessages(question: string, life: LeadLife): Reply | null {
  if (!life.sent?.size || !life.months) return null;
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const sent = (russian ? SENT_RU : SENT).exec(q);
  const got = sent ? null : (russian ? GOT_RU : GOT).exec(q);
  const time = (sent ?? got)?.groups?.time;
  // with no time at all it is told by self.ts, and a day has no count of its own (theday.ts)
  if (!time?.trim() || (dayAsked(question, life.today)?.groups.flat().length ?? 99) < 28) return null;
  const { times, vague } = timesIn(q, life.today);
  if (vague || times.length > 1 || (time.trim() && !times.length && !/^(?: (?:so far|altogether|total|in total|overall|всего))+$/u.test(time))) return null;
  const within = (month: string) => { const n = monthNumber(`${month}-01`); return (!times.length || (n >= times[0][1] && n <= times[0][2])) && !careOf(life.mine, month); };
  let [mine, all] = [0, 0];
  for (const [month, n] of life.sent) if (within(month)) mine += n;
  for (const [month, { talk }] of life.months) if (within(month)) for (const [, n] of talk) all += n;
  const theirs = all - mine;
  if (!all || !mine || theirs < 0) return null;
  const head = times.length ? (russian ? ru.during(times[0][1], Math.min(times[0][2], monthNumber(life.today))).replace(/^./u, (letter) => letter.toUpperCase()) : /^(?:before|after|since|until|between|from) /u.test(times[0][0]) ? times[0][0].replace(/^./u, (letter) => letter.toUpperCase()) : `${times[0][0].includes(' to ') ? 'From' : 'In'} ${times[0][0]}`) : '';
  const [a, b] = [mine, theirs].map((n) => (russian ? `${ru.thousandsRu(n)} ${ru.plural(n, 'сообщение', 'сообщения', 'сообщений')}` : count(n, 'message')));
  const say = russian
    ? sent ? `${head ? `${head} моих` : 'Моих'} сообщений ${ru.thousandsRu(mine)}, а мне написали ${ru.thousandsRu(theirs)}.` : `${head ? `${head} мне` : 'Мне'} написали ${b}, моих ${ru.thousandsRu(mine)}.`
    : sent ? `${head ? `${head} I` : 'I'} wrote ${a} and got ${thousands(theirs)}.` : `${head ? `${head} I` : 'I'} got ${b} and wrote ${thousands(mine)}.`;
  return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true };
}
