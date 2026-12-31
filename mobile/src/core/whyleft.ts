// "Why did I leave Lumen Studio?", "Why did I leave my last job?", «Почему я уехала из Осло?»: my note about leaving it, and of that note the
// sentence that gives the reason. The line that is nearest by its words was about starting there.
//
// In English and Russian. Phone-only.

import { placeAsked } from './again.ts';
import type { Entry, Marks } from './ask.ts';
import { careHidden } from './ask.ts';
import { phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';
import { everyJob } from './workedat.ts';

const END = '[?!.\\s]*$';
const WHY = new RegExp(`^(?:(?:so|and) )?(?:why|how come) (?:did )?i (?:leave|left|quit|resign(?:ed)? from|move(?:d)? (?:out of|away from|from)) (?:from )?(.+?)${END}`, 'iu');
const WHY_FIRED = new RegExp(`^(?:(?:so|and) )?why (?:was i|did (?:i|they)) (?:get )?(?:fired|laid off|let (?:me )?go|fire me|lay me off)(?: (?:from|by|at) (.+?))?${END}`, 'iu');
const WHY_RU = new RegExp(`^(?:(?:а|и) )?(?:почему|зачем|отчего) я (?:уехал[аи]?|переехал[аи]?|уш(?:ла|[её]л)|уволил(?:ась|ся)|съехал[аи]?) (?:из|с|от|со) (.+?)${END}`, 'iu');
const WHY_QUIT_RU = new RegExp(`^(?:(?:а|и) )?(?:почему|зачем|за что) (?:я уволил(?:ась|ся)|меня (?:уволили|сократили))(?: (?:из|с|от) (.+?))?${END}`, 'iu');
const LAST_JOB = /^(?:my |the )?(?:last |old |previous |former )?(?:job|work)$|^(?:(?:мое(?:й|го)|своей|последн\p{L}+|прошл\p{L}+|предыдущ\p{L}+|стар\p{L}+) )*(?:работы|места)$/iu;
const LEAVING = /(?<!\p{L})(?:le(?:ave|aving|ft)|quit(?:ting)?|resign(?:ed|ing)?|laid off|fired|let go|mov(?:ed|ing) (?:from|out of|away)|said goodbye|уехал\p{L}*|уезжа\p{L}+|переехал\p{L}*|уш(?:ла|[её]л)|уволил\p{L}*|сократил\p{L}*|съехал\p{L}*)(?!\p{L})/iu;
/** Mine and not "Leo left Oslo". */
const OF_ME = /^(?:(?:\p{Lu}[\p{L}'-]*,? (?:and )?){0,4}(?:I|We)(?!\p{L})|(?:Я|Мы|Меня|Нас)(?!\p{L})|(?:Left|Leaving|Quit|Moved|Moving|Laid|Fired|Уехал\p{L}*|Ушла|Уш[её]л|Уволил\p{L}*|Переехал\p{L}*) )/u;
const REASON = /(?<!\p{L})(?:because|reasons?|why|wanted|decided|due to|so that|since (?:i|it|the|we)|failing|tired of|fed up|couldn't|couldn’t|scared|afraid|sanctions?|closed|closing|cuts?|потому|причин\p{L}*|из-за|хотел\p{L}*|решил\p{L}*|чтобы|надоел\p{L}*|устал\p{L}*|боял\p{L}*)(?!\p{L})/iu;
const NOTE = new Set(['my note', 'Keep note', 'my line', 'my answer']);

export function leftAsked(question: string): string | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/\s+/gu, ' ').trim();
  const found = WHY.exec(q) ?? WHY_RU.exec(q) ?? WHY_FIRED.exec(q) ?? WHY_QUIT_RU.exec(q);
  return found ? found[1] ?? '' : null;
}
/** Null when nothing is asked about leaving, or no note of mine tells of it. */
export function whyLeft(question: string, life: LeadLife, marks: Marks): Reply | null {
  const from = leftAsked(question);
  if (from === null) return null;
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today);
  const jobs = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today && !hide?.(entry)));
  const low = from.toLowerCase();
  let firm = jobs.find(({ at }) => at.toLowerCase() === low || at.toLowerCase().split(' ')[0] === low)?.at ?? null;
  // the last one that ended
  if (!from || LAST_JOB.test(from)) firm = jobs.filter(({ until }) => until !== null && until !== undefined).sort((a, b) => (`${a.until}` < `${b.until}` ? 1 : -1))[0]?.at ?? null;
  const place = firm ? null : placeAsked(from);
  if (!firm && !place?.known.length) return null;
  const its = (title: string): boolean => {
    const leaving = LEAVING.exec(title);
    if (!leaving || !OF_ME.test(title)) return false;
    if (firm) return title.toLowerCase().includes(firm.toLowerCase().split(' ')[0]);
    // the town that is left stands first: "I left Oslo for Bergen"
    const town = /(?:from |out of |из )?(\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)?)/u.exec(title.slice(leaving.index + leaving[0].length).replace(/^ (?:home|my \p{L}+),?/u, ''))?.[1];
    return !!town && !!place?.is(town);
  };
  const told = life.found.filter((entry: Entry) => NOTE.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && its(headOf(entry.text) || entry.text.slice(0, 120)));
  if (!told.length) return null;
  const sentences = (entry: Entry) => entry.text.slice(headOf(entry.text).length).replace(/^[:.\s]+/u, '').split(/(?<=[.!?])\s+/u).filter(Boolean);
  const reason = (entry: Entry) => sentences(entry).find((one) => REASON.test(one)) ?? null;
  const [best] = told.sort((a, b) => Number(!!reason(b)) - Number(!!reason(a)) || (a.day < b.day ? 1 : -1));
  const why = reason(best);
  const title = headOf(best.text);
  const text = why && why !== sentences(best)[0] ? (`${title} ${why}`.split(/\s+/u).length > 18 ? why : `${title}: ${why}`) : best.text;
  return { kind: 'answer', from: 'note', say: phrase({ ...best, text }, russian), lines: [best, ...told.filter((one) => one !== best)].slice(0, 3), rest: [], sure: true, ruled: true };
}
