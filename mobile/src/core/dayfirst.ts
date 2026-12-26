// "Saturday what do I have", «в среду что», «я в субботу занята», «у меня в субботу есть что нибудь»: what is written down for one day, a
// week or a month ahead, whatever the order of the words. Only when every word is one of these: one time, a word that asks, and words
// like "do I have" and «у меня» around them. "This Saturday" on a Saturday is today. Phone-only.

import * as ru from './words.ts';

const list = (words: string) => new Set(words.split(/\s+/u));

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const TIME = new RegExp(`(?<= )(?:(?:on|for|in|over|during) )?(?:(?:the|my|(this|coming)|(next|following)) )?(?:(${DAYS.join('|')})|(today|tonight|tomorrow|weekend|week|month))(?= )`, 'gu');
const ASKS = list("what what's whats anything something any plans plan free busy");
const AROUND = list(`and so but ok hey is are am 's do have got i we me my our there going happening doing up on for in scheduled planned written down calendar schedule agenda morning afternoon evening night to`);

const DAYS_RU = ['воскресень[ея]', 'понедельник', 'вторник', 'сред[уа]', 'четверг', 'пятниц[уа]', 'суб+от[уа]'];
const ON_RU = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];
const TIME_RU = new RegExp(`(?<= )(?:(во?|на) )?(?:(?:(эт(?:у|от|и|их|ой|ом|о))|((?:следующ|ближайш|предстоящ)\\p{L}+)) )?(?:(${DAYS_RU.join('|')})|(послезавтра|завтра|сегодня|выходны[ех]|недел[юе]|месяце?))(?= )`, 'gu');
const ASKS_RU = /^(?:что|чего|есть|какие|ли|план|планы|планов|свобод(?:на|ен|ны)|занят[аы]?)$/u;
const AROUND_RU = list('а и ну так я мы у меня нас мне нам мои наши там же вообще нибудь то либо дела дел делаю делаем намечается намечаются намечено запланировано запланирована запланированы назначено предстоит ждет записано будет по в на календаре расписанию расписании утром днем вечером');

/** The usual question for it: "What are my plans for Saturday?", «Что у меня в субботу?», or null when it asks for more, or for what is over. */
export function plansThen(question: string, today: string): string | null {
  if (question.length > 70 || /\d/u.test(question)) return null;
  const russian = ru.isCyrillic(question);
  const q = ` ${(question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').match(/[\p{L}']+/gu) ?? []).join(' ')} `;
  const times = [...q.matchAll(russian ? TIME_RU : TIME)];
  if (times.length !== 1) return null;
  const [time] = times;
  const rest = `${q.slice(0, time.index)}${q.slice(time.index + time[0].length)}`.trim().split(/\s+/u).filter(Boolean);
  const asks = (word: string) => (russian ? ASKS_RU.test(word) : ASKS.has(word));
  if (!rest.some(asks) || !rest.every((word) => asks(word) || (russian ? AROUND_RU : AROUND).has(word))) return null;
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  /** the day stands before what is asked */
  const first = !q.slice(0, time.index).trim().split(/\s+/u).some(asks);
  if (russian) {
    const [, by, near, later, named, other] = time;
    if (named) {
      const n = DAYS_RU.findIndex((day) => new RegExp(`^${day}$`, 'u').test(named));
      if (near && n === weekday) return 'Какие у меня планы на сегодня?';
      return `Что у меня ${n === 2 ? 'во' : 'в'} ${later?.startsWith('следующ') ? `${n === 0 ? 'следующее' : n === 3 || n > 4 ? 'следующую' : 'следующий'} ` : ''}${ON_RU[n]}?`.replace('во следующ', 'в следующ');
    }
    // «в неделю» and «в месяц» are how often
    if (/^(?:недел|месяц)/u.test(other) && by !== 'на' && !near && !later) return null;
    const next = !!later;
    if (/^(?:сегодня|завтра|послезавтра)$/u.test(other)) return first ? `Какие у меня планы на ${other}?` : null;
    if (/^выходн/u.test(other)) return `Какие у меня планы на ${next ? 'следующие ' : ''}выходные?`;
    if (/^недел/u.test(other)) return `Какие у меня планы на ${next ? 'следующую' : 'эту'} неделю?`;
    // a month with nothing in it is told with what it was like in other years, where it isn't asked for plans
    return first || rest.some((word) => word.startsWith('план')) ? `Какие у меня планы на ${next ? 'следующий' : 'этот'} месяц?` : null;
  }
  // "what do I do on Saturday" is what I usually do, and "I have plans Saturday" is told
  if (/ do (?:i|we) do /u.test(q) || (/(?<! do| am| are) (?:i|we) (?:am|are|have|got) /u.test(q) && !/ what(?:'s|s)? /u.test(q))) return null;
  const [, near, later, named, other] = time;
  if (named) return near && DAYS.indexOf(named) === weekday ? 'What are my plans for today?' : `What are my plans for ${later ? 'next ' : ''}${named[0].toUpperCase()}${named.slice(1)}?`;
  if (/^to/u.test(other)) return first ? `What are my plans for ${other === 'tomorrow' ? other : 'today'}?` : null;
  if (other === 'month' && !near && !later) return null;
  if (!first && !/^ (?:so |and |but |ok |hey )*(?:anything|something|any(?! plans)|free|busy)/u.test(q)) return null;
  return `What are my plans for ${later ? 'next' : 'this'} ${other}?`;
}
