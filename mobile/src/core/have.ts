// "Do I have a car?", "Did I ever have a dog?", «У меня есть кот?»: a line of mine that calls one mine, "my car", "I got a cat", «моя машина».
// A dog that barks across the street is in the data too, and it is nobody's answer. "Who did I fight with?": the people my notes quarrel with.
// "When did I learn to swim?", «Когда я научилась водить?»: the first line that says I learned it.
//
// In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { isKept } from './companions.ts';
import { dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import { stepsBack, withAge } from './wholeasked.ts';
import * as ru from './words.ts';

const NOTES = new Set(['my note', 'Keep note', 'my line', 'my words', 'my answer', 'diary']);
const OWN = new Set([...NOTES, 'Facebook post', 'X post', 'Instagram post', 'Threads post']);
const told = (say: string, lines: Entry[], from: 'note' | 'mine' = 'note'): Reply => ({ kind: 'answer', from, say, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true, ruled: true });
const nothing = (why: string): Reply => ({ kind: 'unknown', why, rest: [], sure: true, settled: true });
const asWords = (question: string) => question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/ё/gu, 'е').replace(/\s+/gu, ' ').replace(/^(?:so|and|а|и|ну) /iu, '').trim();

/** What one may have: how it is said in English and in Russian. */
const THINGS: { is: RegExp; en: string; inRussian: string }[] = `
car|cars?|машин(?:а|у|ы|е|ой)|авто|тачк\\p{L}+
motorcycle|motorcycles?|motorbikes?|мотоцикл\\p{L}*|мот|байк\\p{L}*
bike|bikes?|bicycles?|велосипед\\p{L}*|велик(?:а|у|и|ом|е|ов)?
scooter|scooters?|самокат\\p{L}*|скутер\\p{L}*
boat|boats?|лодк\\p{L}+|яхт\\p{L}+
dog|dogs?|pupp(?:y|ies)|собак\\p{L}+|пес|пса|щен\\p{L}+
cat|cats?|kittens?|кот|кота|коты|кошк\\p{L}+|котен\\p{L}+|котик\\p{L}*
pet|pets?|cats?|dogs?|parrots?|hamsters?|кот|кота|кошк\\p{L}+|собак\\p{L}+|питом\\p{L}+|попуга\\p{L}+|хомяк\\p{L}*
piano|pianos?|пианино|фортепиано|рояль
guitar|guitars?|гитар\\p{L}+
house|houses?|(?:свой )?дом
garden|gardens?|сад|огород
tattoo|tattoos?|tatts?|тату|татуировк\\p{L}+
`.trim().split('\n').map((line) => { const [en, ...ways] = line.split('|'); const all = `(?:${ways.join('|')})`; return { is: new RegExp(`^${all}$`, 'iu'), en, inRussian: all }; });
const DO_I_HAVE = /^(?:(?:do|did|have) (?:i|we) (?:ever |still )?(?:have|had|own|owned|got)(?: got)? (?:a |an |any |my own )?(?<what>\p{L}+)(?: now)?|(?:есть ли у меня|(?:у меня|я) (?:есть|был[аио]?|когда-нибудь был[аио]?)|был[аио]? ли у меня(?: когда-нибудь)?) (?<ru>\p{L}+))$/iu;

/** What a phone, a laptop or a camera is called, for "my phone died" says nothing of which it was. */
const MAKES: { is: RegExp; make: RegExp; bought: string }[] = [
  { is: /^(?:phones?|телефон\p{L}*|смартфон\p{L}*)$/iu, make: /(?<!\p{L})(?:iphone|galaxy s?\d+|samsung|sony ericsson|motorola|siemens|blackberry|htc|oneplus|сони эриксон|моторола|сименс|xiaomi|redmi|google pixel|pixel \d|nokia|huawei|айфон|самсунг|сяоми|нокиа|хуавей)/iu, bought: '(?:smart)?phones?|телефон|смартфон|айфон' },
  { is: /^(?:laptops?|computers?|ноутбук\p{L}*|ноут|компьютер\p{L}*|комп)$/iu, make: /(?<!\p{L})(?:macbook|thinkpad|lenovo|dell|asus|acer|chromebook|hp (?:laptop|pavilion|envy)|макбук|леново|асус)/iu, bought: 'laptop|computer|ноутбук|ноут|компьютер' },
  { is: /^(?:cameras?|камер\p{L}*|фотоаппарат\p{L}*)$/iu, make: /(?<!\p{L})(?:canon|nikon|fujifilm|leica|gopro|polaroid|instax|olympus|кэнон|никон|полароид|зенит)/iu, bought: 'camera|камеру|фотоаппарат' },
];
const WHICH = /^(?:what (?:was|is) (?:the|that|my) (?<kind2>\p{L}+) (?:that )?i (?:had|have|owned|used)|(?:what|which)(?: kind of)? (?<kind>\p{L}+) (?:do|did) (?:i|we) (?:have|own|use)(?: now)?|как(?:ой|ая|ое) (?:у меня|я пользуюсь) (?<ru>\p{L}+)|(?:что за|какой|какая|какое) (?<ru2>\p{L}+) (?:у меня|я) (?:был[аио]?|пользовал\p{L}+)|как(?:ой|ая|ое) (?:у меня )?был[аио]? (?:у меня )?(?<ru3>\p{L}+))$/iu;
const THEN = / (?:in|back in|в) (?:(?:19|20)\d\d)(?: году?)?$/iu;
const partsOf = (text: string) => text.replace(/[’‘]/gu, "'").split(/(?<=[.!?…;:])\s+|\n+|\s+(?=[-–•] )/u);
/** The line, or the sentence of a long one that says it. */
const saying = (entry: Entry, says: (part: string) => boolean, russian: boolean): string => {
  const at = partsOf(entry.text);
  return phrase(at.length < 2 || says(at[0]) ? entry : { ...entry, text: at.find(says) ?? entry.text }, russian);
};
function whichOne(question: string, q: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null | undefined): Reply | null {
  const asked = WHICH.exec(q.replace(THEN, ''))?.groups;
  const what = asked?.kind ?? asked?.kind2 ?? asked?.ru ?? asked?.ru2 ?? asked?.ru3;
  const year = THEN.exec(q)?.[0].match(/\d{4}/u)?.[0] ?? null;
  const thing = what ? MAKES.find(({ is }) => is.test(what)) : undefined;
  if (!thing) return null;
  const russian = ru.isCyrillic(q);
  const got = new RegExp(`(?<!\\p{L})(?:i|we) (?:\\p{L}+ )?(?:bought|got|ordered|purchased|(?:owned|had)(?= an? )) (?:\\S+ ){0,9}?(?:${thing.bought})(?!\\p{L})|(?<!\\p{L})(?:купил|заказал)\\p{L}? (?:\\S+ ){0,4}(?:${thing.bought})(?!\\p{L})`, 'iu');
  const mine = /(?<!\p{L})(?:i|my|я|мо[йяеи]|мне|у меня)(?!\p{L})/iu;
  const says = (part: string) => mine.test(part) && !/\?\s*$/u.test(part) && !/(?<!\p{L})(?:want|would|if|his|her|хочу|бы|если|его)(?!\p{L})/iu.test(part) && (got.test(part) || (thing.make.test(part) && (/(?<!\p{L})(?:bought|got|ordered|purchased|купил\p{L}?|заказал\p{L}?)(?!\p{L})/iu.test(part) || new RegExp(`(?<!\\p{L})(?:my|мо[йяе]\\p{L}{0,2}) (?:\\p{L}+ )?${thing.make.source}`, 'iu').test(part))));
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= (year ? `${year}-12-31` : life.today) && !hide?.(entry) && partsOf(entry.text).some(says)).sort((a, b) => (a.day < b.day ? 1 : -1));
  if (!its.length && year) return null;
  if (!its.length) return nothing(russian ? 'Здесь об этом ничего не сказано.' : `Nothing here says which ${what?.toLowerCase()} is mine.`);
  return withAge(question, told(saying(its[0], says, russian), its), life);
}

/** Whether there is one of mine. */
export function doIHave(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asWords(question);
  const which = whichOne(question, q, life, careHidden(marks, question, life.today));
  if (which) return which;
  const asked = DO_I_HAVE.exec(q)?.groups;
  const what = asked?.what ?? asked?.ru;
  const thing = what ? THINGS.find(({ is }) => is.test(what)) : undefined;
  if (!thing) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const one = thing.inRussian;
  const mine = new RegExp(`(?<!\\p{L})(?:my|our|мо[йяеию]\\p{L}*|наш(?!л|[её]л)\\p{L}*) (?:(?!friend|mom|dad|sister|brother|neighbo|boss|дру[гз]|мам|пап|сосед)\\p{L}+ ){0,2}${one}(?!['’\\p{L}])|(?<!\\p{L})(?:i|we)(?:'ve| have)?(?: \\p{L}+){0,2} (?:bought|got|adopted|own|have|sold|lost|named|parked|rescued) (?:a |an |the |our |my )?(?:(?!ticket|toy|exercise|stationary)\\p{L}+ ){0,2}${one}(?! (?:insurance|ride|show|race|accident|toy|food))(?!\\p{L})|(?<!\\p{L})(?:я |мы )?(?:купил|завел|взял|продал|приютил|подобрал)\\p{L}{0,2} (?:\\p{L}+ ){0,2}${one}(?!\\p{L})|(?<!\\p{L})у (?:меня|нас) (?:\\p{L}+ ){0,2}${one}(?!\\p{L})|^(?:got|bought|adopted|sold) (?:an? |the |our |my )?(?:(?!ticket|toy|exercise|stationary)\\p{L}+ ){0,2}${one}(?!\\p{L})`, 'iu');
  // "Got a cat, Pixel", and a year later "Pixel died"
  const over = (entry: Entry): boolean => { const name = new RegExp(`(?<!\\p{L})${one}(?:,| named| called| по имени)? (\\p{Lu}\\p{L}+)`, 'u').exec(entry.text)?.[1]; return new RegExp(`(?<!\\p{L})(?:${name ? `${name}|` : ''}(?:my|our|the|мо\\p{L}+|наш(?!л|[её]л)\\p{L}*) ${one}) (?:died|passed away|is gone|ran away|умер\\p{L}*|пропал\\p{L}*)|(?<!\\p{L})(?:умер\\p{L}*|пропал\\p{L}*) (?:${name ? `${name}|` : ''}(?:мо\\p{L}+|наш(?!л|[её]л)\\p{L}*) ${one})`, 'iu').test(gone); };
  const gone = life.found.filter(({ kind, day, text }) => OWN.has(kind) && day <= life.today && /died|passed away|is gone|ran away|умер|пропал/iu.test(text)).map(({ text }) => text).join('\n');
  const not = /(?<!\p{L})(?:want|wish|would|if|dream\p{L}*|don't|doesn't|didn't|no|never|rent(?:ed|al)?|taxi|uber|toy|хочу|хотел\p{L}*|бы|если|мечта\p{L}*|нет|не|аренд\p{L}*|такси)(?!\p{L})/iu;
  const says = (said: string) => mine.test(said.replace(/ё/gu, 'е')) && !not.test(said) && !/\?\s*$/u.test(said);
  const its: Entry[] = [];
  for (const entry of life.found) {
    if (!OWN.has(entry.kind) || entry.day > life.today || hide?.(entry)) continue;
    if (partsOf(entry.text).some(says)) its.push(entry);
  }
  // a note says it best, and the newest of them; "did I ever" is told by the first
  const ever = /^did|был/iu.test(q);
  const order = its.sort((a, b) => Number(!NOTES.has(a.kind)) - Number(!NOTES.has(b.kind)) || (a.day < b.day ? 1 : -1) * (ever ? -1 : 1));
  if (!ever && order.some(over)) return null;
  if (order.length) return told(saying(order[0], says, russian), order);
  return nothing(russian ? 'Здесь об этом ничего не сказано.' : `Nothing here says I ${ever ? 'had' : 'have'} a ${thing.en}.`);
}

const FOUGHT = '(?:f(?:ight|ights|ought|ighting)|argu(?:e|ed|ing|ments?)|quarrel(?:s|ed|ing)?|row|falling out|fell out|fall(?:en)? out)';
const FOUGHT_RU = '(?:поссорил\\p{L}*|ссорил\\p{L}*|поругал\\p{L}*|ругал(?:ась|ся|ись)|ссор[аыу]|разругал\\p{L}*)';
const WHO_FOUGHT = new RegExp(`^(?:(?:with )?whom? (?:did|have|do) i (?:ever |often |usually |mostly )?(?:fight|fought|argued?|quarrel(?:led|ed)?|fall out|fallen out)(?: with)?(?: (?:the )?most| most often)?|с кем я (?:чаще всего |больше всего |обычно )?(?:ссорил|ругал|поссорил|поругал)\\p{L}+(?: чаще всего| больше всего)?)$`, 'iu');
/** The people my notes have me quarrel with, by how often. */
export function whoFought(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asWords(question);
  if (!WHO_FOUGHT.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const names = [...new Set(life.people.filter(({ group, messages }) => !group && messages >= 20).map(({ name }) => name.split(' ')[0]))].filter((name) => name.length > 2 && !isKept(name, marks, false));
  const by = new Map<string, Entry[]>();
  for (const entry of life.found) {
    if (!NOTES.has(entry.kind) || entry.day > life.today || hide?.(entry)) continue;
    const head = headOf(entry.text) || entry.text.slice(0, 120);
    if (!new RegExp(`(?<!\\p{L})(?:${FOUGHT}|${FOUGHT_RU})(?!\\p{L})`, 'iu').test(head)) continue;
    for (const name of names) {
      const them = `${name}`;
      if (new RegExp(`(?<!\\p{L})(?:${FOUGHT}|${FOUGHT_RU}) (?:\\p{L}+ ){0,2}(?:with|со?) (?:my )?${them}(?!['’]s|\\p{L})|(?<!\\p{L})(?:${them} and i|i and ${them}|мы с ${them}\\p{L}*) (?:\\p{L}+ ){0,3}(?:${FOUGHT}|${FOUGHT_RU})(?!\\p{L})`, 'iu').test(head)) by.set(name, [...(by.get(name) ?? []), entry]);
    }
  }
  if (!by.size) return null;
  const each = [...by].sort((a, b) => b[1].length - a[1].length || (a[1][a[1].length - 1].day < b[1][b[1].length - 1].day ? 1 : -1)).slice(0, 5);
  const list = each.map(([name, lines]) => `${name} (${[...new Set(lines.map(({ day }) => dateOf(day.slice(0, 7), russian)))].slice(-4).join(', ')})`);
  const all = list.length > 1 ? `${list.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${list[list.length - 1]}` : list[0];
  return told(russian ? `По моим записям: ${all}.` : `By my notes: ${all}.`, each.flatMap(([, lines]) => [...lines].reverse()));
}

/** What one learns: how it is said in both languages after "learn". */
const SKILLS: RegExp[] = `
knit(?:ting)?|crochet(?:ing)?|вяз\\p{L}+|вязани\\p{L}+
driv(?:e|ing)|водить(?: машину)?|вождени\\p{L}+
swim(?:ming)?|плава\\p{L}+
cook(?:ing)?|готовить|кулинари\\p{L}+
bak(?:e|ing)|печь|выпечк\\p{L}+
sew(?:ing)?|шить|шитье
danc(?:e|ing)|танцевать|танц\\p{L}+
sing(?:ing)?|петь|вокал\\p{L}*
skat(?:e|ing)|кататься на (?:коньках|роликах)|коньк\\p{L}+
ski(?:ing)?|кататься на лыжах|лыж\\p{L}+
rid(?:e|ing)(?: a)?(?: bike| bicycle| horses?)?|кататься на (?:велосипеде|лошади)|ездить верхом
(?:play )?(?:the )?guitar|играть на гитаре|гитар\\p{L}+
(?:play )?(?:the )?piano|играть на (?:пианино|фортепиано)|фортепиано
(?:play )?(?:the )?violin|играть на скрипке|скрипк\\p{L}+
(?:play )?chess|играть в шахматы|шахмат\\p{L}+
cod(?:e|ing)|program(?:ming)?|python|программир\\p{L}+|кодить|питон\\p{L}*
draw(?:ing)?|paint(?:ing)?|рисова\\p{L}+
read(?:ing)?|читать
juggl(?:e|ing)|жонглир\\p{L}+
turkish|турецк\\p{L}+
english|английск\\p{L}+
spanish|испанск\\p{L}+
german|немецк\\p{L}+
french|французск\\p{L}+
italian|итальянск\\p{L}+
portuguese|португальск\\p{L}+
georgian|грузинск\\p{L}+
hebrew|иврит\\p{L}*
arabic|арабск\\p{L}+
chinese|китайск\\p{L}+
japanese|японск\\p{L}+
polish|польск\\p{L}+
russian|русск\\p{L}+
ukrainian|украинск\\p{L}+
`.trim().split('\n').map((line) => new RegExp(`(?<!\\p{L})(?:${line})(?!\\p{L})`, 'iu'));
const WHEN_LEARNED = /^(?:when did i (?:first )?(?:learn|start (?:learning|to learn|studying)|begin (?:learning|to learn|studying)|take up)(?: how)?(?: to)? (?<what>.+)|when was the first time i (?:learned|studied) (?<what2>.+)|когда я (?:впервые )?(?:научил|выучил|начал)(?:а|и|ась|ся|ись)?(?: учить(?:ся)?| изучать)? (?<ru>.+))$/iu;
const LEARNING = '(?:learn(?:ed|t|ing)?|taught myself|teach(?:es)? me|taught me|start(?:ed|ing)?|lessons?|class(?:es)?|course|stud(?:y|ying|ied|ies)|took up|try(?:ing)?|tried|first|научил\\p{L}+|учу|учусь|учила|учил|выучил\\p{L}*|изуча\\p{L}+|начал\\p{L}*|урок\\p{L}*|курс\\p{L}*|занят\\p{L}+|освоил\\p{L}*)';
/** The first line of mine that says I learned it. */
export function whenLearned(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asWords(question);
  const asked = WHEN_LEARNED.exec(q)?.groups;
  const what = (asked?.what ?? asked?.what2 ?? asked?.ru)?.replace(/^(?:the|an?) /iu, '');
  const skill = what && what.split(' ').length < 5 ? SKILLS.find((one) => one.exec(what)?.[0].length === what.length) : undefined;
  if (!skill) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const near = new RegExp(`(?<!\\p{L})${LEARNING}(?!\\p{L})(?:[^.!?;\\n]{0,40}?)${skill.source}|${skill.source}[^.!?;\\n]{0,24}?(?<!\\p{L})(?:lessons?|class(?:es)?|course|studies|урок\\p{L}*|курс\\p{L}*)(?!\\p{L})`, 'iu');
  // a cooking class held in Dutch teaches no Dutch, and "Grandpa taught me to swim" is written long after the day it was
  const other = new RegExp(`(?:course|class|lessons?|lecture|workshop|курс\\p{L}*|урок\\p{L}*|лекци\\p{L}+)(?!\\p{L})[^.!?;\\n]{0,40} (?:in|на) ${skill.source}|(?<!\\p{L})(?:taught (?:me|us)|научил[аи]? (?:меня|нас)|(?:меня|нас) научил[аи]?)(?!\\p{L})`, 'iu');
  const its = life.found.filter((entry) => {
    if (!OWN.has(entry.kind) || entry.day > life.today || hide?.(entry)) return false;
    return entry.text.replace(/[’‘]/gu, "'").replace(/ё/gu, 'е').split(/(?<=[.!?…;\n:])\s+/u).some((part) => near.test(part) && !other.test(part) && !/\?\s*$|(?<!\p{L})(?:want|would|should|if|plan|going to|will|teach\p{L}* (?!me|myself)|he|she|they|his|her|хочу|хотел\p{L}*|бы|если|надо|нужно|планиру\p{L}+|буду|он|она|они)(?!\p{L})/iu.test(part));
  }).sort((a, b) => (a.day < b.day ? -1 : 1));
  if (!its.length) return null;
  // "learned to" says it better than a lesson does, when both are of one year
  const learned = its.find(({ text }) => new RegExp(`(?<!\\p{L})(?:learned|learnt|taught myself|научил\\p{L}+|освоил\\p{L}*|выучил\\p{L}*)(?!\\p{L})[^.!?;\\n]{0,30}?${skill.source}`, 'iu').test(text));
  const best = learned && !/start|begin|начал/iu.test(q) ? learned : its[0];
  const all = [best, ...its.filter((one) => one !== best)];
  return stepsBack(question, told(phrase(best, russian), [best]), life, marks) ? null : told(phrase(best, russian), all);
}
