// Plain facts about somebody of mine that one line of my life says: what they do for a living, where they live, what my cat is called,
// what grade my child is in, when somebody came to see me, what I charge for a lesson. The search finds a line with the word in it: "a
// wish of mine: live by the sea" for "where does Anna live?". Here only a line that says it counts, else "Nothing here says so."
//
// In English and Russian. Phone-only.

import { placeAsked, sameName, tellable, tidy } from './again.ts';
import { careHidden, sentences, words, type Entry, type Marks } from './ask.ts';
import { kinOf } from './kin.ts';
import { linesOf, toldIn } from './kinlines.ts';
import { childCalled } from './mychild.ts';
import { cases, isPetOf } from './pets.ts';
import { nameOnly } from './relatives.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { isMyChild, mayBe, type Place } from './oneplace.ts';
import * as ru from './words.ts';

const NOTHING = { en: 'Nothing here says so.', ru: 'Здесь об этом ничего не сказано.' };
const nothing = (russian: boolean): Reply => ({ kind: 'unknown', why: NOTHING[russian ? 'ru' : 'en'], rest: [], settled: true });
const newest = (a: Entry, b: Entry) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
const low = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'");
/** Not so, not yet, not theirs, or only asked. */
const NOT_SO = /\?|(?<!\p{L})(?:not|no|never|if|wish|want\p{L}*|used to|would|could|should|friend|cousin|не|нет|никогда|если|хоч\p{L}+|бы|раньше|подруг\p{L}+|друг\p{L}*)(?!\p{L})|n't(?!\p{L})/iu;

type Whom = { kin: string | null; names: string[]; is: (word: string) => boolean };
/** Whether a word is the name of the last few people asked about: a question holds it against every word of a life, more than once. */
const HELD = new Map<string, Map<string, boolean>>();
function once(who: string, is: (word: string) => boolean): (word: string) => boolean {
  let words = HELD.get(who);
  if (!words) {
    if (HELD.size > 1) HELD.clear(); // two at most: a life has a hundred thousand words, and a phone little room
    HELD.set(who, (words = new Map()));
  }
  const had = words;
  return (word) => { let its = had.get(word); if (its === undefined) had.set(word, (its = is(word))); return its; };
}
/** Who a question is about: somebody of my family, or somebody I write with. */
function whom(asked: string, life: LeadLife, marks: Marks): Whom | null {
  const said = asked.replace(/^(?:my|our|the|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}|у) /u, '').replace(/'s?$/u, '').trim();
  if (!said || said.split(' ').length > 2) return null;
  const child = /^(?:son|daughter|kid|child|сын\p{L}*|доч\p{L}+|реб[её]н\p{L}+)$/u.test(said);
  const people = life.people.filter(({ name, group }) => !group && !marks.quiet.has(name));
  const kin = kinOf(said);
  // «Оля сестра» is my sister, «Катя мама Лёвы» is not my mother
  const called = kin ? people.filter(({ name }) => name.includes(' ') && kinOf(name.split(' ').pop() as string) === kin) : [];
  const own = child ? people.filter(({ name }) => isMyChild(name, life)) : [];
  const names = (child ? (own.length === 1 ? own : []) : people.filter(({ name }) => sameName(firstOf(name), said) || isPetOf(firstOf(name), said) || name.toLowerCase() === said || called.length === 1 && called[0].name === name)).map(({ name }) => name);
  // somebody I don't write with, by the name my lines have: «денис»
  if (!names.length && !kin && !child) { const only = nameOnly(said, life); return only ? { kin: null, names: [], is: once(`only ${only.first}`, (word) => word.length > 2 && (sameName(only.first, word) || isPetOf(only.first, low(word)) || cases(low(only.first)).includes(low(word)))) } : null; }
  if (names.some((name) => !sameName(firstOf(name), firstOf(names[0])) && !sameName(firstOf(names[0]), firstOf(name)))) return null; // two people
  return { kin, names, is: once(names.length ? `names ${names.join('|')}` : `said ${said}`, (word) => word.length > 1 && (names.some((name) => sameName(firstOf(name), word) || (word.length > 2 && isPetOf(firstOf(name), word))) || (!names.length && sameName(said, word)))) };
}

type Line = { entry: Entry; text: string };
/** What I wrote about them to somebody else or for myself, and what they wrote to me about themselves. */
function linesAbout(who: Whom, life: LeadLife, hide: ((entry: Entry) => boolean) | null): { mine: Line[]; theirs: Line[] } {
  const mine: Line[] = [];
  const theirs: Line[] = [];
  const names = (text: string) => (text.match(/\p{L}+/gu) ?? []).some(who.is);
  for (const entry of life.found) {
    if (entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) continue;
    if (entry.kind !== 'chat') { if ((OWN.has(entry.kind) || entry.kind === 'calendar') && names(entry.text)) mine.push({ entry, text: entry.text }); continue; }
    const told = toldIn(entry.text);
    if (!told) continue;
    if (told.by !== null && who.names.includes(told.by) && !told.group) { if (told.words) theirs.push({ entry, text: told.words }); } else if (told.mine && names(told.mine)) mine.push({ entry, text: told.mine }); else if (!who.names.length && !who.kin && told.words && names(told.words)) mine.push({ entry, text: told.words });
  }
  if (who.kin && !who.names.length) for (const entry of linesOf(who.kin, life, hide)) { const told = entry.kind === 'chat' ? toldIn(entry.text) : null; mine.push({ entry, text: told ? `${told.words} … ${told.mine}` : entry.text }); }
  return { mine: mine.sort((a, b) => newest(a.entry, b.entry)), theirs: theirs.sort((a, b) => newest(a.entry, b.entry)) };
}
/** The newest line one of whose sentences passes. */
const saying = (lines: Line[], passes: (sentence: string) => boolean, life: LeadLife | null): Entry | undefined =>
  lines.find(({ text }) => (!life || tellable(life, text)) && sentences(text).some((one) => !NOT_SO.test(one) && passes(low(one))))?.entry;

const from = (entry: Entry): 'chats' | 'calendar' | 'mine' => (entry.kind === 'chat' ? 'chats' : entry.kind === 'calendar' ? 'calendar' : 'mine');
const told = (entries: Entry[], russian: boolean, before = '', after = ''): Reply => ({ kind: 'answer', sure: true, from: from(entries[0]), say: `${before}${phrase(entries[0], russian).replace(/([^.!?”…])$/u, after ? '$1.' : '$1')}${after}`, lines: entries.slice(1, 4), rest: entries.slice(4, 20) });
const picked = (lines: (Entry | undefined)[], russian: boolean): Reply => { const all = lines.filter((one): one is Entry => one !== undefined).sort(newest); return all.length ? told(all, russian) : nothing(russian); };

// ---------- what they do for a living ----------

const JOB = [/^(?:what do|where do) (i) (?:do for (?:a living|work|a job|money)|work)$/u, /^what does (.+?) do(?: for (?:a living|work|a job|money))?$/u, /^what(?:'s| is) (.+?)(?:'s|s)? (?:job|profession|occupation|line of work)$/u, /^where does (.+?) work(?: now| these days)?$/u, /^who does (.+?) work for$/u];
const JOB_RU = [/^(?:а )?(?:кем|где) (?:сейчас |теперь )?работает (.+)$/u, /^(?:а )?(?:кем|где) (.+?) (?:сейчас |теперь )?работает$/u, /^чем (?:зарабатывает|занимается) (.+)$/u, /^кто (.+?) по профессии$/u, /^кем (.+?) работает$/u, /^какая (?:работа|профессия) у (.+)$/u];
const JOBS = `producer|composer|arranger|actor|actress|singer|film director|architect|teacher|tutor|nurse|doctor|surgeon|engineer|programmer|developer|designer|accountant|lawyer|attorney|paralegal|plumber|electrician|carpenter|chef|cook|baker|barber|hairdresser|realtor|driver|mechanic|pharmacist|dentist|vet|veterinarian|journalist|writer|editor|photographer|musician|manager|salesman|welder|machinist|waiter|waitress|bartender|cashier|librarian|professor|scientist|physicist|banker|cop|police officer|firefighter|paramedic|pilot|translator|therapist|psychologist|psychiatrist|producer|composer|actor|actress|artist|contractor|inspector|roofer|painter|student|social worker|consultant|analyst|secretary|receptionist|farmer|soldier|priest|pastor|coach|trainer`;
const JOBS_RU = `продюсер|композитор|аранжировщик|акт[её]р|актриса|певец|певица|режисс[её]р|архитектор|учител[ья]|учительница|репетитор|медсестра|медбрат|врач|хирург|инженер|программист(?:ка)?|разработчик|дизайнер|бухгалтер|юрист|адвокат|сантехник|электрик|плотник|повар|пекарь|парикмахер|водитель|механик|фармацевт|аптекарь|стоматолог|ветеринар|журналист(?:ка)?|писатель|редактор|фотограф|музыкант|менеджер|сварщик|токарь|официант(?:ка)?|бармен|кассир|продавец|библиотекарь|профессор|преподаватель(?:ница)?|физик|химик|полицейский|пожарный|пилот|л[её]тчик|переводчи(?:к|ца)|психолог|психиатр|продюсер|композитор|акт[её]р|актриса|художни(?:к|ца)|строитель|студент(?:ка)?|консультант|аналитик|секретарь|фермер|военный|священник|тренер|воспитательница`;
const IS_JOB = new RegExp(`(?:(?:he|she|they|who) (?:is|are|was)|(?:he|she)'s|is|works as|working as|job as|became|,|:) (?:(?:an?|the|now|also|really|still) )*(?:[\\p{L}\\d-]+ ){0,2}(?:${JOBS})(?!\\p{L})|(?<!\\p{L})works? (?:at|for|in|as) (?!home|out|on )|(?<!\\p{L})(?:got|has|started) (?:the|a|his|her|their) (?:new )?job`, 'u');
const IS_JOB_RU = new RegExp(`(?:,|-|–|—|он|она|это|работает|стал|стала) ?(?:хорош\\p{L}+ |главн\\p{L}+ |теперь )*(?:${JOBS_RU})(?!\\p{L})|(?<!\\p{L})работает (?:в|на|у|с|\\p{L}+(?:ом|ем|ей|ой|ером|истом))(?!\\p{L})|(?<!\\p{L})устроил(?:ся|ась) (?:в|на|к|\\p{L}+(?:ом|ем|ей|ой))(?!\\p{L})`, 'u');
const MY_JOB = new RegExp(`(?<!\\p{L})(?:i|we) (?:got|have|started) (?:the|a|my) (?:new )?job|(?<!\\p{L})i(?:'m| am) (?:an?|the|now an?) (?:\\p{L}+ )?(?:${JOBS})(?!\\p{L})|(?<!\\p{L})i work (?:at|for|as|in)(?!\\p{L})|(?<!\\p{L})(?:my new job|new job at|got hired|started (?:at|working at))(?!\\p{L})`, 'u');
const MY_JOB_RU = new RegExp(`(?<!\\p{L})(?:я )?(?:работаю (?:в|на|у|\\p{L}+(?:ом|ем|ей|ой))|устроил(?:ся|ась)|вышел на (?:новую )?работу|вышла на (?:новую )?работу|меня взяли(?: на работу)?|взяли на работу|моя новая работа)(?!\\p{L})|(?:^|[.!,] )я (?:\\p{L}+(?:ый|ий|ая|ой) )?(?:${JOBS_RU})(?!\\p{L})`, 'u');

/** «Денис. инженер, смешной»: the work right after the name. */
const JOB_NEXT = new RegExp(`^[.,:]? (?:he's |she's |is |он |она |это )?(?:an? )?(?:\\p{L}+ )?(?:${JOBS}|${JOBS_RU})(?!\\p{L})`, 'u');
const jobAfter = (text: string, who: Whom): boolean => [...text.matchAll(/\p{L}+/gu)].some(({ 0: word, index }) => who.is(word) && JOB_NEXT.test(low(text.slice(index + word.length, index + word.length + 60))));

// ---------- where they live ----------

const LIVES = [/^where (?:does|do|is|are) (.+?) (?:live|lives|living|based)(?: now| these days| at)?$/u, /^(?:what|which) (?:city|town|country|state) (?:does|do) (.+?) live in(?: now)?$/u];
const LIVES_RU = [/^(?:а )?где (?:сейчас |теперь )?(?:живет|проживает) (.+)$/u, /^(?:а )?где (.+?) (?:сейчас |теперь )?(?:живет|живут)$/u, /^в как(?:ом городе|ой стране) (?:сейчас )?живет (.+)$/u, /^в как(?:ом городе|ой стране) (.+?) живет$/u];
const THEY_LIVE = /(?<!\p{L})(?:lives?|living|moved|moving|settled) (?:back )?(?:in|to|near|on|at) (?!with|the|bed|a |an )\p{L}|(?<!\p{L})(?:жив[её]т|живут|переехал\p{L}*|перебрал\p{L}+) (?:в|на|под|во) (?!сво\p{L}+|мир\p{L}+|друг\p{L}+)\p{L}/u;
const I_LIVE = /(?<!\p{L})(?:i|we|i'm|we're|im|were) (?:(?:now|finally|just|still) )*(?:live|living|moved|moving) (?:back )?(?:in|to|near) (?!with|the |a |an |my |our )\p{L}|(?<!\p{L})(?:живу|живем|переехал\p{L}*|переезжаю|переезжаем) (?:в|на|под|во) (?!сво\p{L}+|мир\p{L}+|друг\p{L}+|нов\p{L}+|\p{L}+ недел\p{L}*|выходн\p{L}+|(?:комнат|квартир|дом)\p{L}*)\p{L}/u;
/** "In Berlin", «в берлине»: the town somebody names month after month is where they are. */
const IN_TOWN = /(?<!\p{L})(?:here in|in|в|во) (\p{L}{4,})/gu;

// ---------- what a pet is called ----------

const PETS: [asks: string, says: string][] = [
  ['cat|kitten|kitty|кошк\\p{L}+|кот|кота|котенк\\p{L}+|котен\\p{L}+', 'cat|kitten|kitty|кошк\\p{L}+|кот|кота|котенк\\p{L}+|котенок|котик\\p{L}*'],
  ['dog|puppy|собак\\p{L}+|п[её]с|пса|щенк\\p{L}+|собачк\\p{L}+', 'dog|puppy|pup|собак\\p{L}+|пес|пса|щен\\p{L}+|собачк\\p{L}+'],
  ['parrot|попуга\\p{L}+', 'parrot|попуга\\p{L}+'], ['hamster|хомяк\\p{L}*', 'hamster|хомяк\\p{L}*'], ['rabbit|bunny|кролик\\p{L}*', 'rabbit|bunny|кролик\\p{L}*'], ['horse|лошад\\p{L}+', 'horse|лошад\\p{L}+'], ['turtle|tortoise|черепах\\p{L}+', 'turtle|tortoise|черепах\\p{L}+'],
];
const PET_NAME = /^(?:what(?:'s| is| was)|whats) (?:my|our|the) (?:old |new |first )?(\p{L}+?)(?:'s|s)? (?:name|called)$|^what (?:did|do) (?:i|we) (?:name|call) (?:my|our|the) (?:new )?(\p{L}+)$|^(?:а )?как (?:зовут|звать|звали|назвали|мы назвали) (?:(?:мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) )?(\p{L}+)$|^(?:а )?как (\p{L}+) зовут$/u;
const NO_NAME = new Set('and the a an my our your his her its it him them they he she we me you new old and or but so is was for with from at in on to of not that this here there now then today really very just got get cat dog pet kitty puppy boy girl good bad mr mrs vet shots food toy bed house loves love looks und not у нас мой моя мое наш наша на в и а но не да нет это она он ее его теперь сейчас сегодня уже еще очень как что где когда дома опять злая злой рыжая рыжий черная черный белая белый серая серый маленькая маленький большая большой старая старый новая новый also when who what where how why are were had been will would can could did does done one two three all any some its which while'.split(' '));
const A_PET = new RegExp(`^(?:${PETS.map((some) => some.join('|')).join('|')})$`, 'u');
/** "A friend's dog is called Pip" in a post of mine names no dog of mine. */
const OF_OURS = /(?<!\p{L})(?:my|our|we|us|мо[йяеию]\p{L}{0,2}|наш(?!л|[её]л)\p{L}*|мы|у нас|у меня)(?!\p{L})/u;
/** The name a line gives to a pet of mine: "our cat Pixel", «назвали буся», "got a beagle, named Buster". */
function petCalled(kind: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null): { name: string; entry: Entry } | null {
  const its = PETS.find(([asks]) => new RegExp(`^(?:${asks})$`, 'u').test(kind))?.[1];
  if (!its) return null;
  const mine = life.found.flatMap((entry) => {
    if (entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) return [];
    if (entry.kind !== 'chat') return OWN.has(entry.kind) || entry.kind === 'calendar' ? [{ entry, text: entry.text }] : [];
    const line = toldIn(entry.text);
    return line?.mine ? [{ entry, text: line.mine }] : [];
  });
  const direct = [`(?<!\\p{L})(?:my|our) (?:\\p{L}+ )?(?:${its}),? (?:named |called |is called |is )?(\\p{L}{3,})`, `(?<!\\p{L})(?:adopted|got|have|bought|brought home) (?:a|an|our|my) (?:\\p{L}+ )?(?:${its})(?:,| named| called|:) (?:named |called )?(\\p{L}{3,})`,
    `(?<!\\p{L})(\\p{L}{3,}),? (?:the|our|my|наш|наша|мой|моя) (?:${its})(?!\\p{L})`, `(?<!\\p{L})(?:у нас|у меня|завели|взяли|наша|наш|моя|мой) (?:теперь |новая |новый |есть )*(?:${its})[,:-]? (?:по имени |зовут )?(\\p{L}{3,})`].map((one) => new RegExp(one, 'gu'));
  const pet = new RegExp(`(?<!\\p{L})(?:${its})(?!\\p{L})`, 'u');
  const named = /(?<!\p{L})(?:named?|names|naming (?:him|her|it)|name is|name's|called|call(?:ing)? (?:him|her|it)|назвал\p{L}*|зовут|кличка|имя)[: ]+(?:him |her |it |ее |его )?(\p{L}{3,})/gu;
  // the name may be in another message of the day the pet was told of, but a post of that day about somebody's name isn't of it
  const days = new Set(mine.filter(({ entry, text }) => entry.kind === 'chat' && pet.test(low(text))).map(({ entry }) => entry.day));
  const votes = new Map<string, { n: number; first: { name: string; entry: Entry } }>();
  for (const { entry, text } of mine) {
    for (const one of [...direct, ...((entry.kind === 'chat' ? days.has(entry.day) : pet.test(low(text)) && OF_OURS.test(low(text))) ? [named] : [])]) for (const found of low(text).matchAll(one)) {
      const word = found.slice(1).find(Boolean) as string;
      if (NO_NAME.has(word) || ru.SMALL.has(word) || A_PET.test(word)) continue; // «зовут всех к столу» names nobody
      const vote = votes.get(word) ?? { n: 0, first: { name: word, entry } };
      vote.n += 1;
      if (entry.day < vote.first.entry.day) vote.first.entry = entry;
      votes.set(word, vote);
    }
  }
  if (!votes.size) return null;
  // a name comes back in other lines, mine or theirs; a word after "our cat" does not
  const seen = new Map([...votes.keys()].map((word) => [word, 0]));
  for (const { kind, day, text } of life.found) {
    if (day > life.today || !(kind === 'chat' || kind === 'calendar' || OWN.has(kind))) continue;
    for (const word of new Set(low(text).match(/\p{L}{3,}/gu) ?? [])) for (const name of votes.keys()) if (word === name || (word.length > 3 && word[0] === name[0] && sameName(name, word))) seen.set(name, (seen.get(name) as number) + 1);
  }
  const often = [...votes.values()].map((vote) => ({ ...vote, seen: seen.get(vote.first.name) as number })).filter(({ seen, first }) => seen > 1 || new RegExp(`(?<!\\p{L})${first.name.replace(/^\p{L}/u, (one) => one.toUpperCase())}(?!\\p{L})`, 'u').test(first.entry.text)).sort((a, b) => b.seen - a.seen);
  return often[0]?.first ?? null;
}

// ---------- what grade my child is in ----------

const GRADE = [/^(?:what|which) (?:grade|class|year)(?: at school)? (?:is|are) (.+?)(?: in)?(?: now| this year)?$/u, /^(?:в )?каком классе (?:сейчас )?(?:учится )?(.+)$/u, /^(?:в )?каком (.+?) классе$/u, /^(.+?) в каком классе$/u];
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const NTH_RU = ['перв', 'втор', 'трет', 'четверт', 'пят', 'шест', 'седьм', 'восьм', 'девят', 'десят', 'одиннадцат'];
/** The grade a line says, and 0 for kindergarten in English. */
function gradeIn(text: string): number | null {
  const one = /(?<![\d\p{L}])(\d{1,2})(?:st|nd|rd|th)? grade(?!\p{L})|(?<![\d\p{L}])(\d{1,2})(?:-?\p{Ll}{1,2})? класс(?:е|у)?(?!\p{L})/u.exec(text);
  const n = one ? Number(one[1] ?? one[2]) : /(?<!\p{L})(?:starts?|started|starting|first day of|in) kindergarten(?!\p{L})/u.test(text) ? 0 : ((): number => {
    const word = /(?<!\p{L})(\p{L}+) grade(?!\p{L})/u.exec(text)?.[1];
    const word_ = /(?<!\p{L})(\p{L}+) класс(?:е|у)?(?!\p{L})/u.exec(text)?.[1];
    return word && NTH.includes(word) ? NTH.indexOf(word) + 1 : word_ ? NTH_RU.findIndex((stem) => word_.startsWith(stem)) + 1 || -1 : /(?<!\p{L})первоклассни/u.test(text) ? 1 : -1;
  })();
  return n >= 0 && n <= 12 ? n : null;
}
const schoolYear = (day: string) => Number(day.slice(0, 4)) - (day.slice(5) < '08-15' ? 1 : 0);
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

// ---------- when they came to see me ----------

const VISITED = [/^when (?:did|was) (.+?) (?:last )?(?:visit|visiting|visit (?:me|us)|come (?:over|here|to visit|to see (?:me|us)|to stay|visit)|stay(?: with (?:me|us))?|(?:come|came) to (?:my|our) (?:place|home|house))(?: last)?$/u, /^when was the last time (.+?) (?:visited|came over|came here|came to (?:visit|see (?:me|us)|stay)|stayed with (?:me|us)|was here)(?: (?:me|us))?$/u];
const VISITED_RU = [/^когда (?:в последний раз |последний раз )?(?:ко мне |к нам |у меня |у нас )?(?:приезжал|приехал|прилетал|прилетел|гостил|приходил)\p{L}{0,2} (?:ко мне |к нам )?(?:в гости )?(.+)$/u, /^когда (?:в последний раз |последний раз )?(.+?) (?:в последний раз |последний раз )?(?:ко мне |к нам |у меня |у нас )?(?:приезжал|приехал|прилетал|прилетел|гостил|приходил)\p{L}{0,2}(?: ко мне| к нам| в гости| у меня| у нас)*$/u];
const CAME = /(?<!\p{L})(?:visit\p{L}*|came (?:over|to|here|for|by)|is here|are here|arriv\p{L}+|landed|stay(?:ed|ing|s) with (?:me|us)|приехал\p{L}{0,2}|приезжал\p{L}{0,2}|прилетел\p{L}{0,2}|прилетал\p{L}{0,2}|гостил\p{L}{0,2}|в гостях у (?:меня|нас)|у нас в гостях)(?!\p{L})/u;

// ---------- what I charge ----------

const CHARGE = /^how much (?:do|should|did) i (?:charge|ask|take|get|bill)(?: (?:for|per) (?<for>.+))?$|^what (?:do i charge|are my (?:rates|prices)|is my (?:rate|price))(?: (?:for|per) (?<per>.+))?$|^(?:а )?(?:сколько|почем) я (?:беру|прошу|получаю)(?: за (?<za>.+))?$|^сколько (?:стоит|стоят) (?:у меня )?(?:мо\p{L}{1,3} )(?<moi>.+)$/u;
const YOUR_PRICE = /(?<!\p{L})(?:(?:do|would|will) you charge|your (?:rate|price|fee)s?|(?:вы |ты )?(?:берете|берешь)|у вас стоит)(?!\p{L})/u;
const ASKS_PRICE = /(?<!\p{L})(?:how much|what do you charge|your (?:rate|price)s?|сколько (?:стоит|стоят|бер[её]те|берешь|вы берете|будет стоить)|какая (?:у вас )?цена|какие (?:у вас )?цены|почем)(?!\p{L})/u;

const KIN_NAME = /^what(?:'s| is) my (\p{L}+?)(?:'s|s)? (?:first )?name$|^как зовут (?:моего |мою |нашу |нашего )?(\p{L}+)$/u;
const WHICH_CHILD = /^who(?:'s| is) (?:my|our) (son|daughter)$|^what(?:'s| is) (?:my|our) (son|daughter)(?:'s|s)? name$|^кто (?:мой|моя) (сын|дочь|дочка)$|^как зовут (?:моего|мою|нашего|нашу) (сына|дочь|дочку)$/u;
const MY_CHILDREN = /^who are (?:my|our) (?:kids|children)$|^what are (?:my|our) (?:kids|children)(?:'s|s)? names$|^(?:кто (?:мои|наши) дети|как зовут (?:моих|наших) детей)$/u;
const first = (asked: RegExp[], q: string) => asked.map((one) => one.exec(q)?.slice(1).find(Boolean)).find(Boolean) ?? null;

/** "My aunt and her son moved to Bergen": the one who lives there stands close before it, and I don't. */
function theyLive(one: string, is: (word: string) => boolean): boolean {
  const its = THEY_LIVE.exec(one);
  const near = (one.slice(0, its?.index ?? 0).match(/\p{L}+/gu) ?? []).slice(-6);
  const at = near.findLastIndex(is);
  return at >= 0 && !near.slice(at + 1).some((word) => /^(?:i|my|me|я|мо[йяие])$/u.test(word));
}

export function ofThem(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind === 'unknown' ? reply.settled && !WHICH_CHILD.test(low(tidy(question))) && !MY_CHILDREN.test(low(tidy(question))) : reply.kind !== 'answer') return null;
  const russian = ru.isCyrillic(question);
  const q = low(tidy(question));
  const searched = reply.kind === 'unknown' || (reply.kind === 'answer' && !reply.sure && ['chats', 'post', 'mine', 'note', 'diary', 'calendar'].includes(reply.from));
  const hide = careHidden(marks, question, life.today);

  const lives = first(russian ? LIVES_RU : LIVES, q);
  if (lives && !/^(?:i|we|я|мы)$/u.test(lives)) {
    const who = whom(lives, life, marks);
    // "Where does my son live?" is not where I live
    // nor is "Where does Rudy live?", when nothing here knows a Rudy
    if (!who) return reply.kind === 'answer' && reply.from === 'counted' && !placeAsked(lives).known.length && /^\p{L}+$/u.test(lives) ? nothing(russian) : null;
    if (!(searched || (reply.kind === 'answer' && reply.from === 'counted'))) return null;
    const { mine, theirs } = linesAbout(who, life, hide);
    const said = [saying(theirs, (one) => I_LIVE.test(one), life), saying(mine, (one) => theyLive(one, who.is), life)];
    if (said.some(Boolean)) return picked(said, russian);
    const months = new Map<string, Set<string>>();
    const places = new Set([...(life.homes?.values() ?? []), ...life.found.filter(({ kind }) => kind === 'trip').map(({ text }) => /^Trip to (.+?) \(/u.exec(text)?.[1] ?? '')].flatMap((place) => place.split(/, | and /u)).filter((place) => place.length > 3));
    const placeOf = (word: string) => [...places].find((place) => low(place) === word || ru.nameHasTyped(place, ru.typedName(word)));
    // «в берлине», and not «в новосиб? не знаю»
    const townsIn = (text: string) => sentences(text).filter((one) => !NOT_SO.test(one)).flatMap((one) => [...low(one).matchAll(IN_TOWN)].map((found) => found[1])).filter((word) => !ru.isCyrillic(word) || /[еио]$/u.test(word)).map(placeOf).filter((place) => place !== undefined);
    for (const { entry, text } of theirs) for (const place of townsIn(text)) months.set(place, (months.get(place) ?? new Set()).add(entry.day.slice(0, 7)));
    const [town] = [...months].filter(([, seen]) => seen.size > 2).sort((a, b) => b[1].size - a[1].size);
    if (!town) return nothing(russian);
    const lines = theirs.filter(({ text }) => tellable(life, text) && townsIn(text).includes(town[0])).map(({ entry }) => entry);
    return lines.length ? told(lines, russian) : nothing(russian);
  }
  // "Who is my son?", «как зовут мою дочь»: who I call that in my messages
  const child = WHICH_CHILD.exec(q)?.slice(1).find(Boolean);
  if (child && (searched || (reply.kind === 'answer' && reply.from === 'chats'))) {
    const name = childCalled(/^(?:son|сын)/u.test(child), life);
    if (name) return { kind: 'answer', sure: true, from: 'counted', say: russian ? `Судя по переписке, это ${name}.` : `Going by my messages, it’s ${name}.`, lines: [], rest: [] };
  }
  // "Who are my kids?": the two that can be told by my messages
  if (MY_CHILDREN.test(q) && (searched || (reply.kind === 'answer' && reply.from === 'chats'))) {
    const names = [childCalled(true, life), childCalled(false, life)].filter((one): one is string => one !== null);
    if (names.length) return { kind: 'answer', sure: true, from: 'counted', say: russian ? `Судя по переписке, это ${names.join(' и ')}.` : `Going by my messages, it’s ${names.join(' and ')}.`, lines: [], rest: [] };
  }
  // «как зовут сестру», when a chat is called «Оля сестра»
  const kinWord = first([KIN_NAME], q);
  const kin = kinWord ? kinOf(kinWord) : null;
  if (kin && searched) {
    const [only, ...others] = life.people.filter(({ name, group }) => !group && !marks.quiet.has(name) && name.includes(' ') && kinOf(name.split(' ').pop() as string) === kin && mayBe(kin.toLowerCase() as Place, name, life));
    if (only && !others.length) return { kind: 'answer', sure: true, from: 'counted', say: russian ? `${firstOf(only.name)}. В моих чатах: «${only.name}».` : `${firstOf(only.name)}. In my chats it’s “${only.name}”.`, lines: [], rest: [] };
  }
  if (!searched) return null;

  const job = first(russian ? JOB_RU : JOB, q);
  // what I do myself, when no job of mine is in my data: "i inspect ladders for a living"
  if ((job && /^(?:i|я)$/u.test(job)) || /^(?:what(?:'s| is) my job|кто я по профессии|какая у меня (?:работа|профессия))$/u.test(q)) {
    const mine = life.found.flatMap((entry) => { const text = entry.kind === 'chat' ? toldIn(entry.text)?.mine ?? '' : OWN.has(entry.kind) ? entry.text : ''; return text && entry.day <= life.today && !hide?.(entry) ? [{ entry, text }] : []; }).sort((a, b) => newest(a.entry, b.entry));
    return picked([saying(mine, (one) => /(?<!\p{L})i (?:\p{L}+ ){1,5}for a living(?!\p{L})/u.test(one), null) ?? saying(mine, (one) => (ru.isCyrillic(one) ? MY_JOB_RU : MY_JOB).test(one), null)], russian);
  }
  if (job && !/^(?:we|мы)$/u.test(job)) {
    const who = whom(job, life, marks);
    if (!who) return null;
    const { mine, theirs } = linesAbout(who, life, hide);
    const near = (one: string) => (one.match(/\p{L}+/gu) ?? []).some((word) => who.is(word));
    // "I was hired at the lighthouse, and Leo lost his keys": the job is mine, and he comes after it
    const theirJob = (one: string) => { const is = (ru.isCyrillic(one) ? IS_JOB_RU : IS_JOB).exec(one); return !!is && near(one.slice(0, is.index + 1)) && !/(?<!\p{L})(?:i|me|my|я|меня|мне|мо[йяюе]\p{L}*)(?!\p{L})[^.;]*$/u.test(one.slice(0, is.index).replace(/^my (?=\p{L}+ )/u, '')); };
    // «его зовут леван, ему 44, архитектор»: the name and the work in one sentence. A job at a hospital is no illness
    return picked([saying(theirs, (one) => (ru.isCyrillic(one) ? MY_JOB_RU : MY_JOB).test(one), null), saying(mine, theirJob, null) ?? mine.find(({ text }) => jobAfter(text, who))?.entry], russian);
  }

  const pet = first([PET_NAME], q);
  if (pet) {
    const its = petCalled(pet, life, hide);
    // "my name is Leo" beside a line about the cat
    const called = its && !life.people.some(({ name, group, messages }) => !group && (messages ?? 0) > 20 && low(firstOf(name)) === low(its.name)) ? its : null;
    if (!called) return PETS.some(([asks]) => new RegExp(`^(?:${asks})$`, 'u').test(pet)) && reply.kind === 'answer' && !(/“|«/u.test(reply.say) && /(?<!\p{L})\p{Lu}\p{Ll}+/u.test(reply.say.replace(/^.*?[“«]/su, ''))) ? nothing(russian) : null;
    const name = called.name.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
    return told([called.entry], russian, russian ? `${name}. ` : `My ${pet}’s name is ${name}. `);
  }

  const grade = first(GRADE, q);
  if (grade) {
    const who = whom(grade, life, marks);
    if (!who) return null;
    const lines = linesAbout(who, life, hide).mine.filter(({ text }) => { const one = low(text); return gradeIn(one) !== null && !NOT_SO.test(one) && (one.match(/\p{L}+/gu) ?? []).some((word) => who.is(word)); });
    if (!lines.length) return nothing(russian);
    const now = (gradeIn(low(lines[0].text)) as number) + schoolYear(life.today) - schoolYear(lines[0].entry.day);
    const same = schoolYear(life.today) === schoolYear(lines[0].entry.day);
    const after = same || now > (russian ? 11 : 12) ? '' : russian ? ` Значит, сейчас ${now}-й класс.` : ` That makes it ${ordinal(now)} grade now.`;
    return told(lines.map(({ entry }) => entry), russian, '', after);
  }

  const came = first(russian ? VISITED_RU : VISITED, q);
  if (came) {
    const who = whom(came, life, marks);
    if (!who) return null;
    const { mine } = linesAbout(who, life, hide);
    const its = (one: string) => { const parts = one.split(CAME); return parts.length > 1 && (parts[0].match(/\p{L}+/gu) ?? []).slice(-3).some((word) => who.is(word)); };
    // «Аня в Тбилиси. двадцать лет дружбы», a post or a note that begins with them in the town I live in
    const homes = [...new Set(life.homes?.values() ?? [])];
    const inMine = (text: string) => { const found = /^\P{L}*(\p{L}+)(?:'s| is)? (?:in|в|во) (\p{L}{4,})/u.exec(text); return !!found && who.is(found[1]) && homes.some((home) => low(home) === found[2] || ru.nameHasTyped(home, ru.typedName(found[2]))); };
    const lines = mine.filter(({ entry, text }) => tellable(life, text) && (sentences(text).some((one) => !NOT_SO.test(one) && its(low(one))) || (entry.kind !== 'chat' && inMine(low(text))))).map(({ entry }) => entry);
    return lines.length ? told(lines, russian) : nothing(russian);
  }

  const charge = CHARGE.exec(q);
  if (charge) {
    const what = Object.values(charge.groups ?? {}).find(Boolean) ?? '';
    const its = words(what).filter((stem) => stem.length > 2);
    const lines = life.found.filter((entry) => {
      if (entry.kind !== 'chat' || entry.day > life.today || hide?.(entry)) return false;
      const line = toldIn(entry.text);
      if (!line || !(its.length ? ASKS_PRICE : YOUR_PRICE).test(low(line.words)) || !/\d/u.test(line.mine) || line.mine.split(/\s+/u).length > 12) return false;
      const has = new Set(words(line.words));
      return !its.length || its.some((stem) => has.has(stem));
    }).sort(newest);
    return lines.length ? told(lines, russian) : nothing(russian);
  }
  return null;
}
