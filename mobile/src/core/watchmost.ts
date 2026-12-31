// "What do I watch the most?", "what channels do I watch", «что я смотрю чаще всего»: what I watched, counted over the months. The search
// named the latest show for it. A video is kept by its channel and an episode by its show, side by side, so which of them was on YouTube
// can't be told, and is said so when it's asked.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { careOf } from './chapters.ts';
import { thousands } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:(?:so|and|but|ok|а|и|ну) )*(?:${text})$`, 'u');
const ON = '(?: on (?<on>youtube|netflix|tv))?';
const IN = '(?: (?:in |during )?(?<year>(?:19|20)\\d\\d|this year|last year))?';
const WHAT = '(?:(?:youtube )?channels?|(?:tv )?shows?|series|movies?|films?|videos?|youtubers?)';
const ASKED = [
  re(`what (?:do|did|have) i (?:watch|watched)(?: the)? most(?: often| of all)?${ON}${IN}`),
  re(`(?:what|which) ${WHAT} (?:do|did|have) i (?:watch|watched)(?: the)? most(?: often)?${ON}${IN}`),
  re(`(?:what|which) (?:youtube )?(?:channels?|youtubers?) (?:do|did|have) i (?:watch|watched|follow)${ON}${IN}`),
  re(`what do i (?:usually |mostly |always )?watch${ON}`),
  re(`(?:(?:what is|what's|whats|what are) )?my (?:most watched|top)(?: \\d+)? ${WHAT}${ON}${IN}`),
];
const ON_RU = '(?: на (?<on>ютубе?|ютьюбе?|youtube|netflix|нетфликсе?))?';
const IN_RU = '(?: (?:в |за )?(?<year>(?:19|20)\\d\\d|этом году|прошлом году|этот год|прошлый год)(?: году| год)?)?';
const WHAT_RU = '(?:каналы?|канал|сериалы?|фильмы?|видео|передачи|блогеров)';
const ASKED_RU = [
  re(`что я (?:(?:чаще|больше) всего )?смотр(?:ю|ела?)(?: (?:чаще|больше) всего)?${ON_RU}${IN_RU}`),
  re(`как(?:ие|ой) ${WHAT_RU} я (?:(?:чаще|больше) всего )?смотр(?:ю|ела?)(?: (?:чаще|больше) всего)?${ON_RU}${IN_RU}`),
];

export function aboutWatchedMost(question: string, life: LeadLife): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const found = (russian ? ASKED_RU : ASKED).map((one) => one.exec(q)).find(Boolean)?.groups;
  // «какие сериалы я смотрела» and "what did I watch in 2025" are lists, and have an answer
  if (!found || !life.months || (russian && !/всего|канал|ютуб|ютьюб|youtube|что я смотрю/u.test(q))) return null;
  const now = Number(life.today.slice(0, 4));
  const year = !found.year ? null : /^\d/u.test(found.year) ? found.year : String(/last|прошл/u.test(found.year) ? now - 1 : now);
  const by = new Map<string, number>();
  for (const [month, { watched }] of life.months) {
    if ((year && !month.startsWith(year)) || careOf(life.mine, month)) continue;
    // a video whose channel isn't known is kept as "YouTube"
    for (const [name, times] of watched) if (name !== 'YouTube') by.set(name, (by.get(name) ?? 0) + times);
  }
  const most = [...by].sort((a, b) => b[1] - a[1]);
  if (!most.length || most[0][1] < 2) return null;
  const [[first, n], ...others] = most;
  const more = others.slice(0, 3).filter(([, times]) => times > 1);
  const where = found.on ?? (/channel|youtuber|канал|блогер/u.test(q) ? 'youtube' : '');
  const lines = life.found.filter((entry) => entry.kind === 'watched' && (!year || entry.day.startsWith(year)) && entry.text.includes(first)).slice(-3).reverse();
  if (russian) {
    const list = more.map(([name, times]) => `${name} (${ru.thousandsRu(times)})`);
    const unsaid = where ? ' Где я это смотрю, здесь не записано.' : '';
    return { kind: 'answer', say: `Больше всего${year ? ` в ${year} году` : ''}: ${first}, ${ru.thousandsRu(n)} ${ru.plural(n, 'раз', 'раза', 'раз')}.${list.length ? ` Дальше ${ru.inWords(list)}.` : ''}${unsaid}`, from: 'counted', lines, rest: [], sure: true };
  }
  const list = more.map(([name, times]) => `${name} (${thousands(times)})`);
  const then = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0];
  const unsaid = where && where !== 'tv' ? ` My data doesn’t say which of it was on ${where === 'netflix' ? 'Netflix' : 'YouTube'}.` : '';
  return { kind: 'answer', say: `${year ? `In ${year}, ` : ''}${first} most of all: ${thousands(n)} times.${then ? ` Then ${then}.` : ''}${unsaid}`, from: 'counted', lines, rest: [], sure: true };
}
