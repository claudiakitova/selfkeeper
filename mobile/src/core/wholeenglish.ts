// «Когда я бросил курить?», where the notes say "I quit smoking": the whole question as somebody would ask it in English, "When did I quit
// smoking?", for the rules that read English questions. russianasks.ts changes the words and keeps the Russian order, and few rules know
// that. Nothing when a word of it can't be said: half a question finds somebody else's day.
//
// The answer is told in Russian by asked.ts. From Russian to English. Phone-only.

import { bothWays } from './bothways.ts';
import { kinOf } from './kin.ts';
import type { LeadLife } from './lead.ts';
import { placeEn } from './russianasks.ts';
import { fold, sameName } from './words.ts';

/** How the verb begins, what it is in English, and the word that stands before a place: "go to", "live in". `-`: none. */
const VERBS = `
начал ходить|start|-
начал|start|-
стал|become|-
бросил,бросал|quit|-
закончил,окончил|finish|-
переехал,переезжал,перебрал|move|to
съехал|move out of|-
уехал,уезжал|leave|-
прилетел,прилетал,летал,летел|fly|to
приехал,приезжал|come|to
ездил,съездил,поехал,ехал|go|to
ходил,сходил,пошел,пошл|go|to
путешествовал|travel|to
навещал,навестил|visit|-
вернул|come back|to
жил$,жила$,жили$,прожил|live|in
родил|be born|in
познаком|meet|in
встретил|meet|in
встречал|date|in
расстал,разошл|break up|in
помирил|make up|in
поссорил,ссорил,поругал,ругал|fight|in
поженил,женил,расписал|get married|in
развел|get divorced|in
съехал\\p{L}+ вместе|move in together|in
умер|die|in
заболел,болел,переболел|have|in
сломал|break|in
упал|fall|in
потерял|lose|in
нашел,нашла,нашли|find|in
купил,покупал|buy|in
продал|sell|in
снял,снимал|rent|in
заказал|order|in
получил|get|in
подал|apply for|in
сдал,сдавал|pass|in
защитил,защищал|defend|in
поступил|get into|-
учил|study|in
научил|learn|in
выучил|learn|in
работал,проработал|work|in
устроил|get a job|in
уволил|quit|-
выступал,выступил|perform|in
играл,сыграл|play|in
танцевал|dance|in
пел$,пела$,пели$,спел|sing|in
рисовал,нарисовал|draw|in
вязал,связал|knit|in
плавал|swim|in
катал|ride|in
бегал,пробежал|run|in
готовил,приготовил|cook|in
испек,пек$,пекла$|bake|in
написал,писал|write|in
опубликовал|publish|in
читал,прочитал,прочел,прочла|read|in
смотрел,посмотрел|watch|in
видел,увидел|see|in
слушал|listen to|in
плакал|cry|in
красил,покрасил,перекрасил|dye|in
подстриг,стриг|cut|in
завел,завела,завели|get|in
подарил,дарил|give|in
потратил,тратил|spend|in
заплатил,платил|pay|in
заработал,зарабатывал|earn|in
решил|decide|in
выиграл|win|in
похудел|lose weight|in
удалил,удалял|have removed|in
лежал,лежали|stay|in
мечтал|dream|in
скучал|miss|-
был$,была$,были$,побывал|be|in
`.trim().split('\n').map((line) => { const [starts, en, before] = line.split('|'); return { is: new RegExp(`^(?:${starts.split(',').map((one) => (one.endsWith('$') ? one.slice(0, -1) : one.includes(' ') ? one.replace(/ /gu, '\\p{L}* ') + '\\p{L}*' : `${one}\\p{L}*`)).join('|')})(?!\\p{L})`, 'u'), en, before }; });

/** Things that aren't in the table of both languages, or are said another way in a question. */
const THINGS: [is: RegExp, en: string][] = `
на терапию,к психологу,к психотерапевту,терапию|therapy
курить,курени\\p{L}+|smoking
пить,алкогол\\p{L}+|drinking
рисовать|drawing
вязать|knitting
плавать|to swim
водить машину,водить|to drive
готовить|cooking
бегать|running
танцевать|dancing
петь|singing
писать стихи|writing poems
играть на|playing
учить,изучать|learning
работать|working
волосы|my hair
зубы|my teeth
кота,кошку|my cat
собаку|my dog
ногу|my leg
руку|my arm
землетрясени\\p{L}+|earthquake
диссертаци\\p{L}+,диссер\\p{L}*|my dissertation
диплом\\p{L}*|my diploma
университет\\p{L}*,универ\\p{L}*|university
институт\\p{L}*|university
школ\\p{L}+|school
внж|residence permit
визу|visa
паспорт|passport
гражданство|citizenship
права|driver's license
блог\\p{L}*|blog
писател\\p{L}+|writer
автор\\p{L}*|author
фильм\\p{L}*,кино|movie
сериал\\p{L}*|show
книг\\p{L}+|book
песн\\p{L}+|song
групп\\p{L}+|band
певи?ц\\p{L}+|singer
акт[её]р\\p{L}*,актрис\\p{L}+|actor
художник\\p{L}*,художниц\\p{L}+|artist
город\\p{L}*|city
стран\\p{L}+|country
цвет\\p{L}*|color
ед\\p{L}+,блюд\\p{L}+|food
праздник\\p{L}*|holiday
игр\\p{L}+|game
спектакл\\p{L}+|play
театр\\p{L}*|theater
музе\\p{L}+|museum
концерт\\p{L}*|concert
работ\\p{L}+|job
пост\\p{L}*|post
`.trim().split('\n').flatMap((line) => { const [starts, en] = line.split('|'); return starts.split(',').map((one): [RegExp, string] => [new RegExp(`^${one}(?!\\p{L})`, 'u'), en]); });
const KIN: Record<string, string> = { Mom: 'mom', Dad: 'dad', Grandma: 'grandmother', Grandpa: 'grandfather', Brother: 'brother', Sister: 'sister' };
const WITH = new Map<string, string>(Object.entries({ с: 'with', со: 'with', из: 'from', от: 'from', к: 'to', ко: 'to', о: 'about', об: 'about', про: 'about', до: 'before', после: 'after', для: 'for', без: 'without' }));
const TIMES: [RegExp, string][] = [[/^(?:в )?последний раз/u, 'last'], [/^(?:в )?первый раз|^впервые/u, 'first']];
const MINE = /^(?:мо[йяею]\p{L}*|сво[йяею]\p{L}*|наш(?![её]?л)\p{L}*|мне|нам|себе|же|вообще|уже|там|тут|когда-нибудь)(?!\p{L})/u;

/** A name of the chats as it is spelled there, in any case of it. */
function named(word: string, life: LeadLife): string | null {
  const kin = kinOf(word);
  if (kin !== null) return KIN[kin] ?? null;
  const its = life.people.filter(({ name, group, messages }) => !group && messages >= 20 && sameName(name.split(' ')[0], word)).sort((a, b) => b.messages - a.messages);
  return its.length && (its.length === 1 || its[1].messages * 10 <= its[0].messages) ? its[0].name.split(' ')[0] : null;
}
/** The rest of a question, word by word; null when one of them can't be said. `things`: what it names. */
function rest(text: string, life: LeadLife, place: string, things: string[]): string | null {
  const out: string[] = [];
  let left = text.trim();
  let before = '';
  while (left) {
    const [word] = left.split(' ');
    const next = (n: number) => left.split(' ').slice(n).join(' ');
    const add = (said: string, n: number, the = false) => { out.push([before, the ? 'the' : '', said].filter(Boolean).join(' ')); things.push(said.replace(/^(?:my|to) /u, '')); before = ''; left = next(n); };
    const year = /^(?:(?:в|за) )?((?:19|20)\d\d)(?: году?)?(?!\p{L})/u.exec(left);
    if (year) { out.push(`in ${year[1]}`); left = left.slice(year[0].length).trim(); continue; }
    if (MINE.test(left)) { left = next(1); continue; }
    if (/^(?:в|во|на|у)$/u.test(word) && !THINGS.some(([is]) => is.test(left))) {
      const long = [3, 2, 1].find((n) => left.split(' ').length > n && placeEn(left.split(' ').slice(1, n + 1)));
      if (long) { const at = placeEn(left.split(' ').slice(1, long + 1))!; things.push(at); out.push([place === '-' ? '' : place, at].filter(Boolean).join(' ')); left = next(long + 1); continue; }
      before = word === 'у' ? 'at' : /^(?:-|ride|play)$/u.test(place) ? '' : place; left = next(1); continue;
    }
    if (WITH.has(word)) { before = WITH.get(word) as string; left = next(1); continue; }
    const thing = THINGS.find(([is]) => is.test(left));
    if (thing) { add(thing[1], thing[0].exec(left)![0].split(' ').length); continue; }
    const long = [3, 2, 1].find((n) => left.split(' ').length >= n && placeEn(left.split(' ').slice(0, n)));
    if (long) { add(placeEn(left.split(' ').slice(0, long))!, long); continue; }
    const who = named(word, life);
    if (who) { add(who, 1); continue; }
    const known = word.length > 2 ? bothWays(word)[0] : null;
    if (!known || /[а-яё]/iu.test(known)) return null;
    add(known, 1, true);
  }
  return out.join(' ');
}
const kin = (what: string) => (Object.values(KIN).includes(what.split(' ')[0]) ? `my ${what}` : what);
const ASKS: [RegExp, string][] = [[/^когда(?!\p{L})/u, 'when'], [/^(?:где|в каком городе)(?!\p{L})/u, 'where'], [/^куда(?!\p{L})/u, 'where'], [/^сколько раз(?!\p{L})/u, 'how many times'], [/^почему(?!\p{L})/u, 'why'], [/^с кем(?!\p{L})/u, 'who with'], [/^что(?!\p{L})/u, 'what'], [/^как(?!\p{L})/u, 'how'], [/^в как\p{L}+ году(?!\p{L})/u, 'when']];

/** «Когда умерла бабушка», «когда началась учеба»: who or what did it stands behind. */
const BEHIND = /^(?:умер\p{L}*|родил(?:ся|ась|ось|ись)|начал(?:ся|ась|ось|ись)|закончил(?:ся|ась|ось|ись)|приехал\p{L}*|приезжал\p{L}*|уехал\p{L}*|переехал\p{L}*|вернул\p{L}*|пришел|пришла|заболел\p{L}*)$/u;

/** What a line may say for the verb: "started a new blog" for "get a blog". */
const DONE = new Map<string, string>(Object.entries({
  come: 'came|come|coming|visited|stayed|arrived', go: 'went|gone|go|been|visited|trip', get: 'got|get|getting|gotten|received|started|opened|new|approved|adopted|bought', start: 'started|start|starting|began|begun|first', buy: 'bought|buy|new',
  meet: 'met|meet|meeting', leave: 'left|leave|leaving', fly: 'flew|flown|fly|flight', break: 'broke|broken|break|fracture\\p{L}*', 'break up': 'broke up|separated|split up|breakup|ended', 'get married': 'married|wedding', 'get divorced': 'divorced?', lose: 'lost|losing|lose',
  find: 'found|find', sell: 'sold|sell', rent: 'rented|rent', quit: 'quit|gave up|given up|stopped|left', write: 'wrote|written|writing', draw: 'drew|drawing|drawn', sing: 'sang|singing|sung', swim: 'swam|swimming', ride: 'rode|riding|ride', run: 'ran|running|run', see: 'saw|seen|see|together|visited|stayed|came',
  die: 'died|passed away|death|die', dye: 'dyed|dyeing', cut: 'cut|haircut', cry: 'cried|crying', win: 'won', give: 'gave|gift|given', fight: 'fought|fight|argued|quarrel\\p{L}*', fall: 'fell|fallen', learn: 'learned|learnt|learning', study: 'studied|studying|studies', move: 'moved|moving|move',
}));
/** Whether a line says that it was done. */
export const saysDone = (does: string, text: string): boolean => new RegExp(`(?<!\\p{L})(?:${DONE.get(does) ?? `${does.split(' ')[0].replace(/e$/u, '')}\\p{L}*`})(?!\\p{L})`, 'iu').test(text);

/** The question in English, the things it names and what was done, or null. */
export function wholeEnglish(question: string, life: LeadLife): { said: string; things: string[]; does: string } | null {
  const things: string[] = [];
  let does = 'be';
  const q = fold(question).replace(/[?!.,«»"“”]+/gu, ' ').replace(/^\s*(?:(?:а|и|ну|так)\s+)+/u, '').replace(/\s+/gu, ' ').trim();
  const say = (en: string) => ({ said: `${en[0].toUpperCase()}${en.slice(1)}?`, things, does });
  let one = /^(кто|какой|какая|какое|какие) (?:у меня )?(?:мо[йяе]\p{L}* )?(?:сам\p{L}+ )?любим\p{L}+ (.+)$/u.exec(q);
  if (one) { const what = rest(one[2], life, 'in', things)?.replace(/^the /u, ''); return what ? say(`${one[1] === 'кто' ? 'who' : 'what'} is my favorite ${what}`) : null; }
  one = /^(?:о чем|про что) был\p{L}? (?:мо[йяеи] )?(.+)$/u.exec(q) ?? /^(?:о чем|про что) (?:мо[йяеи] )(.+)$/u.exec(q);
  if (one) { const what = rest(one[1], life, 'in', things)?.replace(/^(?:the|my) /u, ''); return what ? say(`what was my ${what} about`) : null; }
  const asks = ASKS.map(([is, en]) => ({ found: is.exec(q), en })).find(({ found }) => found);
  if (!asks?.found) return null;
  let left = q.slice(asks.found[0].length).trim();
  let time = '';
  const takeTime = () => { for (const [is, en] of TIMES) { const at = is.exec(left); if (at) { time = en; left = left.slice(at[0].length).trim(); } } };
  takeTime();
  // «когда было землетрясение»
  const was = /^был[аои]? (?!в |во |на |у |с |со )(.+)$/u.exec(left);
  if (was && asks.en === 'when') { const what = rest(was[1], life, 'in', things)?.replace(/^the /u, ''); return what ? say(`when was the ${what}`) : null; }
  const both = /^(?:мы с|я с|мы со|я со) (\p{L}+) /u.exec(left);
  let who = '';
  if (both) { const other = named(both[1], life); if (!other) return null; who = `${other} and I`; things.push(other); left = left.slice(both[0].length); } else if (/^(?:я|мы) /u.test(left)) { who = left.startsWith('я') ? 'I' : 'we'; left = left.slice(left.indexOf(' ') + 1); } else {
    const first = left.split(' ')[0];
    const name = VERBS.some(({ is }) => is.test(left)) ? null : named(first, life);
    if (name) { who = name === name.toLowerCase() ? `my ${name}` : name; things.push(name); left = left.slice(first.length).trim(); } else {
      const did = BEHIND.test(first) && left.includes(' ') && !/^\S+ (?:в|во|на|из|от|к|с|со|после|до|учить\p{L}*|\p{L}+ть) /u.test(`${left} `) ? VERBS.find(({ is }) => is.test(left)) : null;
      if (did) {
        const what = rest(left.slice(first.length), life, did.before, things);
        does = did.en;
        return what ? say(/^be /u.test(does) ? `${asks.en} was ${kin(what)} ${does.slice(3)}` : `${asks.en} did ${kin(what)} ${does}`) : null;
      }
      who = 'I';
    }
  }
  left = left.replace(/^(?:же|вообще|уже|снова|опять) /u, '');
  takeTime();
  const verb = VERBS.find(({ is }) => is.test(left));
  if (!verb) return null;
  left = left.slice(verb.is.exec(left)![0].length).trim();
  takeTime();
  // «заболела гриппом» is "have the flu", and «болела» alone is "sick"
  does = verb.en === 'have' && !left ? 'be sick' : verb.en;
  const what = rest(left, life, verb.before, things);
  if (what === null) return null;
  const said = `${does} ${does === 'meet' ? what.replace(/^with /u, '') : does === 'ride' ? what.replace(/^(?:in|with) /u, '') : what}`.trim();
  const plural = /^(?:we|.+ and I)$/u.test(who);
  const ask = asks.en === 'who with' ? 'who' : asks.en;
  const end = asks.en === 'who with' ? ' with' : '';
  if (/^be(?!\p{L})/u.test(said)) return say(`${ask} ${plural ? 'were' : 'was'} ${who}${time ? ` ${time}` : ''}${said.slice(2)}${end}`);
  return say(`${ask} did ${who}${time ? ` ${time}` : ''} ${said}${end}`);
}
