// "Who did I travel with the most?", "Where did Leo and I go?", "When did I last travel with my mom?", «С кем я ездила в Берген?»: my trips and who
// was with me, by the words of the trip and by the notes of its days. A trip has no list of people, so "by my notes" is said of all of it, and a
// number is "at least".
//
// In English and Russian. Phone-only.

import { placeAsked, sameName, trips } from './again.ts';
import { careHidden, monthNumber, timesIn, type Entry, type Marks } from './ask.ts';
import { addDays } from './dates.ts';
import { kinOf } from './kin.ts';
import { dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { placeIn } from './lived.ts';
import { everyMatch } from './matches.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';

/** `where`: the places it is told by, and `towns` all of the trip. `span`: the first and the last day of the trip a note is of. */
type Together = { who: string[]; start: string; end: string; where: string[]; towns: string[]; span: [string, string]; entry: Entry };

const GROUPS: [is: RegExp, en: string, ru: string][] = [
  [/^(?:my |some |the )?friends$|^друзья\p{L}*$/iu, 'friends', 'друзья'], [/^the girls$|^девочк\p{L}+$|^подруг\p{L}+$/iu, 'the girls', 'девочки'], [/^the (?:guys|boys)$|^ребят\p{L}+$/iu, 'the guys', 'ребята'],
  [/^(?:my )?(?:parents|folks)$|^родител\p{L}+$/iu, 'my parents', 'родители'], [/^(?:my )?(?:kids|children)$|^деть?\p{L}+$/iu, 'the kids', 'дети'], [/^(?:my )?colleagues$|^коллег\p{L}+$/iu, 'colleagues', 'коллеги'],
];
const NAME = "(?:my |the |some )?\\p{L}[\\p{L}'-]+";
const NAMES = `${NAME}(?:, ${NAME})*(?:,? (?:and|&|и) (?!i(?!\\p{L}))${NAME})?`;
const AND_I = new RegExp(`(?<![\\p{L}'’])(?<who>${NAMES}) and I(?![\\p{L}'’])(?: (?<does>\\p{L}+))?`, 'gu');
const WITH = new RegExp(`(?<before>(?:[\\p{L}'’]+ ){0,3})(?<!\\p{L})with (?<who>${NAMES})(?![\\p{L}'’])`, 'giu');
const AND_I_RU = new RegExp(`(?<!\\p{L})мы с(?:о)? (?<who>${NAMES})(?!\\p{L})`, 'giu');
const WITH_RU = new RegExp(`(?<before>(?:\\p{L}+ ){0,3})(?<!\\p{L})(?<!мы )со? (?<who>${NAMES})(?!\\p{L})`, 'giu');
/** "Living with", "talked with", "ten years with": nobody went anywhere. */
const NOT_WENT = /(?<!\p{L})(?:liv(?:e|ed|ing)|talk\p{L}*|spok\p{L}*|speak\p{L}*|argu\p{L}*|fight\p{L}*|fought|quarrel\p{L}*|year|years|friendship|relationship|break\p{L}*|broke|split|done|call\p{L}*|chat\p{L}*|angry|happy|pleased|love|date|messag\p{L}+|over|жить|жил\p{L}*|жизнь|говор\p{L}*|поговор\p{L}*|разговор\p{L}*|ссор\p{L}*|поссор\p{L}*|расста\p{L}*|разош\p{L}*|отношен\p{L}*|друж\p{L}*|переписк\p{L}*|переписыва\p{L}*|лет|год\p{L}*|звон\p{L}*|созвон\p{L}*)(?!\p{L})/iu;
/** What the two of us did for it to be going somewhere. */
const WENT = /^(?:came|went|flew|drove|travel(?:l?ed)?|took|arrived|stayed|spent|visited|walked|toured|rode|crossed|hiked|sailed|explored|wandered|swam|climbed|landed|boarded|reached|left|returned|camped|cycled)$/iu;
const GOING = /(?<!\p{L})(?:trip|travel\p{L}*|days?|nights?|weekends?|weeks?|months?|spent|went|flew|drove|tour(?:ed)?|hik\p{L}+|camping|vacation|holidays?|honeymoon|cruise|january|february|march|april|may|june|july|august|september|october|november|december|поезд\p{L}+|съезди\p{L}+|езди\p{L}+|поехал\p{L}*|летал\p{L}*|слетал\p{L}*|полетел\p{L}*|дн(?:я|ей)|день|выходны\p{L}+|недел\p{L}+|месяц\p{L}*|отпуск\p{L}*|каникул\p{L}*|поход\p{L}*)(?!\p{L})/iu;
/** Going far, with where. */
const FLEW = /(?<!\p{L})(?:flew|drove|travel(?:l)?ed)(?!\p{L})[^.!?]{0,40} to \p{Lu}/u;
const TRIP_WORD = /(?<!\p{L})(?:trip|travel\p{L}*|tour|поездк\p{L}+|путешестви\p{L}+)(?!\p{L})/iu;

/** Whom these words mean: family by the family word, the people of my chats, or "the girls". */
function peopleOf(said: string, life: LeadLife): string[] {
  const out: string[] = [];
  for (const part of said.split(/,? and |,| & | и /u)) {
    const word = part.trim();
    const bare = word.replace(/^(?:my|the|some) /iu, '');
    const group = GROUPS.find(([is]) => is.test(word))?.[1];
    const name = group ?? kinOf(bare) ?? (/^\p{Lu}/u.test(bare) ? life.people.find((one) => !one.group && firstIs(one.name, bare))?.name.split(' ')[0] : undefined);
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}
/** Whether somebody isn't told of: those I keep out never are, and those who have died only when I ask for them. */
export function isKept(name: string, marks: Marks, asked: boolean): boolean {
  const them = (one: string) => firstIs(one, name) || kinOf(one.split(' ')[0]) === name;
  return [...marks.quiet].some(them) || (!asked && [...marks.gone.keys()].some(them));
}
const firstIs = (name: string, word: string): boolean => { const [first] = name.split(' '); return first.toLowerCase() === word.toLowerCase() || (first.length > 2 && (sameName(first, word) || ru.sameName(first, word))); };

/** Who these words of mine have with me, and the sentence that says so. A trip's own words are all of the trip, a title is when it says that we went
 * somewhere, and a line in the middle needs both of us going. */
function withMe(text: string, from: 'trip' | 'title' | 'line', life: LeadLife): { who: string[]; part: string } | null {
  // "four nights in Bergen with Wanda, then Oslo for the fair" are two places, and Wanda was in one of them
  for (const part of text.split(/(?<=[.!?…;])\s+|,? then (?=\p{L})|, (?:а )?потом /u)) {
    const who = new Set<string>();
    for (const { groups } of [...everyMatch(AND_I, part), ...everyMatch(AND_I_RU, part)]) if (from === 'trip' || WENT.test(groups?.does ?? '') || TRIP_WORD.test(part)) for (const name of peopleOf(groups?.who ?? '', life)) who.add(name);
    if (from !== 'line') for (const { groups } of [...everyMatch(WITH, part), ...everyMatch(WITH_RU, part)]) if (!NOT_WENT.test(groups?.before ?? '') || TRIP_WORD.test(part)) for (const name of peopleOf(groups?.who ?? '', life)) who.add(name);
    if (who.size) return { who: [...who], part };
  }
  return null;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Until Jan 9, 2025" at the start of a note is its last day. */
function lastDay(entry: Entry): string {
  const [, month, day, year] = /: Until (\p{L}{3}) (\d{1,2}), (\d{4})/u.exec(entry.text) ?? [];
  const n = MONTHS.indexOf(month) + 1;
  return n ? `${year}-${String(n).padStart(2, '0')}-${day.padStart(2, '0')}` : entry.day;
}

/** Every trip that has somebody in it, the newest first. */
function together(life: LeadLife, hidden: ((entry: Entry) => boolean) | null): Together[] {
  const notes = life.found.filter((entry) => (entry.kind === 'my note' || entry.kind === 'Keep note' || entry.kind === 'diary') && entry.day.length === 10 && entry.day <= life.today && !hidden?.(entry));
  const homeThen = (day: string) => life.homes?.get(day.slice(0, 7)) ?? '';
  const namedIn = (part: string, towns: string[], day: string) => {
    // "from Oslo to Bergen" went to Bergen
    const here = placeAsked(part.replace(/(?<!\p{L})(?:from|из) \p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)? (?=(?:to|в) \p{Lu})/u, ''));
    const [own, known] = [towns.filter((town) => here.is(town) || part.includes(town)), here.known.filter(() => !here.is(homeThen(day)) || here.known.length > 1 || FLEW.test(part))];
    const its = own.length ? own : known.filter((name) => name !== homeThen(day) || FLEW.test(part));
    // "a trip to a lighthouse near Hvaler": a place no table has
    const [, near] = its.length ? [] : /(?<!\p{L})(?:trip|days?|weekend|holidays?|camping|cabin|hik\p{L}+)(?!\p{L})[^.!?]{0,60}? (?:in|near|at|to) (\p{Lu}[\p{L}-]{2,})/u.exec(part) ?? [];
    return near && !kinOf(near) && near !== homeThen(day) && !life.people.some((one) => firstIs(one.name, near)) ? [near] : its;
  };
  const out: Together[] = [];
  const all = trips(life).filter(({ entry }) => !hidden?.(entry));
  const add = (its: Together) => {
    // told twice, by the trip and by a note of it: once, with everybody who is named
    const same = out.find((one) => one.span[0] <= addDays(its.span[1], 2) && its.span[0] <= addDays(one.span[1], 2) && its.who.every((name) => one.who.includes(name)));
    if (!same) out.push(its);
    // a note whose title says who was with me tells more than the trip does
    else if (same.entry.kind === 'trip' && its.entry.kind !== 'trip' && same.who.every((name) => peopleOf(headOf(its.entry.text).split(/ (?:with|со?|and|и) |, /u).join(', '), life).includes(name))) same.entry = its.entry;
    if (!same) return;
    for (const name of its.where) if (!same.where.includes(name) && same.where.length < 2) same.where.push(name);
  };
  for (const { start, end, places, title, entry } of all) {
    const said = title ? withMe(title, 'trip', life) : null;
    if (said) add({ who: said.who, start, end, where: namedIn(said.part, places, start).slice(0, 3), towns: places, span: [start, end], entry });
    for (const note of notes) {
      if (note.day < start || note.day > end) continue;
      const head = headOf(note.text);
      const by = (head && withMe(head, 'title', life)) || withMe(note.text.slice(head ? head.length + 2 : 0), 'line', life);
      if (!by) continue;
      const where = namedIn(by.part, places, note.day);
      add({ who: by.who, start: note.day, end: note.day, where: (where.length ? where : namedIn(note.text, places, note.day)).slice(0, 3), towns: places, span: [start, end], entry: note });
    }
  }
  for (const note of notes) {
    const head = headOf(note.text);
    if (!head || all.some(({ start, end }) => note.day >= start && note.day <= end)) continue;
    // "Two days in Bergen with Wanda", or a sentence under another title: "Wanda and I went on a trip to Hvaler"
    const by = (GOING.test(head) ? withMe(head, 'title', life) : null) ?? note.text.slice(head.length + 2).split(/(?<=[.!?…;])\s+/u).slice(0, 2).map((part) => (TRIP_WORD.test(part) || FLEW.test(part) ? withMe(part, 'line', life) : null)).find(Boolean);
    const where = by ? namedIn(by.part, [], note.day) : [];
    if (by && where.length) add({ who: by.who, start: note.day, end: lastDay(note), where: where.slice(0, 3), towns: where, span: [note.day, lastDay(note)], entry: note });
  }
  return out.sort((a, b) => (a.start < b.start ? 1 : -1));
}

// ---------- the questions ----------

const GO = '(?:go|going|gone|went|travel(?:l?ed|l?ing)?|fly|flown|flew|drive|driven|drove|been|visit(?:ed)?)';
const AWAY = '(?: (?:somewhere|anywhere|away|places|abroad|on (?:a |any )?(?:trips?|vacations?|holidays?)))?(?: together)?';
const IN = '(?: (?:to|in|at|around|on (?:a|the|my) trip to) (?<at>\\p{L}[\\p{L} .\'-]*?))';
const MOST = '(?: (?:the )?(?:most|most often|more than anyone)| usually| most of the time)?';
const X = "(?:my )?\\p{L}[\\p{L}'-]*(?: \\p{Lu}\\p{L}+)?|the girls|my friends";
const WHO: RegExp[] = [
  `(?:with )?whom?(?: else)? (?:did|do|have|had|was|were) (?:i|we) (?:ever |usually |mostly )?${GO}${AWAY}${IN}?${MOST}(?: with)?${IN.replace('<at>', '<at2>')}?${MOST}`,
  `whom?(?: else)? (?:was|were) (?:i|we)${IN} with`, `whom?(?: else)? (?:was|were) (?:i|we) with${IN}`, `who(?: else)? (?:was|came|went|flew|travel(?:l?ed)|drove) (?:along )?with me${IN}`, `who(?: else)? (?:came|went|flew|travel(?:l?ed)|drove|was)${IN} with me`,
  "who (?:is|was) my (?:travel|trip) (?:buddy|companion|partner)",
].map((one) => new RegExp(`^${one}$`, 'iu'));
const WHERE: RegExp[] = [
  `(?:where|(?:what|which) (?:places|cities|countries|trips)) (?:did|have|were|had) (?:(?<a>${X}) and (?:i|me)|(?:i|me) and (?<b>${X})) (?:ever )?(?:${GO}|take|taken|be)${AWAY}(?: to| on)?`,
  `(?:where|(?:what|which) (?:places|cities|countries|trips)) (?:did|have|was|were|had) (?:i|we) (?:ever )?(?:${GO}|take|taken)?${AWAY}(?: to| on)?(?: together)? with (?<a>${X})`,
  `(?:the |all |my |our |all my |all the )?(?:places|cities|countries|trips) (?:(?:that )?(?:i|we) (?:have |ever )?(?:${GO}|took|had) (?:to |on )?)?with (?<a>${X})`,
].map((one) => new RegExp(`^${one}$`, 'iu'));
const WHICH: RegExp[] = [
  `when did (?:(?<a>${X}) and i|i and (?<b>${X})) (?<which>last|first) ${GO}(?: on (?:a|our) trip| somewhere| anywhere| away| abroad)?(?: together)?`, `when (?:did|was) (?:i|we) (?<which>last|first) (?:${GO}|on (?:a )?trip)${AWAY} with (?<a>${X})`,
  `when was the (?<which>last|first) time (?:that )?(?:(?<a>${X}) and i|i and (?<b>${X})|i|we) ${GO}${AWAY}(?: with (?<c>${X}))?`, `(?:(?:what|when|where) was )?(?:my|our) (?<which>last|latest|most recent|first) trip with (?<a>${X})`,
].map((one) => new RegExp(`^${one}$`, 'iu'));
const COUNT: RegExp[] = [
  `how (?:many times|often) (?:did|have) (?:(?<a>${X}) and i|i and (?<b>${X})|i|we) (?:travel(?:l?ed)?|gone (?:away|on (?:a )?trips?)|go (?:away|on (?:a )?trips?)|fly|flown|take a trip)(?: together)?(?: with (?<c>${X}))?`,
  `how many trips (?:did|have|were) (?:(?<a>${X}) and i|i and (?<b>${X})|i|we|there) ?(?:take|taken|make|made|go on|gone on|have|had|been on)?(?: together)?(?: with (?<c>${X}))?`,
].map((one) => new RegExp(`^${one}$`, 'iu'));
const EVER: RegExp[] = [
  `(?:did|have|was) i (?:ever )?(?:been |be )?${GO}?${AWAY}${IN}? with (?<a>${X})`, `(?:did|have|were) (?:(?<a>${X}) and i|i and (?<b>${X})) (?:ever )?${GO}${AWAY}${IN}?(?: together)?`, `did (?<a>${X}) (?:ever )?(?:go|come|fly|travel|drive)${IN}? with me`,
].map((one) => new RegExp(`^${one}$`, 'iu'));

const GO_RU = '(?:путешествовал|ездил|съездил|поехал|летал|слетал|полетел|был|бывал|побывал|гонял|отдыхал)\\p{L}*';
const IN_RU = '(?: (?:в|во|на|по) (?<at>\\p{Lu}[\\p{L} -]*?|\\p{L}+))';
const MOST_RU = '(?: (?:больше всего|чаще всего|чаще|обычно|вообще|когда-нибудь|куда-то|куда-нибудь|вместе))*';
const X_RU = 'со? (?<a>(?:моей |моим |моими )?\\p{L}+)';
const WHO_RU: RegExp[] = [`с кем(?: я| мы)?${MOST_RU} ${GO_RU}(?: я| мы)?${MOST_RU}${IN_RU}?${MOST_RU}`, `с кем(?: я| мы)?${MOST_RU}${IN_RU} ${GO_RU}`, `кто(?: еще| ещё)? (?:${GO_RU} )?со мной(?: ${GO_RU})?${IN_RU}`, `кто(?: еще| ещё)? ${GO_RU}${IN_RU} со мной`].map((one) => new RegExp(`^${one}$`, 'iu'));
const WHERE_RU: RegExp[] = [
  `(?:где|куда|в как(?:их|ие) (?:местах|места|городах|города|странах|страны|поездках|поездки))(?: я| мы)?(?: вместе)? ${GO_RU}(?: я| мы)?(?: вместе)? ${X_RU}(?: вместе)?`, `(?:где|куда|в как(?:их|ие) (?:местах|места|городах|города|странах|страны|поездках|поездки))(?: я| мы)? ${X_RU}(?: вместе)? ${GO_RU}(?: вместе)?`,
  `(?:все |мои |наши )*(?:поездки|путешествия) ${X_RU}`,
].map((one) => new RegExp(`^${one}$`, 'iu'));
const WHICH_RU: RegExp[] = [
  `когда (?:я |мы )?(?:${X_RU} )?(?:в )?(?<which>последний|первый) раз(?: я| мы)?(?: ${X_RU.replace('<a>', '<b>')})?${MOST_RU} ${GO_RU}${MOST_RU}(?: ${X_RU.replace('<a>', '<c>')})?${MOST_RU}`,
  `(?:(?:какая|когда|куда) была )?(?:моя |наша )?(?<which>последняя|первая) поездка ${X_RU}`,
].map((one) => new RegExp(`^${one}$`, 'iu'));
const COUNT_RU: RegExp[] = [`(?:сколько раз|как часто) (?:я |мы )?(?:${X_RU} )?(?:вместе )?(?:путешествовал|ездил|летал)\\p{L}*(?: вместе)?(?: ${X_RU.replace('<a>', '<b>')})?`, `сколько (?:у (?:меня|нас) )?(?:было )?поездок(?: было)?(?: у (?:меня|нас))? ${X_RU}`].map((one) => new RegExp(`^${one}$`, 'iu'));
const EVER_RU: RegExp[] = [`(?:(?:я|мы) )?${GO_RU}(?: ли)?(?: я| мы)?(?: когда-нибудь)?${IN_RU}? ${X_RU}(?: вместе)?`, `(?:(?:я|мы) )?${GO_RU}(?: ли)?(?: я| мы)?(?: когда-нибудь)? ${X_RU}(?: вместе)?${IN_RU}`, `мы ${X_RU} ${GO_RU}(?: ли)?${IN_RU}`].map((one) => new RegExp(`^${one}$`, 'iu'));

/** The time in a question, which is taken out of it for the rest to be read. */
const TIME = /,? (?:(?:in|during|over|this|last|since|before|after) )?(?:the )?(?:(?:last|this|past) (?:year|summer|winter|spring|fall|autumn|month)|(?:(?:january|february|march|april|may|june|july|august|september|october|november|december|summer|winter|spring|fall) )?(?:of )?(?:19|20)\d\d)$/iu;
const TIME_RU = /,? (?:(?:в|за|во|с|до|после) )?(?:(?:прошл\p{L}+|этом|этим|эт\p{L}+) (?:год\p{L}*|лет\p{L}+|зим\p{L}+|весн\p{L}+|осен\p{L}+|месяц\p{L}*)|(?:\p{L}+ )?(?:19|20)\d\d(?: год\p{L}*)?)$/iu;

export function byCompanions(question: string, life: LeadLife, marks: Marks): Reply | null {
  const full = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').replace(/^(?:so|and|а|и|ну) /iu, '').trim();
  const russian = ru.isCyrillic(full);
  const q = full.replace(russian ? TIME_RU : TIME, '');
  const asks = (rules: RegExp[]) => { for (const rule of rules) { const said = rule.exec(q)?.groups; if (said || rule.test(q)) return said ?? {}; } return null; };
  const [who, where, which, count] = [asks(russian ? WHO_RU : WHO), asks(russian ? WHERE_RU : WHERE), asks(russian ? WHICH_RU : WHICH), asks(russian ? COUNT_RU : COUNT)];
  const ever = who || where || which || count ? null : asks(russian ? EVER_RU : EVER);
  const asked = who ?? where ?? which ?? count ?? ever;
  if (!asked) return null;
  const at = /^(?:отпуск\p{L}*|поездк\p{L}+|путешестви\p{L}+|каникул\p{L}*)$/iu.test(asked.at ?? '') ? undefined : asked.at ?? asked.at2;
  const place = at ? placeIn(at, life) : null;
  if (at && !place) return null;
  const itself = placeAsked(at ?? '');
  const isThere = (town: string) => !!place?.is(town) || itself.is(town); // "Portugal" may be said by the note, and "Lisbon" by the trip
  // "who did I go with" may be to the cinema, and «с кем я была» anything
  if (who && !place && !/(?<!\p{L})(?:travel\p{L}*|trips?|companion|fly|flew|flown|away|abroad|vacations?|holidays?|путешеств\p{L}+|ездил\p{L}*|летал\p{L}*|отдыхал\p{L}*)(?!\p{L})/iu.test(q)) return null;
  const typed = (asked.a ?? asked.b ?? asked.c ?? '').replace(/^(?:my|мо\p{L}+) /iu, '');
  if (!who && (!typed || /^(?:i|we|you|he|she|they|it|him|her|them|me|someone|somebody|who|мной|ним|ней|ними|кем|тобой)$/iu.test(typed))) return null;
  const group = GROUPS.find(([is]) => is.test(asked.a ?? asked.c ?? '') || is.test(typed))?.[1];
  const kin = kinOf(typed);
  const isThem = (name: string) => (group ? name === group : kin ? name === kin : firstIs(name, typed.split(' ')[0]) || ru.nameHasTyped(name, ru.typedName(typed.split(' ')[0])));
  const kept = (name: string) => isKept(name, marks, !!typed && isThem(name));
  const { times, vague } = timesIn(full, life.today);
  if (vague || (q !== full && !times.length)) return null;
  const then = ({ start, end }: Together) => !times.length || times.some(([, from, until]) => monthNumber(end) >= from && monthNumber(start) <= until);
  const its = together(life, careHidden(marks, question, life.today)).map((one) => ({ ...one, who: one.who.filter((name) => !kept(name)) }))
    .filter((one) => one.who.length > 0 && then(one) && (!typed || one.who.some(isThem)) && (!place || one.where.some(isThere) || one.towns.some((town) => isThere(town) && (!one.where.length || one.where.some((name) => placeAsked(name).is(life.countryOf?.(town) ?? ''))))));
  if (!its.length) {
    // of a place other rules may still know (whos.ts)
    return who && !place && times.length ? { kind: 'unknown', why: russian ? 'Здесь не сказано, кто ездил со мной тогда.' : 'Nothing here says who I traveled with then.', rest: [], sure: true, settled: true } : null;
  }
  const lines = its.map(({ entry }) => entry);
  const told = (say: string, shown: Entry[]): Reply => ({ kind: 'answer', from: 'trips', say, lines: shown.slice(0, 3), rest: shown.slice(3), sure: true, ruled: true });
  const joined = (each: string[]) => (each.length > 1 ? `${each.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${each[each.length - 1]}` : each[0]);
  const month = (day: string) => dateOf(day.slice(0, 7), russian);
  const placed = ({ where: named, towns, start }: Together) => (named.length || towns.length ? `${joined((named.length ? named : towns.slice(0, 2)).map((town) => (russian ? ru.placeRu(town) : town)))} (${month(start)})` : month(start));
  const places = [...its.reduce((by, one) => { const [, name, day] = /^(.+) \(([^()]+)\)$/u.exec(placed(one)) ?? [, placed(one), '']; return by.set(name as string, [...(by.get(name as string) ?? []), day as string]); }, new Map<string, string[]>())].map(([name, days]) => (days[0] ? `${name} (${[...new Set(days)].reverse().join(', ')})` : name));
  const some = (each: string[], most: number) => `${joined(each.slice(0, most)).replace(/ (?:and|и) (?=[^()]*\([^()]*\)$)/u, each.length > most ? ', ' : '$&')}${each.length > most ? (russian ? ` и ещё ${each.length - most}` : ` and ${each.length - most} more`) : ''}`;
  if (who) {
    const by = new Map<string, Together[]>();
    for (const one of its) for (const name of one.who) by.set(name, [...(by.get(name) ?? []), one]);
    const most = [...by].sort((a, b) => b[1].length - a[1].length || (a[1][0].start < b[1][0].start ? 1 : -1));
    const called = (name: string) => (russian ? (GROUPS.find(([, en]) => en === name)?.[2] ?? KIN_RU[name] ?? name) : name);
    if (place && (most.length === 1 || its.length === 1)) {
      const line = phrase(lines[0], russian);
      const names = most.map(([name]) => called(name));
      return told(most.every(([name]) => line.includes(name)) ? line : russian ? `${joined(names)}: ${line}` : `With ${joined(names)}. ${line}`, lines);
    }
    const each = most.slice(0, 5).map(([name, all]) => `${called(name)} (${place || times.length ? all.map((one) => (times.length && !place ? placed(one).replace(/ \(.*$/u, '') : month(one.start))).join(', ') : russian ? `${all.length} ${ru.plural(all.length, 'поездка', 'поездки', 'поездок')}` : `${all.length} trip${all.length > 1 ? 's' : ''}`})`);
    return told(russian ? `По моим записям: ${joined(each)}.` : `By my notes: ${joined(each)}.`, most[0][1].map(({ entry }) => entry));
  }
  if (which) { const one = /last|latest|recent|послед/iu.test(asked.which) ? lines[0] : lines[lines.length - 1]; return told(phrase(one, russian), [one]); }
  if (ever && its.length === 1) return told(`${russian ? 'Да. ' : 'Yes. '}${phrase(lines[0], russian)}`, lines);
  if (count || ever) return told(russian ? `${ever ? 'Да, как' : 'Как'} минимум ${its.length} ${ru.plural(its.length, 'раз', 'раза', 'раз')}: ${some(places, 8)}.` : `${ever ? 'Yes, at' : 'At'} least ${its.length === 1 ? 'once' : its.length === 2 ? 'twice' : `${its.length} times`}: ${some(places, 8)}.`, lines);
  if (its.length === 1) return told(phrase(lines[0], russian), lines);
  if (/(?<!\p{L})(?:countries|стран\p{L}+)(?!\p{L})/iu.test(q)) {
    const lands = new Set(trips(life).flatMap(({ country }) => country.split(', ')).filter(Boolean));
    const each = [...new Set(its.flatMap(({ where: named, towns }) => (named.length ? named : towns)).flatMap((town) => (lands.has(town) ? town : life.countryOf?.(town) || [])))];
    if (each.length) return told(russian ? `По моим записям: ${joined(each.map(ru.placeRu))}.` : `By my notes: ${joined(each)}.`, lines);
  }
  return told(russian ? `По моим записям: ${some(places, 8)}.` : `By my notes: ${some(places, 8)}.`, lines);
}
const KIN_RU: Record<string, string> = { Mom: 'мама', Dad: 'папа', Grandma: 'бабушка', Grandpa: 'дедушка', Sister: 'сестра', Brother: 'брат' };
