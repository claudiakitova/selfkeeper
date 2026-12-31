// A question the way people type it on a phone, written out as the rest of Ask reads it: "whens gramps bday" is "when's grandpa's
// birthday", "whats on tmrw" is "what's on tomorrow", "grandpas birthday" has its apostrophe back. Only words that can mean one
// thing are written out ("ill" and "id" stay), and never the name of someone I write with.
//
// It comes after what may mean I'm in danger is read, which is read as typed (asked.ts). Phone-only: what the computer reads
// the same way is in ask.ts (SHORT_FORMS).

import { cyrillic, isCyrillic } from './words.ts';

const FORMS: Record<string, string> = {
  whats: "what's", whens: "when's", wheres: "where's", hows: "how's", whos: "who's", whys: "why's", thats: "that's", theres: "there's",
  ive: "i've", dont: "don't", didnt: "didn't", doesnt: "doesn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't",
  cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", couldnt: "couldn't", shouldnt: "shouldn't", wouldnt: "wouldn't",
  tmrw: 'tomorrow', tmr: 'tomorrow', tmrrw: 'tomorrow', tomorow: 'tomorrow', tommorow: 'tomorrow', tommorrow: 'tomorrow', tonite: 'tonight', yday: 'yesterday', yesturday: 'yesterday',
  bday: 'birthday', bdays: 'birthdays', birtday: 'birthday', birthdy: 'birthday', brithday: 'birthday', bithday: 'birthday', birhday: 'birthday',
  aniversary: 'anniversary', anniversery: 'anniversary', aniversery: 'anniversary', anniversay: 'anniversary',
  happend: 'happened', hapened: 'happened', happned: 'happened', happpened: 'happened', remeber: 'remember', rember: 'remember',
  januray: 'january', janurary: 'january', febuary: 'february', feburary: 'february', septemeber: 'september', ocotber: 'october', novemeber: 'november', decemeber: 'december',
  til: 'until', till: 'until', comin: 'coming', goin: 'going', doin: 'doing', gonna: 'going to', wanna: 'want to',
  wen: 'when', whn: 'when', whne: 'when', wehn: 'when', hwen: 'when', wat: 'what', wht: 'what', waht: 'what', whta: 'what', wich: 'which', whcih: 'which', whihc: 'which', whod: 'who did', whatd: 'what did', whered: 'where did', whend: 'when did',
  whare: 'where', whre: 'where', wehre: 'where', wheer: 'where', countrys: 'countries', contries: 'countries', countires: 'countries', coutries: 'countries', countrie: 'countries', contry: 'country', coutry: 'country',
  poeple: 'people', peopel: 'people', peple: 'people', poepl: 'people', ppl: 'people', freind: 'friend', freinds: 'friends', frend: 'friend', frends: 'friends', frineds: 'friends', mesages: 'messages', messges: 'messages',
  maried: 'married', marryed: 'married', visted: 'visited', grampa: 'grandpa', gramma: 'grandma',
  wher: 'where', u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', abt: 'about', w: 'with',
  gramps: 'grandpa', tgt: 'together', tgthr: 'together', '2gether': 'together', togther: 'together', togehter: 'together', bf: 'boyfriend', gf: 'girlfriend',
};
/** "How long have me and leo been tg": a couple of letters that mean it only there; anywhere else it may be Telegram. */
const TOGETHER = /(?<=(?<![\p{L}\p{N}_])(?:been|got|get|getting|are|we|were|be|back|living|live|lived)\s+)tg(?=[\s?.!]*(?:$|(?:for|since|now|in|on|until|with)(?![\p{L}\p{N}_])))/giu;
const WORD = /(?<![\p{L}\p{N}_'’&-])(?:2gether|[\p{L}]+)(?![\p{L}\p{N}_'’&-])/gu;
/** "grandpas birthday", "annas party": what my family or someone in my chats has, with no apostrophe. */
const FAMILY = new Set('mom mum mother dad father grandpa grandma granny grandfather grandmother sister brother husband wife boyfriend girlfriend partner son daughter uncle aunt cousin nephew niece friend boss cat dog'.split(' '));
const OWNERS = /(?<![\p{L}\p{N}_'’])(\p{L}{2,})(?=\s+(?:birthday|birthdays|party|wedding|funeral|name|age|number|address)(?![\p{L}\p{N}_]))/gu;
function owned(word: string, names: Set<string>): string {
  const low = word.toLowerCase();
  if (!low.endsWith('s')) return word;
  if (names.has(low)) return `${word}'s`;
  return names.has(low.slice(0, -1)) || FAMILY.has(low.slice(0, -1)) ? `${word.slice(0, -1)}'s` : word;
}
/** "gramps birthday", "leo birthday" is asked as it is typed: only the family word gets its ending. */
const KIN_BIRTHDAY = /(?<![\p{L}\p{N}_'’])(mom|mum|dad|grandpa|grandma|granny)(?=\s+birthday(?![\p{L}\p{N}_]))/giu;
const NEW_YEARS = /(?<![\p{L}\p{N}_])new years(?=\s+(?:eve|day)(?![\p{L}\p{N}_]))/giu;
/** "Mom's birthday" asks when it is, and "Birthdays this month" whose they are. Mine is a day of my own life. */
const BARE = /^\s*(?:(my|our)\s+)?([\p{L}-]+)(?:\s+([\p{L}-]+))?['’]s\s+birthday\W*$/iu;
const MONTHS_BIRTHDAYS = /^\s*(?:(?:are there |do i have |is there )?any |whats? )?birthdays?(?: are| is| do i have)?(?: coming up)? ((?:this|next) month|in (?:january|february|march|april|may|june|july|august|september|october|november|december))\W*$/iu;
/** "When was I last in Lisbon?" asks when I last went there, and "What am I doing on Christmas?" what I will do. */
const LAST_IN = /^\s*(?:when(?:'s| is| was)?\s+(?:the\s+)?(?:last\s+time\s+(?:that\s+)?i\s+was|was\s+i\s+(?:last|lately))|when\s+was\s+the\s+last\s+time\s+(?:that\s+)?i\s+was)\s+in\s+(?=\p{L})/iu;
const DOING = /^\s*what\s+(?:am|are)\s+(i|we)\s+doing\s+(?=(?:on|for|at|over)\s+(?!earth\b|the\s+photo|this\s+photo)\p{L})/iu;
/** "Where I was in January" is a question too. */
const WHERE_I = /^(\s*(?:so\s+|and\s+)?where)\s+i\s+(was|worked|lived)(?=\s+(?:in|on|during|last|this|yesterday)(?!\p{L}))/iu;
const whereDidI = (_all: string, where: string, did: string): string => `${where} ${/was/iu.test(did) ? 'was I' : `did I ${did.toLowerCase().slice(0, -2) === 'liv' ? 'live' : 'work'}`}`;
/** "Remind me about Grandpa's birthday" and "I forgot Mom's birthday" ask when it is. */
const REMIND = /^\s*(?:(?:(?:can|could) you )?(?:please )?remind me (?:about|of)|i (?:always |keep )?(?:forgot|forget|forgetting|don['’]t remember|can['’]t remember)(?: when)?) (?=(?:my |our )?[\p{L}'’ ]*\b(?:birthday|anniversary)\W*$)/iu;

/** "How long since Grandma died?" asks how long ago it was. */
const SINCE_A_DEATH = /^\s*how (?:long|many (?:days|weeks|months|years))(?: (?:has it been|is it|it's been|it has been))? since ((?:my |our )?[\p{L}'’ -]+?) (?:has )?(?:died|passed away|passed)\W*$/iu;
/** The day somebody died, asked by its anniversary: not the other anniversaries of my life. */
const DEATH_DAY = /^\s*(?:(?:when(?:'s| is| was)?|what day is)\s+)?(?:the\s+)?(?:(?:death\s+anniversary|anniversary\s+of\s+the\s+death)\s+of\s+((?:my |our )?[\p{L}' -]+?)|anniversary\s+of\s+((?:my |our )?[\p{L} -]+?)['’]?s\s+(?:death|passing)|((?:my |our )?[\p{L} -]+?)['’]?s\s+(?:death\s+anniversary|anniversary\s+of\s+death))\W*$/iu;
const DEATH_DAY_RU = /^\s*(?:а\s+)?(?:(?:когда|какого\s+числа)\s+)?(?:будет\s+)?годовщин\p{L}+\s+(?:со\s+дня\s+)?смерти\s+((?:мо\p{L}+\s+)?\p{L}[\p{L} -]*?)[^\p{L}\p{N}]*$/iu;
const SINCE_A_DEATH_RU = /^\s*сколько (?:лет|месяцев|дней|времени) (?:назад|прошло с тех пор,? как) (?:не стало|умерл?а?|скончал[а-яё]*) (\p{L}[\p{L} -]*?)[^\p{L}\p{N}]*$/iu;

/** «др», «д.р.», «днюха» in the case its preposition asks for: «до др мамы» is «до дня рождения мамы». «и др.» is "and others". */
const BD_RU = /(?<![\p{L}\p{N}_.])(?:(до|после|около|накануне|от|для|с|со|к|ко)(\s+(?:\p{L}+\s+){0,2}?))?(?:д\s?[./]\s?р\.?|др\.?|днюх[аиуе]|днюхой)(?![\p{L}\p{N}_])/giu;
const SEVERAL_RU = /(?:^|\s)(?:и|ближайш\p{L}+|следующие|все|всех|чьи|какие|(?<!через\s+)сколько|их)\s+$/iu;
const birthdayRu = (all: string, before: string | undefined, between: string | undefined, at: number, whole: string): string => {
  if (!before) return SEVERAL_RU.test(whole.slice(0, at)) ? all : 'день рождения';
  if (/^со?$/iu.test(before)) return `${before}${between}днём рождения`;
  return /^ко?$/iu.test(before) ? `ко${between}дню рождения` : `${before}${between}дня рождения`;
};
/** «маминого дня рождения», «Катин день рождения»: whose it is, said after it as the rest of Ask reads it. */
const HERS_RU = /(?<!\p{L})(\p{L}{2,}?)ин(?:ого|ому|ым|ом)?\s+(д(?:ень|ня|ню|н[её]м)\s+рождения)(?!\p{L})/giu;
const KIN_RU = new Map<string, string>(Object.entries({ мам: 'мамы', мамочк: 'мамы', пап: 'папы', папочк: 'папы', бабушк: 'бабушки', бабул: 'бабушки', дедушк: 'дедушки', дедул: 'дедушки', сестр: 'сестры', тет: 'тёти', дяд: 'дяди', дочк: 'дочки', жен: 'жены' }));
/** «Через сколько день рождения мамы», «скоро ли Новый год» count the days to it, as «сколько дней до» does. */
const SOON_RU = /^(\s*(?:а\s+|и\s+)?)(?:через\s+сколько(?:\s+(?:дней|времени|недель|месяцев))?|(?:как\s+)?скоро(?:\s+ли)?(?:\s+уже)?|(?:сколько\s+(?:ещё\s+|еще\s+|осталось\s+)*(?:недель|месяцев)|(?:как\s+)?долго(?:\s+(?:ли|ещё|еще|ждать|осталось))*)\s+до)\s+(?:будет\s+|у\s+меня\s+)?(?:(мо[йе]|моего|наш(?![её]?л)\p{L}*)\s+)?(д(?:ень|ня)\s+рождения|нов(?:ый|ого)\s+год(?:а)?|рождеств[оа])(?!\p{L})/iu;
const soonRu = (all: string, start: string, my: string | undefined, what: string): string =>
  `${start}Сколько ${/(?<!\p{L})(?:недель|месяцев)(?!\p{L})/iu.exec(all)?.[0].toLowerCase() ?? 'дней'} до ${my ? 'моего ' : ''}${/^д/iu.test(what) ? 'дня рождения' : /^н/iu.test(what) ? 'Нового года' : 'Рождества'}`;
/** «День рождения мамы» asks when it is, as "Mom's birthday" does. */
const BARE_RU = /^\s*(день\s+рождения\s+(?:мо[ейияю]\p{L}*\s+)?(?!(?:в|на|с|со|у|и|к|о|об|за|по|где|был|было|будет)\s)\p{L}{2,}(?:\s+\p{L}{3,})?)[\s?.!]*$/iu;
const NEW_YEAR_RU = /(?<!\p{L})(до\s+|после\s+)?нг(?!\p{L})/giu;
const FORMS_RU: Record<string, string> = { кагда: 'когда', кгода: 'когда', когад: 'когда', кодга: 'когда', скоко: 'сколько', скока: 'сколько', сколка: 'сколько', сколко: 'сколько', пачему: 'почему', почиму: 'почему', ково: 'кого', седня: 'сегодня', сёдня: 'сегодня', седьня: 'сегодня', вчира: 'вчера',
  гдк: 'где', гед: 'где', када: 'когда', кода: 'когда', ездела: 'ездила', ездел: 'ездил', ездели: 'ездили', раскажи: 'расскажи', расскажы: 'расскажи', раскажы: 'расскажи', щас: 'сейчас', сичас: 'сейчас', празновала: 'праздновала', празновал: 'праздновал', празновали: 'праздновали', пазнакомилась: 'познакомилась', познакомилсь: 'познакомились', рожденья: 'рождения', сообщенй: 'сообщений', сообшений: 'сообщений' };
const TYPED_RU = new RegExp(`(?<!\\p{L})(?:${Object.keys(FORMS_RU).join('|')}|(?<=^\\s*(?:(?:а|и|ну)\\s+)?)(?:че|чё|шо))(?!\\p{L})`, 'giu');
/** Only the slips of the finger in a Russian question: «када», «раскажи». */
export const slipsRu = (question: string): string => question.replace(TYPED_RU, (word) => { const long = FORMS_RU[word.toLowerCase()] ?? 'что'; return word[0] !== word[0].toLowerCase() ? long[0].toUpperCase() + long.slice(1) : long; });
/** A Russian question written out. */
function typedOutRu(question: string, people: { name: string }[]): string {
  let written = slipsRu(question).replace(BD_RU, birthdayRu).replace(NEW_YEAR_RU, (_, before: string | undefined) => (before ? `${before}Нового года` : 'Новый год'));
  if (/ин\p{L}*\s+д\p{L}+\s+рождения/iu.test(written)) {
    written = written.replace(HERS_RU, (all, base: string, day: string) => {
      const low = base.toLowerCase().replace(/ё/gu, 'е');
      if (KIN_RU.has(low)) return `${day} ${KIN_RU.get(low)}`;
      const first = people.map(({ name }) => name.split(' ')[0]).map((name) => (isCyrillic(name) ? name.toLowerCase() : cyrillic(name.toLowerCase())).replace(/ё/gu, 'е')).find((name) => /[ая]$/u.test(name) && name.slice(0, -1) === low);
      return first ? `${day} ${base}${first.endsWith('а') && !/[гкхжчшщ]$/u.test(low) ? 'ы' : 'и'}` : all;
    });
  }
  return written.replace(BARE_RU, 'Когда $1?').replace(SOON_RU, soonRu).replace(SINCE_A_DEATH_RU, 'Когда умер $1?').replace(DEATH_DAY_RU, 'Когда умер $1?');
}

/** `people` are the names in my chats: someone called Til or Wen stays who they are. */
export function typedOut(question: string, people: { name: string }[]): string {
  let had = TYPED_OUT.get(people);
  if (!had || had.size > 200) TYPED_OUT.set(people, (had = new Map()));
  let said = had.get(question);
  if (said === undefined) had.set(question, (said = writtenOut(question, people)));
  return said;
}
/** One question is written out several times on its way. */
const TYPED_OUT = new WeakMap<{ name: string }[], Map<string, string>>();
function writtenOut(question: string, people: { name: string }[]): string {
  if (isCyrillic(question) && !/[a-z]/iu.test(question)) return typedOutRu(question, people);
  const names = new Set(people.flatMap(({ name }) => name.toLowerCase().split(/[^\p{L}\p{N}]+/u)));
  const known = (word: string) => names.has(word.toLowerCase()) || FAMILY.has(word.toLowerCase());
  const written = question.replace(WORD, (word) => {
    const low = word.toLowerCase();
    const long = Object.hasOwn(FORMS, low) && !names.has(low) && !(word.length <= 3 && word === word.toUpperCase()) ? FORMS[low] : null;
    return long === null ? word : word[0] !== low[0] ? long[0].toUpperCase() + long.slice(1) : long;
  });
  return written.replace(TOGETHER, 'together').replace(NEW_YEARS, "new year's").replace(OWNERS, (word) => owned(word, names)).replace(KIN_BIRTHDAY, "$1's").replace(REMIND, 'When is ')
    .replace(BARE, (all, _mine, first, last) => (known(first) && (!last || known(last)) ? `When is ${all.trim().replace(/\W+$/u, '')}?` : all)).replace(MONTHS_BIRTHDAYS, 'Whose birthday is $1?')
    .replace(LAST_IN, 'When did I last go to ').replace(WHERE_I, whereDidI).replace(DOING, 'What will $1 do ')
    .replace(SINCE_A_DEATH, 'How long ago did $1 die?').replace(DEATH_DAY, (_, one?: string, two?: string, three?: string) => `When did ${one ?? two ?? three} die?`);
}

const LATER = "(?: (?:(?:on|in|at|from|this|next|after|before|with|to|out) .+|out|in|tomorrow|today|tonight|soon|again|now))*";
const THING = '(?:(?:my|the|a|an|our|this) )?(?:(?:new|next|first|second|big|another) )*(?:job|role|position|move|moving|flat|apartment|house|trip|flight|class|course|school|cat|dog|puppy|kitten|pet)';
const OFTEN = '(?:(?:so|really|very|a bit|a little|kind of|pretty|super|quite|still|also|just|finally|actually) )*';
/** Said, not asked, about something that is about to begin: "I'm nervous about my new job", "We're moving in March". */
const BEGINS = [
  new RegExp(`^(?:i'm|i am|i feel|i'm feeling|we're|we are) ${OFTEN}(?:scared|afraid|nervous|worried|anxious|excited|stressed|terrified|unsure|not sure|not ready)(?: out)? (?:about|of|for|to) (?:(?:start|starting|begin|get|getting|having) )?(${THING})${LATER}$`, 'u'),
  new RegExp(`^(?:(?:i'm|i am|we're|we are) ${OFTEN}(?:about to |going to )?(?:start|get|begin|adopt|starting|getting|beginning|adopting|taking)|(?:i|we) ${OFTEN}(?:start|begin|get|will start|got|have|found)) ((?:a|an|my|our|another) (?:(?:new|next|first|second|big|another) )*(?:job|role|position|flat|apartment|house|class|course|cat|dog|puppy|kitten|pet))${LATER}$`, 'u'),
  new RegExp(`^(?:i'm|i am|we're|we are) ${OFTEN}(?:about to move|going to move|(moving))${LATER}$`, 'u'),
];
const BEGINS_RU = /^(?:(?:я|мы|мне|очень|так|немного|сильно|скоро|завтра|опять|снова) )*(?:боюсь|волнуюсь|переживаю|нервничаю|страшно|выхожу|начинаю|устроил[а-яё]*|нашл?а|переезжа(?:ю|ем))(?![а-яё])/u;
/** The question such words ask: "How will my new job go?", or null. */
export function begins(said: string): string | null {
  const text = said.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/^\s+|[\s.!…]+$/gu, '').replace(/^im /u, "i'm ");
  if (/[?]/u.test(said)) return null;
  for (const each of BEGINS) {
    const found = each.exec(text);
    if (found) return `How will ${/\b(?:cat|dog|puppy|kitten|pet)$/u.test(found[1] ?? '') ? 'getting ' : ''}${found[1] ?? 'moving'} go?`;
  }
  if (!BEGINS_RU.test(text)) return null;
  return /переез/u.test(text) ? 'Как пройдёт переезд?' : /нов[а-яё]+ (?:работ|долж)/u.test(text) ? 'Как пойдёт новая работа?' : null;
}

const MONTHS = 'january|february|march|april|may|june|july|august|september|october|november|december';
const MONTHS_RU = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const AND_THEN = new RegExp(`^\\s*(?:(?:and|so|ok|okay|then|but|what about|how about|what's|what is)\\s+)*(?:(?:in|for|during|the|on)\\s+)*(${MONTHS}|spring|summer|fall|autumn|winter)\\W*$`, 'iu');
const AND_THEN_RU = new RegExp(`^\\s*(?:(?:а|и|ну|что|как|насч[её]т)\\s+)*(?:в\\s+)?(?:(${MONTHS_RU.map((month) => (month === 'ма' ? 'ма[йея]' : `${month}[а-яё]*`)).join('|')})|(весной|летом|осенью|зимой))[^\\p{L}\\p{N}]*$`, 'iu');
/** "And in June?" after "What's coming in 2027?" is about that June, not the last one. `year` is the year the question before
 * it was about, when it is still to come. */
export function goingOn(question: string, year: number | null): string {
  if (year === null) return question;
  const at = AND_THEN.exec(question)?.[1];
  if (at) return `What's coming up in ${/^(?:spring|summer|fall|autumn|winter)$/iu.test(at) ? at.toLowerCase() : `${at[0].toUpperCase()}${at.slice(1).toLowerCase()}`} ${year}?`;
  const found = AND_THEN_RU.exec(question);
  return found ? `Что будет ${found[1] ? `в ${found[1].toLowerCase()}` : found[2].toLowerCase()} ${year}?` : question;
}
