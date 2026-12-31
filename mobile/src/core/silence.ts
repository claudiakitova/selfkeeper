// After a long silence: one person I wrote with for years and haven't for a while, where we stopped, a few ways to begin,
// and how it went the other times I wrote first. Who may come up matters more than anything else here: nobody who has died
// or whom I keep out, no ex, no business, landlord or delivery, no group, nobody whose last words with me were a parting
// or a quarrel, nobody who left me without an answer twice, and nobody whose last words I can't see. One person too few
// costs nothing.
//
// Phone only, so there is no Python twin.

import { inCare } from './chapters.ts';
import { comesUp } from './comesup.ts';
import { fine } from './coming.ts';
import { addDays, dayNumber, monthTitle } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import type { Life, Person } from './life.ts';
import { mineKey, said, thingsOf, type Mine } from './mine.ts';
import { ENOUGH } from './often.ts';
import type { Hide } from './onething.ts';
import { ofParting } from './over.ts';
import { nobody, stillInTouch, whoIs } from './people.ts';
import { shortName } from './person.ts';
import { quarrel } from './quarrel.ts';
import { REPLIES_KEPT, SAID_KEPT, wasCut, type FileLife } from './readers.ts';
import { HEAVY } from './thisday.ts';
import { addMonths, cutOff, endWith, quiet, STALE, type ChatEnds } from './today.ts';

type Files = Pick<FileLife, 'replies' | 'said' | 'talk'>;
export type Know = { life: Life; files: Files; mine: Mine; ends?: ChatEnds };

// ---------- what this phone keeps of a chat ----------

/** One burst of a chat. `first`: it stands by itself, in no reply of mine and as an answer to none. */
export type Turn = { day: string; mine: boolean; text: string; first: boolean };
/** Every chat with one person, oldest first; and in how many months I wrote with someone. */
type Kept = { turns: Map<string, Turn[]>; months: Map<string, number>; since: string; unsure: Set<string> };
const keptOf = new WeakMap<Files, Kept>();

const GROUP = ' (group)';
const firstDay = (lines: readonly (readonly [string, ...unknown[]])[]): string => lines.reduce((day, line) => (!day || line[0] < day ? line[0] : day), '');

/** All my chats with one person at a time, put in order once. `since`: my words are kept from this day on, when there were
 * more than the phone keeps; '' when all of them are here. `unsure`: "day name" of a message whose own day isn't known. */
export function kept(files: Files): Kept {
  let out = keptOf.get(files);
  if (out) return out;
  const turns = new Map<string, Turn[]>();
  const unsure = new Set<string>();
  const add = (name: string, turn: Turn) => {
    const all = turns.get(name);
    if (all) all.push(turn);
    else turns.set(name, [turn]);
  };
  for (const [day, name, theirs, mine, wrote] of files.replies) {
    if (wrote === null) unsure.add(`${day} ${name}`);
    add(name, { day: wrote || day, mine: false, text: theirs, first: false });
    add(name, { day, mine: true, text: mine, first: false });
  }
  for (const [day, name, by, text] of files.said) if (!name.endsWith(GROUP)) add(name, { day, mine: !by, text, first: true });
  for (const all of turns.values()) all.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  const months = new Map<string, number>();
  for (const who of files.talk.values()) for (const name of who.keys()) months.set(name, (months.get(name) ?? 0) + 1);
  const from = [wasCut(files.said.length, SAID_KEPT) ? firstDay(files.said) : '', wasCut(files.replies.length, REPLIES_KEPT) ? firstDay(files.replies) : ''];
  keptOf.set(files, (out = { turns, months, since: from[0] > from[1] ? from[0] : from[1], unsure }));
  return out;
}

// ---------- who isn't a friend ----------

const L = '\\p{L}';
const word = (list: string[]) => new RegExp(`(?<!${L})(?:${list.join('|')})(?!${L})`, 'iu');
/** A shop, a bank, a landlord, a delivery: by what I call them, or by who I said they are. */
const BUSINESS = word([
  'support', 'services?', 'shop', 'store', 'bank(?:ing)?', 'deliver(?:y|ies)', 'courier', 'taxi', 'cab', 'clinic', 'hospital', 'pharmacy', 'dr\\.?', 'doctor', 'dentist', 'dental', 'vet', 'salon', 'hairdresser', 'hair', 'nails',
  'landlord', 'landlady', 'tenant', 'renter', 'realtor', 'real estate', 'rentals?', 'letting', 'agency', 'broker', 'plumber', 'electrician', 'handyman', 'mechanic', 'repairs?', 'cleaners?', 'cleaning', 'movers', 'hotel', 'hostel',
  'airbnb', 'booking', 'reservations?', 'restaurant', 'pizza', 'pizzeria', 'cafe', 'café', 'gym', 'fitness', 'office', 'reception', 'admin', 'info', 'no-?reply', '\\p{L}*bot', 'news', 'channel', 'official', 'ltd', 'llc', 'inc', 'gmbh',
  'insurance', 'dhl', 'ups', 'fedex', 'usps', 'amazon', 'uber', 'lyft', 'paypal', 'ebay', 'telecom', 'mobile', 'verif\\p{L}*', 'code', 'seller', 'buyer', 'customer', 'client', 'driver', 'contractor', 'lawyer', 'notary', 'recruiter',
  'банк\\p{L}*', 'магазин\\p{L}*', 'доставк\\p{L}*', 'курьер\\p{L}*', 'такси', 'водител\\p{L}*', 'клиник\\p{L}*', 'врач\\p{L}*', 'доктор\\p{L}*', 'стоматолог\\p{L}*', 'салон\\p{L}*', 'парикмахер\\p{L}*', 'маникюр\\p{L}*', 'арендодател\\p{L}*', 'арендатор\\p{L}*', 'аренд\\p{L}*',
  'хозя(?:ин|йка)', 'квартир\\p{L}*', 'ри[эе]лт\\p{L}*', 'агент\\p{L}*', 'сантехник\\p{L}*', 'электрик\\p{L}*', 'мастер\\p{L}*', 'ремонт\\p{L}*', 'сервис\\p{L}*', 'уборк\\p{L}*', 'клининг\\p{L}*', 'отел\\p{L}*', 'гостиниц\\p{L}*', 'хостел\\p{L}*', 'ресторан\\p{L}*', 'кафе',
  'фитнес\\p{L}*', 'поддержк\\p{L}*', 'админ\\p{L}*', '\\p{L}*бот', 'ооо', 'ип', 'сбер\\p{L}*', 'почт\\p{L}*', 'страхов\\p{L}*', 'продав\\p{L}*', 'покупател\\p{L}*', 'клиент\\p{L}*', 'юрист\\p{L}*', 'нотариус\\p{L}*',
]);
/** What is said of a rent, an order or an appointment. A friend says it too, once in a while. */
const TRADE = word([
  'rent', 'lease', 'deposit', 'landlord', 'tenants?', 'invoices?', 'receipt', 'payment', 'order (?:number|no\\.?|is|has)', 'your (?:order|package|parcel|code|booking|appointment|reservation|account|table)', 'parcel', 'courier', 'tracking', 'verification', 'code is',
  'one-time', 'otp', 'meter readings?', 'boiler', 'plumber', 'utilities', 'in stock', 'refund', 'discount', 'promo\\p{L}*', 'price list', 'opening hours', 'bank transfer', 'the keys',
  'аренд\\p{L}*', 'квартплат\\p{L}*', 'залог\\p{L}*', 'сч[её]т(?:а|у|ом)?', 'оплат\\p{L}*', 'заказ\\p{L}*', 'посылк\\p{L}*', 'доставк\\p{L}*', 'курьер\\p{L}*', 'код', 'показани\\p{L}*', 'сч[её]тчик\\p{L}*', 'договор', 'скидк\\p{L}*', 'в наличии', 'квитанц\\p{L}*', 'предоплат\\p{L}*',
]);
const LOOKED_AT = 60; // the latest bursts of a chat say what it is about

/** Whether a chat is with a business or about nothing but a flat, an order, an appointment. */
export function business(mine: Mine, name: string, turns: readonly Turn[] = []): boolean {
  if (BUSINESS.test(name) || BUSINESS.test(whoIs(mine, name) ?? '')) return true;
  const last = turns.slice(-LOOKED_AT);
  const trade = last.filter(({ text }) => TRADE.test(text)).length;
  return trade >= 3 && trade / last.length >= 0.15;
}

// ---------- how it ended ----------

/** "We broke up": what we ended, not a friend's news. */
const OURS = /(?<!\p{L})(?:we|we're|us|our|you|me|мы|нас|нам|нами|наш(?![её]?л)\p{L}*|ты|тебя|меня)(?!\p{L})/iu;

const TAIL = 60; // days: the last words of a chat
const FAR_BACK = 400; // bursts read for a parting further back

/** Whether what we last wrote lets the app bring this person up: I can see it, and there was no parting, no quarrel, nothing
 * hard, and I wasn't left without an answer on two days. */
export function endedWell(person: Pick<Person, 'last'>, turns: readonly Turn[] | undefined): boolean {
  const last = turns?.at(-1);
  if (!turns || !last || last.day < addDays(person.last, -31)) return false; // our last words aren't on this phone
  const tail = turns.slice(-12).filter(({ day }) => day >= addDays(last.day, -TAIL));
  if (tail.some(({ text }) => quarrel(text) || HEAVY.test(text)) || tail.slice(-3).some(({ text }) => hurts(text))) return false;
  const answered = turns.findLastIndex(({ mine }) => !mine);
  if (new Set(turns.slice(answered + 1).filter(({ first }) => first).map(({ day }) => day)).size > 1) return false; // I wrote twice into the silence already
  return !turns.slice(-FAR_BACK).some(({ text }) => ofParting(text) && OURS.test(text)) && !tail.slice(-4).some(({ text }) => isDark(text));
}

// ---------- who waits for a word from me ----------

const LEAST = 50; // messages
const MONTHS = 6; // months we wrote in
const MOST = 12; // people who take turns
const TRIED = 80; // people looked at closely, those I wrote with longest first
const SIDE = 0.2; // each of us wrote at least this much of it

/** "Not again after I wrote": the day I marked, and we haven't written since. */
const wroteAlready = (mine: Mine, { name, last }: Pick<Person, 'name' | 'last'>): boolean => {
  const on = said(mine, mineKey.part('letter', name, 'on'));
  return on !== null && last <= addDays(on, 30);
};

/** "Hide this" on "Write to Oliver": nobody suggests writing to them anymore. They stay on People and everywhere else. */
export const notSuggested = (mine: Mine, name: string): boolean => said(mine, mineKey.part('letter', name, 'off')) !== null;
export const hideWriting = (name: string, first: string, today: string): Hide & { ask: string } => ({ ask: `Don’t ask me to write to ${first}`, kind: 'letter', id: name, part: 'off', value: today, title: `I won’t be asked to write to ${first}`, detail: `Nothing else changes. On ${first}’s page I can turn it on again.` });

let lastTime: { know: Know; out: Person[] } | null = null;
const same = (a: Know, b: Know) => a.life === b.life && a.files === b.files && a.mine === b.mine && (a.ends ?? null) === (b.ends ?? null);

/** The people I could write to after a long silence, those we wrote with in most months first, a dozen at most. */
export function longSilent(know: Know): Person[] {
  if (lastTime && same(lastTime.know, know)) return lastTime.out;
  const { life, files, mine, ends = null } = know;
  const { turns, months } = kept(files);
  const cut = ends && typeof ends !== 'string' ? cutOff(life.people, ends) : () => false;
  const together = (person: Person) => months.get(person.name) ?? 0;
  const all = stillInTouch(quiet(life.people, ends, LEAST), (person) => person.name, mine)
    .filter((person) => Math.min(person.mine, person.messages - person.mine) >= person.messages * SIDE && together(person) >= MONTHS)
    .filter((person) => !cut(person.name) && !nobody(mine, person.name) && !inCare(mine, person.last) && !wroteAlready(mine, person) && !notSuggested(mine, person.name))
    .sort((a, b) => together(b) - together(a) || b.messages - a.messages);
  const out: Person[] = [];
  for (const person of all.slice(0, TRIED)) {
    const ours = turns.get(person.name);
    if (endedWell(person, ours) && !business(mine, person.name, ours)) out.push(person);
    if (out.length === MOST) break;
  }
  lastTime = { know, out };
  return out;
}

/** The one of today: they take turns by the day. Nobody when I hid someone today, so that the next one doesn't stand there at once, and
 * nobody at all once I turned that off (comesup.ts). */
export function silentToday(know: Know, today: string): Person | null {
  if (!comesUp(know.mine, 'people') || thingsOf(know.mine, 'letter').some(({ parts }) => parts.off === today)) return null;
  const all = longSilent(know);
  return all.length ? all[dayNumber(today) % all.length] : null;
}

/** "We last wrote in June 2024", said only while my copies reach the last three months; before that it is only the last
 * message I have. */
export function lastWrote({ life, ends = null }: Pick<Know, 'life' | 'ends'>, person: Pick<Person, 'name' | 'last'>, today: string): string {
  const fresh = endWith(life.people, ends)(person.name) >= addMonths(today, -STALE);
  return `${fresh ? 'We last wrote in' : 'The last message I have is from'} ${monthTitle(person.last.slice(0, 7))}`;
}

// ---------- where we stopped ----------

const QUOTE = 240;
const ENOUGH_SAID = 25; // letters: "Any time" alone doesn't say where we were
const short = (text: string): string => (text.length <= QUOTE ? text : `${text.slice(0, QUOTE).replace(/\s+\S*$/u, '')}…`);
const letters = (text: string): number => text.match(/\p{L}/gu)?.length ?? 0;

/** Our last few words to each other, oldest first, as far back as it takes to say something; nothing that is hard, from a time
 * in care or about someone who doesn't come up. Empty when the very last ones can't be shown. */
export function whereWeStopped({ files, mine }: Pick<Know, 'files' | 'mine'>, name: string): Turn[] {
  const out: Turn[] = [];
  const turns = kept(files).turns.get(name) ?? [];
  const last = turns.at(-1)?.day ?? '';
  for (const turn of turns.slice(-4).reverse()) {
    if (turn.day < addDays(last, -14) || !turn.text.trim()) break;
    if (inCare(mine, turn.day) || !fine(mine, turn.text) || quarrel(turn.text) || isDark(turn.text)) break;
    out.unshift({ ...turn, text: short(turn.text) });
    if (out.reduce((n, one) => n + letters(one.text), 0) >= ENOUGH_SAID) break;
  }
  return out;
}

// ---------- a few ways to begin ----------

/** What we last wrote about, and the question that follows from it. A word is in here only when it can hardly mean anything
 * else: «Роман» is a name and «рецепт» a prescription, «сад» is where the children go, "book" is what I do with a table and
 * "it works" is about no job. A question that could be wrong is worse than the plain "How have you been?", so what is
 * said with one word alone elsewhere needs a second one beside it here. */
const topics: [is: RegExp, en: string, ru: string, formal: string][] = [
  [word(['(?:are|were|when are|if) you (?:\\p{L}+ )?free', 'free (?:this|next|on|tomorrow|tonight)', 'meet up', 'catch up(?! (?:on|with (?!you)))', '(?:grab|have|get|for) (?:a |some )?(?:coffee|lunch|dinner|drink|beer)(?: (?:with you|together|sometime|soon))?(?! (?:machine|filters?|table))', '(?:coffee|lunch|dinner) (?:with you|together|sometime|soon|next|on|tomorrow)', 'see you (?:soon|then|there|on|in|at|tomorrow|next|again|sometime)',
    'встретимся', 'увидимся', 'встретиться', 'увидеться', 'повидаться', 'повидаемся', '(?:на|попить|выпить|попь[её]м|выпьем) кофе', 'кофе (?:с тобой|с вами|вместе|как-нибудь|на днях)', '(?:ты|вы) (?:\\p{L}+ )?свобод(?:ен|на|ны)']), 'Are you free one of these weeks?', 'Увидимся на днях?', 'Увидимся на днях?'],
  [word(['(?:rid(?:e|es|ing)|rode) (?:\\p{L}+ )?(?:bikes?|bicycle)', '(?:my|the|your|new|old|by|our) (?:\\p{L}+ )?(?:bikes?|bicycle)(?! (?:shop|lane|rack|shed|path|race|thief))', 'bike (?:ride|tour|trip)', '(?:go|went|been|love|like) cycling', '(?:на|мой|твой|новый|старый|мо[её]м|тво[её]м) велосипед(?:а|е|ом)?', 'велосипед(?:а|ы|е|ом|ах)?', 'на велик(?:е|ах)?']), 'Do you still ride a bike?', 'Ездишь ещё на велосипеде?', 'Ездите ещё на велосипеде?'],
  [word(['(?:a|the|that|this|good|great|new|old|your|favorite|which|what) (?:\\p{L}+ )?(?:film|movie)(?! (?:roll|camera|star))', 'movies', 'films(?! (?:it|the|a|us|me|him|her|them))', 'cinema', '(?:tv|new|the|this|that|whole|a (?:good|great|new)) series(?! of)', 'episodes?', 'фильм(?:а|у|ом|е|ы|ов|ам|ами|ах)?', '(?:в|про|смотр\\p{L}+) кино', 'кино (?:было|мне|нам|понравилось|отличное|хорошее)', 'сериал(?:а|у|ом|е|ы|ов|ам|ами|ах)?']), 'Have you seen anything good lately?', 'Что хорошего смотришь?', 'Что хорошего смотрите?'],
  [word(['(?:the|this|that|your|a|another|good|great|new|favorite|which|what) (?:(?!guest|phone|check|address|recipe|log|exercise|visitor|cook)\\p{L}+ )?book(?! (?:a|an|the|it|us|me|tickets|shelf|club)(?!\\p{L}))', '(?:read|reading|these|those|good|new|of|my|your|the) (?:\\p{L}+ )?books', 'a novel', '(?<!(?:трудов|жалобн|телефонн|адресн|домов|гостев|красн)\\p{L}+ )книг(?:а|у|и|е|ой|ам|ами|ах)?(?! (?:жалоб|уч[её]та|отзывов|рецептов))']), 'What are you reading these days?', 'Что сейчас читаешь?', 'Что сейчас читаете?'],
  [word(['songs?', '(?:the|a|this|that|next|last|great|their|your) (?:\\p{L}+ )?(?:concert|gig)', 'concerts', '(?:new|their|his|her|debut|first|last|latest|whole) album', '(?:the|your|a|their|new|my|favorite|this|that) band(?! (?:aid|saw))', 'guitar', 'песн(?:я|ю|и|ей|ям|ями|ях)', 'песен', '(?:на|был\\p{L}*|этот|их|после) концерт(?:а|е|у|ом|ы|ах)?', '(?:нов\\p{L}+|их|перв\\p{L}+|последн\\p{L}+|весь) альбом(?:а|е|у|ом)?(?! (?:для|с|фото\\p{L}*)(?!\\p{L}))', 'гитар(?:а|у|ы|е|ой)']), 'What are you listening to these days?', 'Что сейчас слушаешь?', 'Что сейчас слушаете?'],
  [word(['recipes?(?! for (?:disaster|success|trouble))', '(?:i|we|you) (?:just |really |always )?(?:cooked|baked)', '(?:love|like|enjoy) (?:cooking|baking)', 'bak(?:e|ed|ing) (?:a |the |some |my |your )?(?:\\p{L}+ )?(?:bread|cakes?|cookies|pies?|buns|rolls)', '(?:пирог|торт|суп|борщ|соус|хлеб|салат|печень|блин|плов|варень)\\p{L}*[^.!?\\n]{0,30} рецепт(?:а|у|ом|е|ы|ов)?', 'рецепт(?:а|у|ом|е|ы|ов)? [^.!?\\n]{0,20}?(?<!\\p{L})(?:пирог|торт|суп|борщ|соус|хлеб|салат|печень|блин|плов|варень)\\p{L}*', 'готовлю (?:\\p{L}+ )?(?:ужин|обед|завтрак|суп|борщ|плов|пирог|торт|мясо|рыбу)', 'испекл[аи]', 'исп[её]к']), 'What do you cook these days?', 'Что сейчас готовишь?', 'Что сейчас готовите?'],
  [word(['(?:my|your|our) (?:\\p{L}+ )?garden(?! (?:party|center|city|table|chairs?))', 'gardening', '(?:plant(?:ed|ing)?|grow(?:ing|n)?|grew) (?:\\p{L}+ ){0,2}(?:tomatoes|cucumbers|herbs|basil|flowers|roses|tulips|vegetables|seeds)', '(?:tomatoes|cucumbers|roses|tulips|flowers|seedlings) (?:\\p{L}+ ){0,2}(?:growing|grow|grew|came up|are ripe)', 'seedlings', '(?:в|на) (?:\\p{L}+ )?огород(?:е|у)', 'грядк(?:а|у|и|е|ах|ам)', 'теплиц(?:а|у|ы|е)', 'рассад(?:а|у|ы|е|ой)', 'посадил[аи]? (?:\\p{L}+ ){0,2}(?:помидор|огур|цвет|роз|тюльпан|клубник|зелень|кабач)\\p{L}*', '(?:помидор|огур|роз|тюльпан|клубник|кабач)\\p{L}* (?:\\p{L}+ ){0,2}(?:раст\\p{L}+|вырос\\p{L}*|взошл\\p{L}+|поспел\\p{L}*|зацвел\\p{L}*|зацвёл)']), 'What is growing at your place now?', 'Что у тебя сейчас растёт?', 'Что у вас сейчас растёт?'],
  [word(['(?:your|our|my|the|this|next|last|weekend|road|long|short|whole) (?:\\p{L}+ )?trip(?! (?:to the (?:doctor|dentist|store|shop|vet|bank|office|er|clinic|supermarket|dump)|over|up)(?!\\p{L}))', 'flights? (?:to|from|home)', '(?:plane|train) tickets?', '(?:love|like|been|are|were|go|went) travel(?:l?ing)', 'travel(?:l?ed)? (?:to|through|around|across)', '(?:on|from|for|our|your|my|a) vacation',
    '(?:наш(?![её]?л)\\p{L}+|тво\\p{L}+|ваш\\p{L}+|эт\\p{L}+|после|из|про|в) поездк(?:а|у|и|е|ой|ах)(?! (?:к врачу|на работу|в офис|в банк))', 'авиабилет\\p{L}*', 'билет(?:ы|а|ов)? на (?:самол[её]т|поезд|автобус|паром)', '(?:в|из|после|про|мой|твой|наш|был\\p{L}*) отпуск(?:а|е|у)?(?! по)', 'путешеств(?:ие|ия|ии|ий|иях|овать|уем|уешь|уете|овали)']), 'Have you been anywhere lately?', 'Ездишь куда-нибудь?', 'Ездите куда-нибудь?'],
  [word(['(?:at|after|from) work(?! for)', '(?:my|your|a new|the new) (?:new )?job(?! (?:is to|as (?:a )?(?:mom|dad|friend|sister|brother)))', '(?:my|your|our|a new|the new|this|big) (?:\\p{L}+ )?project', '(?:in|at) the office', 'на работе', '(?:нов\\p{L}+|твоя|твоей|твою|моя|моей|мою|ваша|вашей) работ(?:а|у|е|ой)', 'работаю', '(?:мой|моего|мо[её]м|твой|твоего|тво[её]м|новый|нового|новом|наш|нашего|нашем|ваш|вашем|этот|этим|над) (?:\\p{L}+ )?проект(?:а|у|ом|е)?']), 'What are you working on these days?', 'Над чем сейчас работаешь?', 'Над чем сейчас работаете?'],
];
/** What went wrong, what isn't so, what isn't done any more: no way to begin. */
const NO_TOPIC = word(["\\p{L}+n't", 'dont', 'not', 'no', 'never', 'without', 'stole(?:n)?', 'sold', 'crash\\p{L}*', 'accident', 'broke', 'broken', 'fell', 'lost', 'lose', 'fired', 'laid off', 'quit', 'hate', 'awful', 'terrible', 'cancel\\p{L}*', 'refund\\p{L}*', 'missed', 'ill', 'sick', 'sad', 'unfortunately', 'sorry', 'unemployed', 'looking for (?:a )?(?:\\p{L}+ )?(?:job|work)',
  'не', 'нет', 'никогда', 'без', 'украли', 'угнали', 'продал\\p{L}*', 'авари\\p{L}*', 'разби\\p{L}*', 'сломал\\p{L}*', 'упал\\p{L}*', 'потерял\\p{L}*', 'увол\\p{L}+', 'сократили', 'ищу работу', 'отмен\\p{L}+', 'к сожалению', 'увы', 'жаль', 'ужас\\p{L}*', 'ненавижу', 'надоел\\p{L}*', 'устал\\p{L}*', 'боле(?:ю|ет|ем|ла|л)', 'заболел\\p{L}*', 'груст\\p{L}*', 'плак\\p{L}*', 'плач\\p{L}*', 'извини\\p{L}*', 'прости\\p{L}*']);
/** The question for a line we wrote, sentence by sentence; null when it is about nothing the app is sure of. */
const topicOf = (text: string): (typeof topics)[number] | null => {
  for (const said of text.replace(/[’‘]/gu, "'").split(/[.!?…\n]+/u).reverse()) {
    if (NO_TOPIC.test(said)) continue;
    const topic = topics.find(([is]) => is.test(said));
    if (topic) return topic;
  }
  return null;
};
const ENGLISH = word(['the', 'you', 'is', 'are', 'to', 'and', 'it', 'how', 'what', 'i', "i'm", 'for', 'yes', 'ok', 'okay', 'thanks', 'hi', 'any']);
const CYRILLIC = /\p{Script=Cyrillic}/gu;
const FORMAL = /(?<!\p{L})(?:вы|вас|вам|вами|ваш\p{L}*|здравствуйте)(?!\p{L})/iu;
const CASUAL = /(?<!\p{L})(?:ты|тебя|тебе|тобой|тво\p{L}*|привет)(?!\p{L})/iu;

/** Whether the last message is a question of theirs that I left open. */
const theirQuestion = (turns: readonly Turn[]): boolean => {
  const last = turns.at(-1);
  return !!last && !last.mine && last.first && asks(last.text);
};

/**
 * Three ways to begin, in the language we wrote in: from what we last wrote about, or plain and general ones. A question
 * never says something about the person that I would have to know, how they are is asked once among the three, and in a
 * language the app has no words in there are none.
 */
export function openings(know: Know, person: Pick<Person, 'name' | 'last'>): string[] {
  const { files, mine } = know;
  const turns = kept(files).turns.get(person.name) ?? [];
  const tail = turns.slice(-8).filter(({ text, day }) => fine(mine, text) && !inCare(mine, day));
  const all = tail.map(({ text }) => text).join(' ');
  const latest = tail.slice(-3).map(({ text }) => text).join(' ');
  const russian = (latest.match(CYRILLIC)?.length ?? 0) > letters(latest) / 2;
  if (all && !russian && !ENGLISH.test(all)) return [];
  const year = person.last.slice(0, 4);
  const formal = russian && (() => {
    const ofMine = turns.filter((turn) => turn.mine).slice(-40).map(({ text }) => text);
    return ofMine.filter((text) => FORMAL.test(text)).length > ofMine.filter((text) => CASUAL.test(text)).length;
  })();
  const pick = (en: string, ru: string, polite: string) => (russian ? (formal ? polite : ru) : en);
  const found: string[] = [];
  const late = theirQuestion(turns);
  if (late) found.push(pick('My answer is very late. How are you?', 'Отвечаю очень поздно. Как ты?', 'Отвечаю очень поздно. Как вы?'));
  for (const { text } of [...tail].reverse()) {
    const topic = topicOf(text);
    if (topic) {
      found.push(pick(topic[1], topic[2], topic[3]));
      break;
    }
  }
  if (!late && !inCare(mine, person.last)) found.push(pick(`I was just reading our messages from ${year}. How have you been?`, `Перечитываю нашу переписку за ${year} год. Как ты?`, `Перечитываю нашу переписку за ${year} год. Как вы?`));
  else if (!late) found.push(pick('How are you these days?', 'Как ты сейчас?', 'Как вы сейчас?'));
  found.push(pick('What is new with you?', 'Что у тебя нового?', 'Что у вас нового?'), pick('Shall we catch up on the phone one of these days?', 'Созвонимся на днях?', 'Созвонимся на днях?'));
  return [...new Set(found)].slice(0, 3);
}

// ---------- the other times ----------

const SILENCE = 90; // days in which neither of us wrote
const REAL = 40; // letters that make a message a real one, without a question
const EACH = 3; // what both of us wrote before
const LINK = /(?:https?:\/\/|www\.)\S+/giu;
const asks = (text: string): boolean => /\?/u.test(text.replace(LINK, ''));
const isReal = (text: string): boolean => asks(text) || letters(text.replace(LINK, '')) >= REAL;

/** One time I wrote first after a silence of `months`; `after` how many days later they wrote back: 0 the same day, null for
 * no written answer. */
export type Time = { name: string; day: string; months: number; after: number | null };
/** `since`: only counted from this day on, because my own words begin later than my chats; null when all of them are here. */
export type Times = { times: Time[]; sameDay: number; later: number; since: string | null; until: string };

const monthsBetween = (from: string, to: string): number => Math.max(3, Math.round((dayNumber(to) - dayNumber(from)) / 30.44));
const nextMonth = (month: string): string => (month.endsWith('-12') ? `${Number(month.slice(0, 4)) + 1}-01` : `${month.slice(0, 5)}${String(Number(month.slice(5, 7)) + 1).padStart(2, '0')}`);
const endOfMonth = (month: string): string => addDays(`${nextMonth(month)}-01`, -1);

/**
 * Every time I wrote to someone after at least 90 days in which neither of us did, with a question or a few real sentences,
 * and when they wrote back. One person at a time, never a group, a number or a business; both had written before. The
 * people who don't come up here aren't in the count either, so what is counted is what I can see in the list. My first
 * message after a silence is kept only as far back as the phone keeps my words (`since`), and a silence that is only a gap
 * between two copies of my chats is none.
 */
export function longSilences({ life, files, mine, ends = null }: Know): Times {
  const { turns, since, unsure } = kept(files);
  const from = since ? addDays(since, SILENCE) : '';
  const end = endWith(life.people, ends);
  const times: Time[] = [];
  const people = stillInTouch(life.people.filter((p) => !p.group && !nobody(mine, p.name) && p.messages > 2 * EACH), (p) => p.name, mine);
  for (const person of people) {
    const all = turns.get(person.name);
    if (!all) continue;
    const found = timesWith(person, all, { files, from, end: end(person.name), unsure });
    if (found.length && !business(mine, person.name, all)) times.push(...found.filter(({ day, before }) => !inCare(mine, day) && !inCare(mine, before)).map(({ name, day, months, after }) => ({ name, day, months, after })));
  }
  times.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  return { times, sameDay: times.filter(({ after }) => after === 0).length, later: times.filter(({ after }) => after).length, since: from || null, until: end('') };
}

function timesWith(person: Person, all: readonly Turn[], { files, from, end, unsure }: { files: Files; from: string; end: string; unsure: ReadonlySet<string> }): (Time & { before: string })[] {
  const { name } = person;
  const out: (Time & { before: string })[] = [];
  let [ours, theirs, at] = [0, 0, 0];
  while (at < all.length) {
    const { day } = all[at];
    let next = at;
    while (next < all.length && all[next].day === day) next += 1;
    const that = all.slice(at, next);
    const before = at > 0 ? all[at - 1].day : lastTalked(files, name, day);
    // the last messages before the phone's memory of my words begins are only known by their month
    const enough = at > 0 ? ours >= EACH && theirs >= EACH : person.mine - count(all, true) >= EACH && person.messages - person.mine - count(all, false) >= EACH;
    if (before && enough && day >= from && day < end && dayNumber(day) - dayNumber(before) >= SILENCE && !unsure.has(`${day} ${name}`) && silent(files, name, before, day)) {
      const alone = that.filter(({ first }) => first);
      const answers = that.length > alone.length;
      const upTo = alone.findIndex((turn) => !turn.mine);
      const first = alone.slice(0, answers ? 1 : upTo < 0 ? undefined : upTo);
      if (first.length && first[0].mine && isReal(first.map(({ text }) => text).join('\n'))) {
        const back = answers || upTo > 0 ? day : all.slice(next).find((turn) => !turn.mine)?.day;
        const after = back === undefined ? null : dayNumber(back) - dayNumber(day);
        out.push({ name, day, before, months: monthsBetween(before, day), after: after !== null && after < SILENCE ? after : null });
      }
    }
    for (const turn of that) if (turn.mine) ours += 1;
    else theirs += 1;
    at = next;
  }
  return out;
}

const count = (all: readonly Turn[], mine: boolean): number => all.reduce((n, turn) => n + (turn.mine === mine ? 1 : 0), 0);

/** The end of the last month before a day in which we wrote, by the counts alone. */
function lastTalked({ talk }: Files, name: string, day: string): string {
  let last = '';
  for (const [month, who] of talk) if (month < day.slice(0, 7) && month > last && who.has(name)) last = month;
  return last && endOfMonth(last);
}

/** Whether nothing went between us from one day to another, not even a picture, and my chats go on all that time: a month in
 * which I wrote with nobody is a gap in my copies. */
function silent({ talk }: Files, name: string, before: string, day: string): boolean {
  for (let month = nextMonth(before.slice(0, 7)); month < day.slice(0, 7); month = nextMonth(month)) {
    const who = talk.get(month);
    if (!who?.size || who.has(name)) return false;
  }
  return true;
}

/** Those with no answer: as many as they are, and nobody by name. A call isn't in my chats. */
const never = (n: number): string => (n > 0 ? `${n === 1 ? 'One time' : n === 2 ? 'Two times' : `${n} times`} there is no answer in my chats. A call wouldn’t be in them.` : '');

/** The count in words, or null while there are too few times, or none of them was answered the same day: then it would only
 * hurt. It is about everybody, my own past, and never stands beside a name. Chats that end long before `today` say so. */
export function silenceWords({ times, sameDay, later, since, until }: Times, today = until): { words: string; note: string } | null {
  if (times.length < ENOUGH || !sameDay) return null;
  const from = since ? `Counted since ${monthTitle(since.slice(0, 7))}: my own words go back no further on this phone.` : '';
  const end = until < addMonths(today, -STALE) ? `My chats here go to ${monthTitle(until.slice(0, 7))}.` : '';
  return {
    words: `After a long silence I wrote to someone ${times.length} times, with a question or a few real sentences. ${sameDay === times.length ? 'Everyone' : sameDay} answered the same day.`,
    note: [later ? `${later} more wrote back later.` : '', never(times.length - sameDay - later), from, end].filter(Boolean).join(' '),
  };
}

/** "Rosa, after 5 months" and "the same day". */
export function timeWords({ name, months, after }: Time, people: Life['people']): [who: string, how: string] {
  const years = Math.round(months / 12);
  const long = months === 12 || months === 13 ? 'a year' : months < 18 ? `${months} months` : years === 2 && months < 21 ? 'a year and a half' : `${years} years`;
  const how = after === null ? 'no written answer' : after === 0 ? 'the same day' : after === 1 ? 'the next day' : after === 7 ? 'a week later' : after < 14 ? `${after} days later` : `${Math.round(after / 7)} weeks later`;
  return [`${shortName({ name, group: false }, people)}, after ${long}`, how];
}
