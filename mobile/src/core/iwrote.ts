// "What did I write about my childhood?", «Что я писала про горы?»: my own lines about it, how many there are and since when, and the newest one that is
// about it. "What did I dream about?" and "What have I learned?" are asked the same way, with their own words for it.
//
// "When did I last go to the dentist?": the newest line where I was there. The clinic that writes to me is nobody I met.
//
// In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { otherWord } from './bothways.ts';
import { asWords as plainWords, isNamed, linesOfThings, thingsIn, timeOf, whomIn } from './closest.ts';
import { thousands } from './dates.ts';
import { hurts } from './gentle.ts';
import { fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf, toldOf } from './nearest.ts';
import { namesThem } from './relatives.ts';
import { HEAVY, mayMention } from './thisday.ts';
import * as ru from './words.ts';

export const OWN = new Set(['my note', 'Keep note', 'my line', 'my words', 'my answer', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Threads post', 'LinkedIn post', 'Instagram story']);
export const asSaid = (question: string) => question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/ё/gu, 'е').replace(/\s+/gu, ' ').replace(/^(?:so|and|а|и|ну) /iu, '').trim();
export const partsOf = (text: string) => text.replace(/[’‘]/gu, "'").split(/(?<=[.!?…;:])\s+|\n+|\s+(?=(?:[-–•]|\d{1,2}[.)]) )/u);
/** The line, or the sentence of a long one that says it. */
export const saying = (entry: Entry, says: (part: string) => boolean, russian: boolean): string => {
  const at = partsOf(entry.text);
  // a short note is told with its title: "Mondays after work" alone doesn't say what is on Mondays
  return phrase(at.length < 2 || says(at[0]) || entry.text.length <= 160 ? entry : { ...entry, text: (at.find(says) ?? entry.text).replace(/[;:,]+$/u, '') }, russian);
};
const CRUEL = /(?<!\p{L})(?:tortur\p{L}+|abus\p{L}+|beat(?:en)? (?:up|me|him|her)|murder\p{L}*|raped?|tormented|пыта(?:л|ли|ть)\p{L}*|мучил\p{L}*|избил\p{L}*|изнасил\p{L}+|убил\p{L}*)(?!\p{L})/iu;
/** What people write about and is no everyday thing (bothways.ts has those): English, and how the Russian for it begins. */
const SUBJECTS: [RegExp, RegExp][] = ([
  ['childhood', 'детств'], ['love', 'любов|любви|люблю|любим'], ['fears?|being afraid', 'страх|страш|боюсь'], ['happiness|being happy', 'счасть|счастлив'], ['loneliness|being alone', 'одиночеств|одинок'], ['war', 'войн'], ['friendship|friends', 'дружб|друзь'], ['money', 'деньг|денег'],
  ['death', 'смерт'], ['life', 'жизн'], ['winter', 'зим'], ['summer', 'летом|лето'], ['spring', 'весн'], ['autumn|fall', 'осен'], ['depression', 'депресс'], ['anxiety', 'тревог|тревож'], ['therapy|my therapist', 'терапи|психолог'], ['marriage', 'брак'], ['divorce', 'развод'],
  ['sleep', 'сплю|спала|спал|сон(?!н)|бессонниц'], ['work', 'работ'], ['health', 'здоровь'], ['freedom', 'свобод'], ['dreams?', 'мечт|приснил|снил'], ['politics', 'политик'], ['feminism', 'феминиз'], ['art', 'искусств'], ['music', 'музык'], ['the future|future', 'будущ'], ['home', 'дома|домой|домом'],
] as const).map(([en, russian]) => [new RegExp(`(?<!\\p{L})(?:${en})(?!\\p{L})`, 'iu'), new RegExp(`(?<!\\p{L})(?:${russian})\\p{L}*`, 'iu')]);
/** What nobody wants on the screen when they asked about something else. */
export const INTIMATE = /(?<!\p{L})(?:sex\p{L}*|orgasm\p{L}*|horny|naked|nudes?|masturbat\p{L}*|секс\p{L}*|оргазм\p{L}*|конча(?:л|ю|ть|ет)\p{L}*|кончил\p{L}*|трах\p{L}+|мастурб\p{L}+|возбужд\p{L}+|гол(?:ый|ая|ые|ым|ой|ую))(?!\p{L})/iu;
const yearOf = (entry: Entry) => entry.day.slice(0, 4);

const WROTE = /^(?:what (?:did|have) i (?:ever )?(?:write|written|post(?:ed)?|note|noted)(?: down)? (?:about|on)|(?:show me )?(?:everything|all) i (?:wrote|posted) about|что я (?:писал|написал|записал|записывал)(?:а)? (?<of>о|об|обо|про)|мои (?:записи|посты) (?<of2>о|об|обо|про)) (?<what>.+)$/iu;
/** "What did I write about the canoe first?" has a rule of its own (wroteabout.ts). */
const AT_AN_END = /(?<!\p{L})(?:first|last|latest|recently|lately|originally|впервые|сначала|последн\p{L}+|недавно)(?!\p{L})/iu;
/** "What did I post on Facebook in 2015?" asks where, and not what about. */
const WHERE_IT_IS = /^(?:my )?(?:facebook|fb|instagram|insta|twitter|x|threads|linkedin|telegram|whatsapp|signal|tiktok|youtube|google|keep|(?:my |the )?(?:diary|journal|blog|wall|stories|story|notes?|calendar))$/iu;
/** Asked with a word that says how it comes to be, and not what it is about. */
const DREAMT = /^(?:what (?:did|do|have) i dream(?:t|ed)? (?:about|of)(?: lately| last)?|what (?:were|are) my dreams about|что мне (?:снилось|снится|приснилось)|мои сны|какие (?:мне )?(?:снились |снятся )?сны(?: мне (?:снились|снятся))?)$/iu;
const A_DREAM = /(?<!\p{L})(?:i (?:had|have) (?:a |an |this |such a )?(?:\p{L}+ ){0,2}(?:dream|nightmare)|i dream(?:ed|t) (?:about|of|that) (?!(?:be|hav|go|get|liv|mov|trave|visit)\p{L}*ing)|in my dream|(?:при)?снил(?:ся|ась|ось|ись)|приснит\p{L}*|снится|снятся)(?!\p{L})/iu;
const LEARNT = /^(?:what (?:did|have) i (?:learn(?:ed|t)?)(?: (?:to do|how to do))?|чему я (?:научил|выучил)\p{L}+|что я (?:освоил|выучил)\p{L}*)$/iu;
const LEARNED = /(?<!\p{L})(?:i (?:\p{L}+ )?(?:(?:learned|learnt) (?:to|how to|some|a bit of|the basics|english|turkish|spanish|french|german|italian|portuguese|polish|georgian|hebrew|arabic|japanese|chinese|python|sql)|taught myself|mastered)|(?:^|я )(?:\p{L}+ )?(?:научил(?:ся|ась)|освоил\p{L}?|выучил\p{L}?))(?!\p{L})/iu;
const TIME = / (?:in|during|в|за) (?:19|20)\d\d(?: году?)?$| (?:last|this) year$| в (?:этом|прошлом) году$/iu;

/** What there is of it, said by how much, since when, and the line that is most about it: it has it in its title, or says it more than once, in
 * more than three words, and is no older than it has to be. A line that hurts is told
 * first only when there is no other: I asked about my cat, and not about the worst that was done to one. */
export function toldOfAll(its: { entry: Entry }[], says: (part: string) => boolean, russian: boolean, life: LeadLife, of: string, word: RegExp | null = null): Reply {
  const [newest] = its;
  const [from, to] = [Number(yearOf(its[its.length - 1].entry)), Number(yearOf(newest.entry))];
  const worth = ({ entry }: { entry: Entry }): number => {
    const parts = partsOf(entry.text).filter(says);
    const title = headOf(entry.text);
    const heavy = hurts(entry.text) || HEAVY.test(entry.text) || CRUEL.test(entry.text) || INTIMATE.test(entry.text) || !mayMention(life.mine, entry.text);
    return (heavy ? -4 : 0) + (title && says(title) ? 1 : 0) + Math.min(2, parts.length - 1) * 0.6 + (parts.some((part) => part.length > 40) ? 0.7 : 0) + (word?.test(entry.text) ? 0.7 : 0) + ((Number(yearOf(entry)) - from) / Math.max(1, to - from));
  };
  // of a thousand lines the newest are enough to choose from
  const some = its.slice(0, 200).map((one) => ({ one, n: worth(one) }));
  // a dream is told by the newest that is no bad one
  const best = its.length < 2 ? newest : !word ? (some.find(({ one, n }) => n >= 0 && partsOf(one.entry.text).some((part) => says(part) && part.length > 25)) ?? some.find(({ n }) => n >= 0))?.one ?? newest : some.reduce((a, b) => (b.n > a.n ? b : a)).one;
  const lines = [best, ...its.filter((one) => one !== best)].map(({ entry }) => entry);
  const [last, first] = [yearOf(newest.entry), yearOf(its[its.length - 1].entry)];
  const n = its.length;
  const head = n < 2 ? '' : russian
    ? `Здесь ${ru.thousandsRu(n)} ${ru.plural(n, 'моя запись', 'мои записи', 'моих записей')} ${of}, ${first === last ? `все за ${last} год` : `с ${first} по ${last} год`}. `
    : `${thousands(n)} lines of mine here are about ${of}, ${first === last ? `all from ${last}` : `from ${first} to ${last}`}. `;
  return { kind: 'answer', from: fromOf(best.entry), say: `${head}${saying(best.entry, says, russian)}`, lines: lines.slice(0, 4), rest: lines.slice(4, 24), sure: true, ruled: true };
}

export function whatIWrote(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const plain = q.replace(TIME, '');
  const special = DREAMT.test(plain) ? A_DREAM : LEARNT.test(plain) ? LEARNED : null;
  const asked = special ? undefined : WROTE.exec(plain)?.groups;
  const about = asked?.what;
  if (!special && (!about || AT_AN_END.test(q) || WHERE_IT_IS.test(about))) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const inTime = TIME.test(q) ? timeOf(q.toLowerCase(), life.today) : null;
  const mine = (entry: Entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && (!inTime || inTime(entry.day));
  const byDay = (a: { entry: Entry }, b: { entry: Entry }) => (a.entry.day < b.entry.day ? 1 : -1);
  if (special) {
    const says = (part: string) => special.test(part) && !/\?\s*$/u.test(part) && !/(?<!\p{L})(?:want|would|should|if|хочу|бы|если|надо)(?!\p{L})/iu.test(part);
    const its = life.found.filter((entry) => mine(entry) && partsOf(entry.text).some(says)).map((entry) => ({ entry })).sort(byDay);
    return its.length ? toldOfAll(its, says, russian, life, special === A_DREAM ? (russian ? 'о снах' : 'my dreams') : russian ? 'об этом' : 'what I learned') : null;
  }
  const words = plainWords(about as string).split(' ');
  // "the day I left" and "what Leo said" are asked of a day or of somebody's words
  if (words.length > 4) return null;
  const whos = whomIn(words, life, marks);
  const others = whos.filter(isNamed);
  if (others.length > 1 || whos.some(({ me }) => me && words.length === 1)) return null;
  const { things } = thingsIn(words.join(' '), words, whos);
  if (things.length > 2 || (!things.length && !others.length && !SUBJECTS.some(([en, rus]) => en.test(words.join(' ')) || rus.test(words.join(' '))))) return null;
  const at = linesOfThings(things, life.found);
  // in the words of the question, or in the other language: «горы» for "mountains"
  const subject = words.filter((one) => !/^(?:my|the|мо\p{L}{1,3}|сво\p{L}{1,3})$/u.test(one)).join(' ');
  const row = SUBJECTS.find((both) => both[russian ? 1 : 0].exec(subject)?.[0].length === subject.length);
  const other = others.length ? null : row?.[russian ? 0 : 1] ?? otherWord(subject);
  const own = (text: string) => ({ day: '', kind: 'my note', text }) as Entry;
  const hasIt = (lines: Map<Entry, number>[], entry: Entry): boolean => (lines.length > 0 && lines.every((one) => (one.get(entry) ?? 0) >= 0.8)) || (!!other && other.test(entry.text));
  const some = at.length || other ? life.found.filter((entry) => hasIt(at, entry)) : life.found;
  const its = some.filter((entry) => mine(entry) && others.every((who) => namesThem(who, entry.text)));
  if (!its.length) return null;
  // which sentence has it is known by the same words
  const has = (text: string): boolean => { const one = own(text); return others.every((who) => namesThem(who, text)) && ((!things.length && !other) || hasIt(linesOfThings(things, [one]), one)); };
  const word = new RegExp(`(?<!\\p{L})(?:${words.filter((one) => one.length > 3).map((one) => one.replace(/[^\p{L}\p{N}]/gu, '')).join('|') || 'x^'})(?!\\p{L})`, 'iu');
  return toldOfAll(its.map((entry) => ({ entry })).sort(byDay), has, russian, life, russian ? `${(asked?.of ?? asked?.of2)?.toLowerCase()} ${about}` : about as string, word);
}

// ---------- the last time at the doctor's ----------

/** Who one goes to: how they are asked for, how a line says it, and what is done there. */
const DOCTORS: { asks: string; who: string; done?: string }[] = [
  { asks: 'dentist|стоматолог\\p{L}*|зубн\\p{L}+(?: врач\\p{L}*)?', who: 'dentist|dental clinic|стоматолог\\p{L}*|зубн\\p{L}+', done: '(?:i )?(?:got|had) (?:my |a |two |three )?(?:\\p{L}+ )?(?:tooth|teeth|dental|filling|crowns?|root canal|implants?)|(?:implants?|crowns?|fillings?) were placed|(?:поставил|сделал|вставил|удалил|вылечил|лечил)\\p{L}{0,2} (?:\\p{L}+ )?(?:зуб\\p{L}*|коронк\\p{L}+|имплант\\p{L}*|пломб\\p{L}+)' },
  { asks: 'eye doctor|ophthalmologist|optometrist|окулист\\p{L}*|офтальмолог\\p{L}*', who: 'eye doctor|ophthalmologist|optometrist|окулист\\p{L}*|офтальмолог\\p{L}*' },
  { asks: 'gynecologist|гинеколог\\p{L}*', who: 'gynecologist|гинеколог\\p{L}*' }, { asks: 'dermatologist|дерматолог\\p{L}*', who: 'dermatologist|дерматолог\\p{L}*' }, { asks: 'cardiologist|кардиолог\\p{L}*', who: 'cardiologist|кардиолог\\p{L}*' },
  { asks: 'doctors?|doctor\'s|врач\\p{L}*|доктор\\p{L}*|поликлиник\\p{L}+|clinic|hospital|больниц\\p{L}+', who: 'doctor|dentist|clinic|hospital|ophthalmologist|gynecologist|dermatologist|cardiologist|neurologist|surgeon|врач\\p{L}*|доктор\\p{L}*|больниц\\p{L}+|клиник\\p{L}+|поликлиник\\p{L}+|стоматолог\\p{L}*|офтальмолог\\p{L}*|окулист\\p{L}*|гинеколог\\p{L}*|дерматолог\\p{L}*|кардиолог\\p{L}*|невролог\\p{L}*|терапевт\\p{L}{0,2}|хирург\\p{L}*' },
];
const LAST_AT = DOCTORS.map(({ asks }) => new RegExp(`^(?:when (?:did i last|was the last time i) (?:see|saw|visit(?:ed)?|go to|went to|was at) (?:a |the |my )?(?:${asks})|when was my last (?:${asks})(?:'s)? (?:visit|appointment|checkup)|when was i last at (?:a |the |my )?(?:${asks})|когда я (?:в )?последний раз (?:был|ходил|ездил)\\p{L}? (?:у|к|в) (?:\\p{L}+ )?(?:${asks})|когда я была? (?:в )?последний раз (?:у|в) (?:\\p{L}+ )?(?:${asks}))$`, 'iu'));
/** What I said or wrote in a line, "" for what others did. */
const mineIn = (entry: Entry): string => { const told = entry.kind === 'chat' ? toldOf(entry) : null; return told ? told.mine || (told.by === null ? told.words : '') : OWN.has(entry.kind) ? entry.text : ''; };
const WITH = new WeakMap<Entry[], Map<string, Entry[]>>();
/** The lines where I said something with this pattern in it: a question comes here in several wordings, and every line of a life is read for each. */
function linesOfMineWith(pattern: string, found: Entry[]): Entry[] {
  let known = WITH.get(found);
  if (!known || known.size > 8) WITH.set(found, (known = new Map()));
  let its = known.get(pattern);
  if (!its) { const one = new RegExp(pattern, 'iu'); known.set(pattern, (its = found.filter((entry) => { const text = mineIn(entry); return text !== '' && one.test(text); }))); }
  return its;
}
export function lastAtDoctor(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const which = DOCTORS[LAST_AT.findIndex((one) => one.test(q))];
  if (!which) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const there = new RegExp(`(?<!\\p{L})(?:(?:(?<=^|[.,;:!?\\d)–-] )|(?:i|we|and|then|today|yesterday|i've) )(?:just |finally )?(?:went to|was at|saw|visited|been to|got back from|came from|back from) (?:a |an |the |my |another )?(?:\\p{L}+ )?(?:${which.who})|(?:spent|sat|waited|been sitting) (?:[\\p{L}\\p{N}'-]+ ){0,6}?(?:at|in) (?:a |the |my )?(?:${which.who})|(?:был|ходил|сходил|съездил|ездил|вернул|попал|забежал)(?:а|и|ась|ся)? (?:\\p{L}+ ){0,3}?(?:у|к|в|от|на при[её]ме? у) (?:\\p{L}+ ){0,2}?(?:${which.who})${which.done ? `|${which.done}` : ''})(?!\\p{L})`, 'iu');
  const taken = new RegExp(`(?<!\\p{L})(?:took|drove|brought) me to (?:the |a |my )?(?:${which.who})(?!\\p{L})|(?:отвез|отвел|сводил)\\p{L}{0,2} меня (?:к|в) (?:${which.who})`, 'iu');
  // "Dentist, one filling"
  const first = new RegExp(`^(?:${which.who})(?:[,:.]|$)(?!.*(?<!\\p{L})(?:tomorrow|next|at \\d|завтра|в \\d)(?!\\p{L}))`, 'iu');
  const no = /(?<!\p{L})(?:didn't|not|never|should|need to|have to|want|will|tomorrow|mom|dad|mother|father|she|he|her|his|не|надо|нужно|хочу|завтра|мам\p{L}+|пап\p{L}+|муж\p{L}*|он|она)(?!\p{L})/iu;
  // most lines have nobody of the kind in them, and are not read by the patterns above
  const some = `${which.who}${which.done ? `|${which.done}` : ''}`;
  // "Leo went to the dentist" is his
  const names = new Set(life.people.filter(({ group }) => !group).map(({ name }) => name.split(' ')[0].toLowerCase()));
  const says = (part: string) => taken.test(part) || (first.test(part) && !no.test(part)) || there.test(part) && !no.test(part) && !names.has((/^\P{L}*(\p{L}+)/u.exec(part)?.[1] ?? '').toLowerCase()) && !/\?\s*$/u.test(part);
  const its = linesOfMineWith(some, life.found).filter((entry) => entry.day.length === 10 && entry.day <= life.today && !hide?.(entry) && partsOf(mineIn(entry)).some(says)).sort((a, b) => (a.day < b.day ? 1 : -1));
  if (!its.length) return null;
  return { kind: 'answer', from: fromOf(its[0]), say: its[0].kind === 'chat' ? phrase(its[0], russian) : saying(its[0], says, russian), lines: its.slice(0, 3), rest: its.slice(3, 8), sure: true, ruled: true };
}
