// "Who came to see me in Oslo?", "How many times did Mom visit me?", «Когда мама приезжала ко мне?»: the notes whose title has them at my place,
// "Wanda came to see me", counted by person. A line that has "visit" and the town told about a museum.
//
// In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { careHidden } from './ask.ts';
import { isKept } from './companions.ts';
import { dayNumber } from './dates.ts';
import { kinOf } from './kin.ts';
import { dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { placeIn } from './lived.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';

const CAME = "(?:come|came|visit(?:ed)?|stay(?:ed)?|fly|flew|travel(?:ed)?|drop(?:ped)?)";
const TO_ME = "(?: (?:over|by|back|here|again))*(?: (?:to |and )?(?:see|visit|stay with|stay at|with|to) (?:me|us|my (?:place|home|house|apartment)))?(?: (?:me|us))?(?: with (?:me|us))?";
const AT = "(?: (?:in|to|at) (?<at>\\p{L}[\\p{L} .'-]*?))?(?: in (?<year>(?:19|20)\\d\\d))?";
const WHO_CAME = new RegExp(`^(?:(?:so|and) )?who (?:all |else |has |have )*(?:came|come|visited|stayed|flew)${TO_ME}${AT}$`, 'iu');
const HOW_OFTEN = new RegExp(`^(?:(?:so|and) )?(?<ask>how many times|how often|when|what days?) (?:did|has|have) (?<who>(?:my )?\\p{L}+(?: \\p{Lu}\\p{L}+)?) (?<which>(?:last|first) )?${CAME}${TO_ME}${AT}(?<end> (?:last|first|(?:for )?the (?:first|last) time))?$`, 'iu');
const CAME_RU = '(?:приезжал|приехал|прилетал|прилетел|навещал|навестил|гостил|заезжал|был)\\p{L}*';
const TO_ME_RU = '(?: (?:ко мне|к нам|меня|нас|у меня|у нас|сюда|в гости|в гостях))*';
const AT_RU = '(?: (?:в|во|на) (?<at>\\p{L}[\\p{L} -]*?))?(?: в (?<year>(?:19|20)\\d\\d)(?: году)?)?';
const WHO_CAME_RU = new RegExp(`^(?:(?:а|и|ну) )?кто${TO_ME_RU} ${CAME_RU}${TO_ME_RU}${AT_RU}$`, 'iu');
const HOW_OFTEN_RU = new RegExp(`^(?:(?:а|и|ну) )?(?<ask>сколько раз|как часто|когда)${TO_ME_RU} (?<which>(?:в )?(?:последний|первый) раз |впервые )?(?:(?<who>\\p{L}+)${TO_ME_RU} (?<which2>(?:в )?(?:последний|первый) раз |впервые )?${CAME_RU}|${CAME_RU}${TO_ME_RU} (?<who2>\\p{L}+))${TO_ME_RU}${AT_RU}$`, 'iu');
/** "Wanda and Hugo came to see me", "My aunt stayed with us in Oslo", «Вера приехала ко мне». */
const TITLE = /^(?:my |our )?(?<who>\p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?(?:(?:,| and| &) (?:my )?\p{L}+)*|(?:mom|dad|mother|father|sister|brother|aunt|uncle|cousin|grandmother|grandfather|parents|friends?|niece|nephew|son|daughter)(?: \p{Lu}\p{L}+)?(?: and \p{L}+)?) (?:(?:also|finally|and \p{L}+) )*(?:(?:came|flew|drove|dropped)(?: \p{L}+)? (?:to (?:see|visit|stay with) (?:me|us)|to (?:my|our) place|over|to (?<at>\p{Lu}[\p{L} -]+?)(?= again| for| to| with|$))|(?:visited|visits) (?:me|us)|visited(?= for | again|$)|stayed (?:with|at) (?:me|us|my place|our place))/iu;
const TITLE_RU = /^(?:мо[йяи] )?(?<who>\p{L}+(?: \p{Lu}\p{L}+)?(?:(?:,| и) \p{L}+)*) (?:(?:снова|опять|наконец|впервые) )*(?:(?:приехал|приезжал|прилетел|прилетал|заехал|пришел|пришла)\p{L}* (?:(?:снова|опять) )?(?:ко мне|к нам|в гости|меня навестить)|гостил\p{L}*(?: у меня| у нас)|(?:навестил|навещал)\p{L}* (?:меня|нас))/iu;

const KIN_RU: Record<string, string> = { Mom: 'мама', Dad: 'папа', Grandma: 'бабушка', Grandpa: 'дедушка', Sister: 'сестра', Brother: 'брат' };
type Visit = { who: string[]; day: string; entry: Entry };

/** The people a title has, by the names of my chats and by kin. */
function peopleIn(title: string, life: LeadLife): string[] {
  const out: string[] = [];
  for (const word of title.split(/,| and | & | и /u).flatMap((part) => part.replace(/^(?:my|our|мо[йяи]) /iu, '').trim().split(' ')[0] || [])) {
    const kin = kinOf(word);
    const person = life.people.find(({ name, group }) => !group && ru.sameName(name.split(' ')[0], word));
    const name = kin ?? (person ? person.name.split(' ')[0] : word);
    if (/^\p{L}{2,}$/u.test(name) && !out.includes(name)) out.push(name);
  }
  return out;
}
export function byVisits(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const all = (russian ? WHO_CAME_RU : WHO_CAME).exec(q);
  const one = all ? null : (russian ? HOW_OFTEN_RU : HOW_OFTEN).exec(q);
  const asked = (all ?? one)?.groups;
  if (!asked) return null;
  // «кто был в Осло» and "when did Leo come" with nothing behind it may ask anything
  const typed = (asked.who ?? asked.who2 ?? '').replace(/^my /iu, '');
  if (!all && (!typed || /^(?:i|we|you|he|she|they|it|я|мы|ты|он|она|они|это)$/iu.test(typed))) return null;
  const mine = /(?<!\p{L})(?:me|us|my|here|over|ко мне|к нам|меня|нас|сюда|гост\p{L}+|навест\p{L}+|навещ\p{L}+)(?!\p{L})/iu.test(q);
  const place = asked.at ? placeIn(asked.at, life) : null;
  if (asked.at && !place) return null;
  if (!mine && !place) return null;
  const hide = careHidden(marks, question, life.today);
  const homeThen = (day: string) => life.homes?.get(day.slice(0, 7)) ?? '';
  const visits: Visit[] = [];
  for (const entry of life.found) {
    if ((entry.kind !== 'my note' && entry.kind !== 'Keep note' && entry.kind !== 'diary') || entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) continue;
    const title = headOf(entry.text);
    const at = TITLE.exec(title) ?? TITLE_RU.exec(title);
    if (!at?.groups) continue;
    if (asked.year && !entry.day.startsWith(asked.year)) continue;
    // at the place that is asked: the title has it, or I lived there then
    const named = placeIn(title.slice(at[0].length - (at.groups.at?.length ?? 0)), life);
    if (place && !(named ? title.split(/[^\p{L}]+/u).some((word) => word.length > 2 && place.is(word)) : place.is(homeThen(entry.day)))) continue;
    // "Wanda came to Oslo" is no visit to me when I lived elsewhere
    if (at.groups.at && !placeIn(at.groups.at, life)?.is(homeThen(entry.day))) continue;
    const who = peopleIn(at.groups.who, life);
    if (who.length) visits.push({ who, day: entry.day, entry });
  }
  const isWho = (name: string) => (kinOf(typed) ? kinOf(typed) === name : ru.sameName(name, typed) || ru.nameHasTyped(name, ru.typedName(typed)));
  let its = visits.map((one) => ({ ...one, who: one.who.filter((name) => !isKept(name, marks, !!typed && isWho(name))) })).sort((a, b) => (a.day < b.day ? -1 : 1)).filter(({ who }) => (typed ? who.some(isWho) : who.length > 0));
  // a stay that is told twice within ten days is one
  its = its.filter((visit, i) => !its.slice(0, i).some((before) => before.who.some((name) => visit.who.includes(name)) && dayNumber(visit.day) - dayNumber(before.day) < 10));
  if (!its.length && !typed && visits.length) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true, settled: true };
  if (!its.length) return null;
  const which = asked.which ?? asked.which2 ?? asked.end ?? '';
  const lines = its.map(({ entry }) => entry);
  const told = (say: string, first: Entry[]): Reply => ({ kind: 'answer', from: 'note', say, lines: first.slice(0, 3), rest: [], sure: true, ruled: true });
  if (typed) {
    if (/last|послед/iu.test(which)) return told(phrase(lines[lines.length - 1], russian), lines.slice(-1));
    if (/first|перв/iu.test(which)) return told(phrase(lines[0], russian), lines.slice(0, 1));
    const counts = /^(?:how|сколько|как)/iu.test(asked.ask ?? '');
    if (lines.length === 1) return told(`${counts ? (russian ? 'Как минимум один раз. ' : 'At least once. ') : ''}${phrase(lines[0], russian)}`, lines);
    const days = its.map(({ day }) => dateOf(day, russian));
    const list = `${days.slice(0, -1).join(russian ? ', ' : '; ')} ${russian ? 'и' : 'and'} ${days[days.length - 1]}`;
    return told(russian ? `Как минимум ${lines.length} ${ru.plural(lines.length, 'раз', 'раза', 'раз')}: ${list}.` : `At least ${lines.length === 2 ? 'twice' : `${lines.length} times`}: ${list}.`, [...lines].reverse());
  }
  const by = new Map<string, string[]>();
  for (const { who, day } of its) for (const name of who) by.set(name, [...(by.get(name) ?? []), day]);
  const month = (day: string) => dateOf(day.slice(0, 7), russian);
  const each = [...by].sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(([name, days]) => `${russian ? KIN_RU[name] ?? name : name} (${days.map(month).join(', ')})`);
  const list = each.length > 1 ? `${each.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${each[each.length - 1]}` : each[0];
  return told(russian ? `По моим записям: ${list}.` : `By my notes: ${list}.`, [...lines].reverse());
}
