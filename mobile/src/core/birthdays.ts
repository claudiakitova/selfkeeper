// Whose birthday a line of my life tells, one rule for Ask, a person's page and Today's Coming up (answers.py:
// birthday_in is the same rule on the computer). A birthday is told by my calendar's "Anna's birthday" or "Anna's
// birthday party" («День рождения Маши», «др Маши»), by a note or post that wishes a named person ("Happy birthday,
// Mom.", «С днём рождения, мама!»), by "Grandpa turned 90" when the one who turned is a person I talk to or a family
// word, and by my own greeting in a chat: "Happy birthday, Leo!" to Leo at once, "Happy birthday!" or "happy bday bro" when
// it comes on the same day in two years. Never by a greeting somebody sent me, and my own birthday is never guessed: only
// a line that says "my birthday" ("My 34th birthday", "My 40th") is mine.
//
// A line that has none of the few words a birthday needs, and doesn't begin as my own does, is passed over at once: a life
// of 45,000 lines is read in one cheap pass.

import { kindsOf } from './kinds.ts';
import { casefold } from './text.ts';

/** A line that may tell a birthday. `kind` is the kind of record ("calendar", "my note", "Keep note", "diary", "Facebook
 * post", "chat"). For a chat, `text` is only my own words and `person` the one I wrote to. */
export type BirthdayLine = { day: string; kind: string; text: string; person?: string | null };

/** How a line tells it: my calendar or a note names the day, a greeting wishes someone, someone turned an age, or it is
 * my own birthday said as mine. */
export type How = 'named' | 'wished' | 'turned' | 'mine';

/** One birthday found: who (as the line says it, a family word as "Mom"; "me" for my own), the month and day, the line
 * it comes from, and how the line tells it. */
export type Found = { who: string; month: number; day: number; line: BirthdayLine; how: How };

/** The words for family a birthday line may use instead of a name, in any case they come in, as one word each. A Map:
 * a word from the data is looked up here, never as a key of a plain object. */
export const FAMILY = new Map<string, string>([
  ['mom', 'Mom'], ['mum', 'Mom'], ['mommy', 'Mom'], ['mother', 'Mom'], ['мама', 'Mom'], ['мамочка', 'Mom'], ['мамуля', 'Mom'], ['мам', 'Mom'],
  ['мамы', 'Mom'], ['маме', 'Mom'], ['мамин', 'Mom'],
  ['dad', 'Dad'], ['daddy', 'Dad'], ['father', 'Dad'], ['папа', 'Dad'], ['папочка', 'Dad'], ['пап', 'Dad'], ['папы', 'Dad'], ['папе', 'Dad'],
  ['grandma', 'Grandma'], ['granny', 'Grandma'], ['grandmother', 'Grandma'], ['бабушка', 'Grandma'], ['бабуля', 'Grandma'],
  ['бабушки', 'Grandma'], ['бабушке', 'Grandma'],
  ['grandpa', 'Grandpa'], ['grandfather', 'Grandpa'], ['дедушка', 'Grandpa'], ['деда', 'Grandpa'], ['дедуля', 'Grandpa'],
  ['дедушки', 'Grandpa'], ['дедушке', 'Grandpa'],
  ['sis', 'Sister'], ['sister', 'Sister'], ['сестра', 'Sister'], ['сестрёнка', 'Sister'], ['сестренка', 'Sister'], ['сестры', 'Sister'], ['сестре', 'Sister'],
  ['bro', 'Brother'], ['brother', 'Brother'], ['брат', 'Brother'], ['брата', 'Brother'], ['брату', 'Brother'],
]);

/** The family word a word is, or null: "mom" and «маме» are "Mom". */
export function family(word: string): string | null {
  let is = FAMILY_WORDS.get(word);
  if (is === undefined) {
    if (FAMILY_WORDS.size > 20000) FAMILY_WORDS.clear();
    FAMILY_WORDS.set(word, (is = FAMILY.get(casefold(word).replace(/ё/g, 'е')) ?? FAMILY.get(casefold(word)) ?? null));
  }
  return is;
}
/** Words looked up already: a long life asks for the same ones a hundred thousand times. */
const FAMILY_WORDS = new Map<string, string | null>();

/** Words after "Happy birthday," that aren't anyone's name: never a birthday from these. */
const NOT_A_NAME = new Set(['me', 'to', 'you', 'everyone', 'all', 'guys', 'dear', 'my', 'love', 'darling', 'friend', 'friends', 'мне', 'тебя', 'всех', 'дорогой', 'дорогая']);

/** The words without which no line tells a birthday: a plain substring test before any pattern runs. */
const NEEDED = ['birthday', 'bday', 'b-day', 'hbd', 'turned', 'was born', 'родил', 'рожден', 'юбиле', 'др', 'д.р', 'д. р', 'д/р', 'днюх', 'исполн', '🎂'];

/** "Anna's birthday", "Anna Berg's birthday party", "Simon B.'s birthday", "Mary Ann O'Neil's bday", at the start of a line. */
const NAMED = /^\s*((?:[od]['’])?[\p{L}][\p{L}-]*\.?(?:\s+(?:[od]['’])?[\p{L}][\p{L}-]*\.?){0,2})['’]s\s+(?:birthday|bday)(?![\p{L}\p{N}_])/iu;
/** Any name at all, where a title says only whose birthday it is. */
const ANY_NAME = /^\s*(\S(?:.{0,38}\S)?)['’]s\s+birthday\s*$/iu;
/** «День рождения Маши», «др мамы», anywhere in a line. */
const NAMED_RU = /(?<![\p{L}\p{N}_])(?:[Дд](?:ень|ня|нём|нем)\s+[Рр]ождения|[Дд][Рр])\s+(?:у\s+)?(\p{L}[\p{L}-]*)(?:\s+(\p{Lu}[\p{L}-]*))?/u;
/** As a calendar titles it, with the name beside it: "Birthday: Leo Hart", «День рождения — Саша», "Leo Hart (birthday)", «Саша: др». */
const WHOLE = "(?:[od]['’])?[\\p{L}][\\p{L}-]*\\.?(?:\\s+(?:[od]['’])?[\\p{L}][\\p{L}-]*\\.?){0,2}";
const TITLE = '(?:birthday|b-?day|день\\s+рождения|др)';
const TITLED = [new RegExp(`^[^\\p{L}]*${TITLE}\\s*[:—–-]\\s*(${WHOLE})\\s*(?:$|[(,])`, 'iu'), new RegExp(`^[^\\p{L}]*(${WHOLE})\\s*(?:[:—–,]|\\s-|\\()\\s*${TITLE}\\)?[^\\p{L}]*$`, 'iu')];
/** The other ways a calendar writes it: «Д.р. Насти», «д/р», «Днюха Насти». «Юбилей Насти» counts for someone I know, not for a theater. */
const SHORT_FOR = /(?<!\p{L})(?:д\.\s?р\.?|д\/р\.?|днюх[аи])(?!\p{L})/giu;
const JUBILEE = /^[^\p{L}]*юбилей\s+(?:у\s+)?(\p{L}[\p{L}-]*)(?:\s+(\p{Lu}[\p{L}-]*))?[^\p{L}]*$/iu;
/** The name first, with nothing between: «Настя ДР», «у Насти день рождения», «Настин день рождения», "Leo Hart birthday"; or a cake and a name. */
const NAME_FIRST = new RegExp(`^[^\\p{L}]*(?:у\\s+)?(${WHOLE})\\s+${TITLE}[^\\p{L}]*$`, 'iu');
const CAKE = new RegExp(`^\\s*(?:🎂\\s*(${WHOLE})|(${WHOLE})\\s*🎂)\\s*$`, 'iu');
/** Men's names as «день рождения Антона» has them. A name that is also a woman's there («Александра», «Валерия») stays as written. */
const OF_MEN = new Set(
  `антона ивана романа степана артёма артема максима олега виктора владимира михаила дениса руслана тимура егора марка глеба бориса кирилла даниила
данила константина вадима богдана фёдора федора эдуарда станислава ярослава вячеслава владислава святослава ростислава мстислава германа арсена
рустама альберта роберта артура игната семёна семена родиона филиппа захара макара назара платона давида леонида всеволода мурата мурада марата
ильдара азата айдара эльдара мирона демьяна лукьяна трофима ефима клима савелия николая сергея андрея алексея матвея тимофея дмитрия юрия виталия
анатолия василия григория геннадия аркадия георгия игоря лазаря`.split(/\s+/),
);
const OF_OTHERS = new Map([['петра', 'Пётр'], ['павла', 'Павел'], ['льва', 'Лев'], ['любови', 'Любовь']]);
/** Names that end like that and never change. */
const AS_WRITTEN = new Set('софи мари наоми лили генри энди анри мэри бэтси али рави нури кэти джули'.split(' '));
/** Whose birthday «День рождения Кати» is: «Катя». «День рождения Катя» stays as it is. */
export function nominative(name: string): string {
  const low = name.toLowerCase();
  if (AS_WRITTEN.has(low)) return name;
  const other = OF_OTHERS.get(low);
  if (other) return other;
  if (OF_MEN.has(low)) return /[её]я$/u.test(low) || /[аи]я$/u.test(low) ? `${name.slice(0, -1)}й` : low.endsWith('я') ? `${name.slice(0, -1)}ь` : name.slice(0, -1);
  if (low.length < 3) return name;
  if (low.endsWith('ы') || /[кгхшжчщ]и$/u.test(low)) return `${name.slice(0, -1)}а`;
  return low.endsWith('и') ? `${name.slice(0, -1)}я` : name;
}

/** What a last name in «День рождения Саши Заречнова» may be by itself: Заречнов, Заречнова, as it is written. */
const lastNames = (written: string) => [written, written.replace(/а$/u, ''), written.replace(/ой$/u, 'а'), written.replace(/ой$/u, 'ая'), written.replace(/ого$/u, 'ий'), written.replace(/я$/u, 'ь'), nominative(written)];

/** Who a name in a title is, when I know them: «Настя», «Насти», «Насти Лисицыной», «Настин». */
function titleName(said: string, known: (name: string) => boolean): string | null {
  const [first, ...rest] = said.split(/\s+/);
  const relation = family(said) ?? (rest.length ? null : family(first));
  if (relation) return relation;
  if (!capitalized(said)) return null;
  if (known(said)) return said;
  const own = /^(\p{L}{2,})ин$/u.exec(first)?.[1]; // «Настин» is Настя's, «Машин» is Маша's
  const firsts = own && !rest.length ? [`${own}я`, `${own}а`] : [nominative(first)];
  return firsts.flatMap((one) => (rest.length ? lastNames(rest.join(' ')).map((last) => `${one} ${last}`) : [one])).find(known) ?? null;
}

/** "Grandpa turned 90", "Anna Berg turned 30", at the start of a line; «Дедушке исполнилось 90». */
const TURNED = /^\s*([\p{L}][\p{L}-]*(?:\s+[\p{L}][\p{L}-]*)?)\s+turned\s+\d+(?![\p{L}\p{N}_])/iu;
const TURNED_RU = /^\s*(\p{L}[\p{L}-]*)\s+исполнил(?:ось|ся|ась)\s+\d+/iu;
/** "Grandpa's 90th" at the start of a line. */
const NTH = /^\s*([\p{L}][\p{L}-]*(?:\s+[\p{L}][\p{L}-]*)?)['’]s\s+\d+(?:st|nd|rd|th)(?![\p{L}\p{N}_])/iu;
/** My own, said as mine: "My birthday", "My 34th birthday", "My thirtieth birthday", «Мой 34-й день рождения», «Моё 34-летие». Not a line
 * about it on another day: "My birthday wish list", "My birthday is in two weeks". "Mom's 60th birthday" is Mom's. */
const AGE_TH = '(?:\\d{1,3}(?:st|nd|rd|th)|(?:six|eigh)teenth|(?:twen|thir|for|fif|six|seven|eigh|nine)tieth|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\\s-]\\p{L}+)';
const MINE = new RegExp(`^\\s*(?:(?:today\\s+(?:is|was)\\s+)?my\\s+(?:${AGE_TH}\\s+)?(?:birthday|bday)|(?:сегодня\\s+)?(?:мой\\s+(?:\\d{1,3}(?:\\s*-?\\s*(?:ый|ой|ий|й))?\\s+)?(?:день\\s+рождения|др)|мо[её]\\s+\\d{1,3}\\s*-?\\s*летие))(?![\\p{L}\\p{N}_])`, 'iu');
const DAYS_EN = '(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)';
const ANOTHER_DAY = new RegExp(`^\\s+(?:(?:party|dinner|trip|cake|подарок|подарки)\\s+)?(?:wish|list|gift|present|plan|idea|invit|menu|budget|to-?do|shopping|soon|next|last|coming|tomorrow|yesterday|will|(?:is|was)\\s+(?:in|on|coming|next|last|soon|tomorrow|yesterday|${DAYS_EN}|\\d)|in\\s+(?:\\d|an?\\s|${DAYS_EN}|\\p{L}+\\s+(?:days|weeks|months))|on\\s+(?:the\\s+)?(?:${DAYS_EN}|\\d)|скоро|через|завтра|вчера|был\\s+вчера|будет|\\d|в\\s+(?:понедельник|вторник|сред|четверг|пятниц|суббот|воскресень|январ|феврал|март|апрел|ма[ейя]|июн|июл|август|сентябр|октябр|ноябр|декабр)|план|список|идеи)`, 'iu');
/** "My 40th", "My 30th!" with nothing else, in my calendar, a note or my diary: the ages people name that way. */
const MY_ROUND = /^\s*my\s+(?:16th|18th|21st|[3-9]0th)\s*(?:$|[!.:]+(?!.*(?<!\p{L})(?:run|race|marathon|parkrun|day|flight|book|country|concert|game|match)(?!\p{L})))/iu;
/** "Turned 34 today", "I'm 34 today", «Мне сегодня 34». */
const TURNED_TODAY = /^\s*(?:(?:i\s+|i['’]ve\s+)?(?:just\s+|finally\s+|officially\s+)?turned\s+\d{1,3}\s+today|i(?:['’]m|\s+am)\s+\d{2}\s+(?:years\s+old\s+)?today|(?:сегодня\s+мне|мне\s+сегодня)\s+(?:исполнилось\s+)?\d{1,3}(?=\s*(?:$|[^\s\p{L}\p{N}_]|лет|год)))(?![\p{L}\p{N}_])/iu;
/** The first words of such lines, for those with none of the words above. */
const MY_FIRST_WORDS = /^\s*(?:my \d|i(?:['’]m| am) \d|сегодня мне|мне сегодня|мо[её] \d)/iu;
const WISH = '(?:happy\\s+(?:birthday|b-?day)|hbd|(?:поздравляю\\s+(?:(?:тебя|вас)\\s+)?)?с\\s+(?:дн[её]м\\s+рождения|др|днюхой))(?![\\p{L}\\p{N}_])';
/** A greeting at the start of a line, with the word after it: "Happy birthday, Mom!", «С днём рождения, мама!». */
const GREETING = new RegExp(`^\\s*${WISH}(?:,?\\s+(to\\s+)?(?:my\\s+)?([\\p{L}-]+))?`, 'iu');
/** The same greeting in the middle of a line, after the end of a sentence: "...! Happy birthday, Mom." */
const GREETING_ANYWHERE = new RegExp(`(?:^|[.!?\\n]\\s*)(${WISH}[^.!?\\n]*)`, 'giu');
/** In a chat a comma, an emoji or a hello may stand before it too: "Leo, happy birthday!!", "omg happy bday". Never a quotation mark. */
const GREETING_IN_CHAT = new RegExp(`(?:^|[^\\p{L}\\p{N}_\\s"'“”‘’«»]\\s*|(?<![\\p{L}\\p{N}_])(?:hey+|hi+|hello|omg|yo|wow|aw+|привет|ура|эй|ой|ну)\\s+)(${WISH}[^.!?\\n]*)`, 'giu');
/** What I call the one I greet instead of their name, and how such a sentence goes on: "happy bday bro", "Happy birthday beautiful", "happy birthday and have fun". */
const SWEET = new Set(
  `you u ya dear love darling friend buddy bud pal bro bruh brother sis sister girl girlie man dude mate babe baby bae honey hon hun sweetie sweetheart beautiful
gorgeous handsome queen king cutie boss legend champ old young bestie lady sir sunshine angel princess sweet from and hope have wish wishing enjoy again
тебя тебе вас дорогой дорогая солнышко солнце любимый любимая милый милая родной родная дружище друг подруга подружка зайка зайчик котик красотка красавица красавчик бро брат братан братишка
сестра сестрёнка сестренка малыш малышка чувак старик старина всего желаю пусть и от`.split(/\s+/),
);

const AGE = /(?<![\p{L}\p{N}_])turned\s+(\d{1,3})(?![\p{L}\p{N}_])|['’]s\s+(\d{1,3})(?:st|nd|rd|th)(?![\p{L}\p{N}_])|(?<!\p{L})исполнил(?:ось|ся|ась)\s+(\d{1,3})(?!\d)/iu;
/** How old a birthday line says someone was: "Grandpa turned 90", "Anna's 30th birthday", «Дедушке исполнилось 90». Null when
 * it says no age, or one nobody reaches. */
export function ageTold(text: string): number | null {
  const age = Number(AGE.exec(text)?.slice(1).find(Boolean) ?? 0);
  return age > 0 && age < 120 ? age : null;
}

/** A name as a line writes it: a word or two that start with a capital letter. "toString", "__proto__" and "the
 * company" are not names. */
const capitalized = (name: string) => name.split(/\s+/).every((word) => /^\p{Lu}/u.test(word));

/**
 * Who a greeting is for, when the words say it: "Happy birthday, Mom." is Mom, «С днём рождения, Маша!» is Маша. A
 * bare "Happy birthday!!" says nobody (`bare` is true), and "Happy birthday to me" is never anyone.
 */
export function greeted(text: string): { name: string | null; bare: boolean } | null {
  const lines: string[] = [];
  for (const found of text.matchAll(GREETING_ANYWHERE)) lines.push(found[1]);
  if (!lines.length) return null;
  let bare = false;
  for (const line of lines) {
    const found = GREETING.exec(line);
    if (!found) continue;
    const word = found[2];
    if (!word) {
      bare = true;
      continue;
    }
    const relation = family(word);
    if (relation) return { name: relation, bare: false };
    if (NOT_A_NAME.has(casefold(word))) return null;
    if (capitalized(word)) return { name: word, bare: false };
  }
  return bare ? { name: null, bare: true } : null;
}

/** Whether a word is this person's first name, or how it is cut short: "Leo" and "Daniel Ross", "Dan" and "Daniel Ross". */
const calls = (word: string, person: string) => {
  const [low, first] = [casefold(word), casefold(person).split(/\s+/)[0]];
  return first === low || (low.length > 2 && first.startsWith(low));
};

/**
 * Whom my own greeting in a chat is for. To one person it is for them, whatever I call them; with their name in it once is
 * enough, else `who` is null and it counts when it comes back (birthdaysIn). "Happy birthday, Grandpa!" is Grandpa's and
 * "Happy birthday to Anna!" is Anna's, whoever I wrote it to. In a group only someone I talk to or a family word counts.
 */
function wished(text: string, person: string | null | undefined, known: (name: string) => boolean): { who: string | null; how: How } | null {
  const alone = !!person && /\p{L}/u.test(person) && !person.endsWith(' (group)') && !person.startsWith('an unknown ');
  let bare = false;
  for (const [, line] of text.matchAll(GREETING_IN_CHAT)) {
    const found = GREETING.exec(line);
    if (!found) continue;
    const [, to, word] = found;
    const low = casefold(word ?? '');
    if (!word || (to ? low === 'you' || low === 'the' || low === 'this' : SWEET.has(low))) {
      bare ||= alone;
      continue;
    }
    if (alone && !to && calls(word, person)) return { who: person, how: 'wished' };
    const relation = family(word);
    if (relation) return { who: relation, how: 'wished' };
    if (NOT_A_NAME.has(low)) return null;
    if (!capitalized(word)) continue;
    if (alone && !to) bare = true; // a pet name
    else if (known(word)) return { who: word, how: 'wished' };
  }
  return bare ? { who: null, how: 'wished' } : null;
}

/** True when the line has one of the words a birthday needs: the cheap test before any pattern. */
export function maybeBirthday(text: string): boolean {
  const low = text.toLowerCase();
  return NEEDED.some((word) => low.includes(word)) || MY_FIRST_WORDS.test(text);
}

/** The end of a line made from my contacts (phone.ts): the name before it is the person's whole name, however long. */
export const CONTACT = "'s birthday";

/** The kinds of line that tell a birthday: my contacts (on the phone only), my calendar, my notes and diary, my posts, and my own words in a chat. */
const KINDS = kindsOf(['contact', 'calendar', 'my note', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'chat']);

/**
 * Whose birthday one line tells, and how; null when it tells none. `known` says whether a name is a person I talk to:
 * "X turned 90" is a birthday only for them or a family word. A bare greeting in a chat is `who: null`: it counts only
 * when it comes back (birthdaysIn).
 */
export function birthdayIn(line: BirthdayLine, known: (name: string) => boolean): { who: string | null; how: How } | null {
  if (!KINDS.has(line.kind) || line.day.length !== 10 || !maybeBirthday(line.text)) return null;
  const titled = trust(line.kind) === 0;
  const text = titled ? line.text.replace(SHORT_FOR, 'ДР') : line.text;
  if (line.kind === 'contact') return text.endsWith(CONTACT) ? { who: text.slice(0, -CONTACT.length), how: 'named' } : null;
  if (line.kind === 'chat') return wished(text, line.person, known); // only my own words
  const mine = MINE.exec(text);
  if (mine) return ANOTHER_DAY.test(text.slice(mine[0].length)) ? null : { who: 'me', how: 'mine' };
  if (trust(line.kind) === 0 && MY_ROUND.test(text)) return { who: 'me', how: 'mine' };
  if (TURNED_TODAY.test(text)) return { who: 'me', how: 'turned' };
  const named = NAMED.exec(text);
  if (named) {
    const name = named[1].split(/\s+/).join(' ');
    const relation = family(name);
    if (relation) return { who: relation, how: 'named' };
    if (capitalized(name)) return { who: name, how: 'named' };
  }
  // a name in letters without capitals (שרה, 李娜), or with a heart beside it, in a title that is nothing else
  const any = titled ? ANY_NAME.exec(text)?.[1] : undefined;
  if (any && !/[,;:!?]/u.test(any)) {
    const name = any.replace(/[^\p{L}\p{M}\p{N}\s.'’()-]+/gu, ' ').trim().replace(/\s+/gu, ' ') || any;
    if (!/(?<![\p{L}\p{M}'’-])\p{Ll}/u.test(name)) return { who: family(name) ?? name, how: 'named' };
  }
  for (const pattern of titled ? TITLED : []) {
    const name = pattern.exec(text)?.[1].split(/\s+/).join(' ');
    if (!name) continue;
    const relation = family(name);
    if (relation) return { who: relation, how: 'named' };
    if (capitalized(name) && known(name)) return { who: name, how: 'named' };
  }
  if (titled) {
    const cake = CAKE.exec(text);
    const jubilee = JUBILEE.exec(text);
    const said = NAME_FIRST.exec(text)?.[1] ?? cake?.[1] ?? cake?.[2] ?? (jubilee ? [jubilee[1], jubilee[2]].filter(Boolean).join(' ') : null);
    const who = said ? titleName(said, known) : null;
    if (who) return { who, how: 'named' };
  }
  if (/^\s*(?:(?:i|today i|я)\s+(?:turned\s+\d+|(?:was\s+born|родил(?:ась|ся))(?=\s*(?:$|[^\p{L}\p{N}\s]|\d|(?:today|tonight|here|on|at|in|this|exactly|сегодня|в|во|на|здесь|ровно)(?![\p{L}\p{N}_]))))|мне\s+исполнилось\s+\d+)(?![\p{L}\p{N}_])/iu.test(text)) return { who: 'me', how: 'turned' };
  const ru = NAMED_RU.exec(text);
  if (ru) {
    const relation = family(ru[1]);
    if (relation) return { who: relation, how: 'named' };
    if (capitalized(ru[1])) {
      const first = nominative(ru[1]);
      // «День рождения Саши Заречнова»: of several Sashas, the one with that last name
      const whole = ru[2] ? lastNames(ru[2]).map((last) => `${first} ${last}`).find(known) : undefined;
      return { who: whole ?? first, how: 'named' };
    }
  }
  const to = greeted(text);
  if (to?.name) return { who: to.name, how: 'wished' };
  for (const pattern of [TURNED, NTH, TURNED_RU]) {
    const said = pattern.exec(text);
    if (!said) continue;
    const name = said[1].split(/\s+/).join(' ');
    const relation = family(name);
    if (relation) return { who: relation, how: 'turned' };
    if (capitalized(name) && known(name)) return { who: name, how: 'turned' };
  }
  return null;
}

/**
 * Every birthday the lines tell, in their order. My own "Happy birthday!" in a chat, with no name in it, counts for the
 * person I wrote to once it comes on the same day of the year in two years.
 */
export function birthdaysIn(lines: Iterable<BirthdayLine>, known: (name: string) => boolean): Found[] {
  const out: Found[] = [];
  const bare = new Map<string, Set<string>>(); // person and month-day → the years
  for (const line of lines) {
    const told = birthdayIn(line, known);
    if (!told) continue;
    const month = Number(line.day.slice(5, 7));
    const day = Number(line.day.slice(8, 10));
    if (told.who !== null) {
      out.push({ who: told.who, month, day, line, how: told.how });
      continue;
    }
    const key = `${line.person}\n${line.day.slice(5)}`;
    let years = bare.get(key);
    if (!years) bare.set(key, (years = new Set()));
    years.add(line.day.slice(0, 4));
    if (years.size === 2) out.push({ who: line.person as string, month, day, line, how: 'wished' });
  }
  return out;
}

/** How much a kind of line is trusted for a birthday: my contacts have the day itself, my calendar and notes say it next, then a post of mine, then my
 * own message in a chat. */
export function trust(kind: string): number {
  if (kind === 'contact') return -1;
  if (kind === 'calendar' || kind === 'my note' || kind === 'Keep note' || kind === 'diary') return 0;
  return kind === 'chat' ? 2 : 1;
}

/** The order birthdays of one person are trusted in: the more trusted kind of line first, then the newer line. */
export function byTrust(a: Found, b: Found): number {
  return trust(a.line.kind) - trust(b.line.kind) || (a.line.day < b.line.day ? 1 : a.line.day > b.line.day ? -1 : 0);
}
