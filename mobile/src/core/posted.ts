// "What did I post last summer?", «Что я постила в мае?»: my posts from a time that is asked for, how many there are and the newest of them.
// A single day or week is told by theday.ts, and a time after the newest post by afterend.ts.
//
// Phone-only.

import { quote } from './again.ts';
import { careHidden, monthNumber, timesIn, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const POSTED = /^(?:so |and )?(?:what (?:all )?(?:did|have) i (?:ever )?(?:post|posted|tweet|tweeted|publish|published|share|shared)|(?:show (?:me )?|list )?(?:all )?my (?:facebook |instagram |x )?(?:posts|tweets))(?!\p{L})/iu;
const POSTED_RU = /^(?:а |и )?(?:что я (?:за)?(?:пост|публик|выклад|вылож|опублик)\p{L}+|(?:покажи )?(?:все )?мои (?:посты|публикации))(?!\p{L})/iu;

export function postedThen(question: string, life: LeadLife, marks: Marks): Reply | null {
  const said = question.trim().replace(/[’‘]/gu, "'");
  if (!POSTED.test(said) && !POSTED_RU.test(said)) return null;
  const { times } = timesIn(question, life.today);
  if (times.length !== 1) return null;
  const russian = ru.isCyrillic(question);
  const [name, from, until] = times[0];
  const hide = careHidden(marks, question, life.today);
  const month = (day: string) => monthNumber(day);
  const posts = life.found.filter((entry: Entry) => / post$/u.test(entry.kind) && entry.day <= life.today && month(entry.day) >= from && month(entry.day) <= until && !hide?.(entry)).sort((a, b) => (a.day < b.day ? 1 : -1));
  if (!posts.length) return null;
  const [newest, ...rest] = posts;
  const n = posts.length;
  const during = russian ? ru.during(from, until) : `${name.includes(' to ') ? 'from' : 'in'} ${name}`;
  const day = russian ? ru.date(when(newest.day)) : when(newest.day);
  const say = russian
    ? `${during[0].toUpperCase()}${during.slice(1)} здесь ${n} ${ru.plural(n, 'пост', 'поста', 'постов')}. ${n === 1 ? 'Он' : 'Последний'} от ${day}: ${quote(newest.text, true)}`
    : `I wrote ${n === 1 ? 'one post' : `${n} posts`} ${name.startsWith('before ') ? name : during}. ${n === 1 ? 'It' : 'The newest'} is from ${day}: ${quote(newest.text, false)}`;
  return { kind: 'answer', say, from: 'post', lines: rest.slice(0, 3), rest: rest.slice(3, 9), sure: true };
}
