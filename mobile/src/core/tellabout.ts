// "Tell me about Bergen", "What do I know about the bakery course?", «Расскажи про Берген»: the years I lived or worked there, and the notes
// whose title says it is about that. One line of a chat with the word in it told nothing.
//
// Somebody's name is told by who they are (known.ts), and a time by its own page. In English and Russian. Phone-only.

import { tellable } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { homeRuns } from './life.ts';
import { placeIn, staysIn, staysSaid } from './lived.ts';
import { full } from './since.ts';
import { everyJob } from './workedat.ts';
import * as ru from './words.ts';

const TELL = /^(?:(?:so|and|please|can you|could you) )*(?:tell me (?:more |something |a (?:bit|little) )?about|what do i know about|what(?:'s| is) the story (?:of|with)) (?:(?:my|our|the|that) )?(.+)$/iu;
const TELL_RU = /^(?:(?:а|и|ну) )?(?:расскажи(?:те)?(?: мне)?(?: подробнее)?|что я знаю) (?:про|обо?|о) (?:(?:мо|наш|сво)\p{L}{1,3} )?(.+)$/iu;
/** Words that name nothing: "tell me about it", "about my day". */
const NO_TOPIC = /^(?:it|this|that|him|her|them|me|myself|you|yourself|life|my life|day|today|yesterday|tomorrow|week|month|year|everything|something|anything|past|future|family|friends?|people|wedding|marriage|divorce|birth|свадьб\p{L}|брак\p{L}*|развод\p{L}*|рождени\p{L}|себя|мне|тебя|нее|него|них|это|этом|день|жизнь|жизни|семь\p{L}|друз\p{L}+|вс[её]|прошло\p{L}+|будущ\p{L}+)$/iu;
/** Nobody asked about this one: it is told only to who asks for it. */
const A_DEATH = /(?<!\p{L})(?:died|passed away|death|dead|funeral|dying|умер\p{L}*|похорон\p{L}*|не стало|смерт\p{L}+)(?!\p{L})/iu;
/** What has a title: a post is all text, and the best line of it is found by the search. */
const TITLED = new Set(['my note', 'Keep note']);
const titleOf = (entry: Entry): string => {
  const [head, ...rest] = entry.text.split(': ');
  return rest.length && head.split(/\s+/u).length < 16 ? head : entry.text.split(/\s+/u).length < 16 ? entry.text : '';
};

export function aboutTopic(question: string, life: LeadLife, marks: Marks, person: () => string | null): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const topic = (russian ? TELL_RU : TELL).exec(q)?.[1];
  if (!topic || NO_TOPIC.test(topic) || topic.split(' ').length > 5 || /\d{4}/u.test(topic)) return null;
  const hide = careHidden(marks, question, life.today);
  const stems = words(topic);
  if (!stems.length) return null;
  const place = placeIn(topic, life);
  const homes = life.homes?.size ? homeRuns(life.homes) : [];
  const stays = place ? staysIn(place.is, homes) : [];
  const low = topic.toLowerCase();
  const jobs = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today && !hide?.(entry))).filter(({ at }) => at.toLowerCase() === low);
  if (place && !stays.length) return null; // a trip is told by its own rules
  if (!jobs.length && !stays.length && person()) return null; // "Harbor Lights" may be a chat too, but I worked there
  // «стамбул» and "I arrived in Istanbul": a town is the same in both my languages
  const names = (title: string) => (place ? (title.match(/\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)?/gu) ?? []).some((word) => place.is(word) || place.is(word.split(' ')[0])) : false);
  const titled = life.found.filter((entry) => {
    if (!TITLED.has(entry.kind) || entry.day > life.today || hide?.(entry)) return false;
    const title = titleOf(entry);
    if (!title || (A_DEATH.test(title) && !A_DEATH.test(topic))) return false;
    if (names(title)) return true;
    const its = words(title);
    return stems.every((stem) => its.includes(stem));
  });
  // a hard day isn't what I'd tell first, but losing a job belongs to the job
  const light = jobs.length ? titled : titled.filter(({ text }) => tellable(life, text));
  const some = [...(light.length > 1 ? light : titled)].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)).filter(({ day }, i, all) => i === 0 || all[i - 1].day !== day); // one a day
  if (!stays.length && !jobs.length && some.length < 2) return null;
  const parts: string[] = [];
  if (stays.length) {
    const [{ place: town }] = homes.filter((run) => (place as { is: (town: string) => boolean }).is(run.place));
    const now = stays[stays.length - 1].until === homes[homes.length - 1].until;
    const where = place?.country ? topic.replace(/(?<!\p{L})\p{Ll}(?=\p{L}{3})/gu, (letter) => letter.toUpperCase()) : town;
    parts.push(russian ? `Мой дом был ${place?.country ? 'там' : ru.placeIn(town) ?? `в ${town}`} ${staysSaid(stays, now, true)}.` : `I lived in ${where} ${staysSaid(stays, now, false)}.`);
  }
  for (const { at, as, line, until, left } of jobs.slice(0, 2)) {
    const from = full(line.day, russian);
    const to = left ? full(left, russian) : null;
    parts.push(russian ? `${at}${as ? `, ${as}` : ''}: ${until === null ? `с ${full(line.day, true, true)}` : `${from} – ${to}`}.` : `I ${until === null ? 'work' : 'worked'} at ${at}${as ? ` as ${as}` : ''}, ${until === null ? `since ${from}` : `${from} to ${to}`}.`);
  }
  // the first, the last and one between them say how it went
  const three = some.length > 3 ? [some[0], some[Math.floor(some.length / 2)], some[some.length - 1]] : some;
  const said = three.map((entry) => { const title = titleOf(entry).replace(/[.\s]+$/u, ''); return russian ? `${ru.date(when(entry.day))}, «${title}»` : `${when(entry.day)}, “${title}”`; });
  if (said.length) parts.push(russian ? `Из моих записей: ${said.join('; ')}.` : `From my notes: ${said.join('; ')}.`);
  return { kind: 'answer', from: stays.length || jobs.length ? 'counted' : 'note', say: parts.join(' '), lines: [...three, ...jobs.map(({ line }) => line)].slice(0, 3), rest: some.filter((entry) => !three.includes(entry)).slice(0, 12), sure: true };
}
