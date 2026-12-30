// "Do I still play the cello?", "When did I start pottery?", "How is the garden going?", «Когда я начала играть на виолончели?»: a thing
// that comes back in my own lines, told by the first of them, the latest, and how long it has been. The search knew the lines and said
// "Nothing here says so", because none of them has the word "start" or "still" in it. What is said is only what a line says: the first
// one I wrote is no first day, unless it says so itself.
//
// And places my phone noted that I was at ("Have I been to Belém Tower?"), by their names.
//
// In English and Russian. Phone-only.

import { kindsOf } from './kinds.ts';
import { NOT_DONE } from './mydoing.ts';
import { placeAsked, quote, sameName, tellable, tidy } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { sameTitle } from './bytitle.ts';
import { joined, monthTitle, when } from './dates.ts';
import { kinOf } from './kin.ts';
import { MEANING, phrase, type LeadLife, type Reply } from './lead.ts';
import { howLong } from './since.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const DO = '(?:play(?:ing)?|do(?:ing)?|learn(?:ing)?|practic(?:e|ing)|practis(?:e|ing)|stud(?:y|ying)|tak(?:e|ing)|go(?:ing)? to|go(?:ing)?|attend(?:ing)?|mak(?:e|ing)|bak(?:e|ing)|cook(?:ing)?|grow(?:ing)?|writ(?:e|ing)|draw(?:ing)?|paint(?:ing)?|sew(?:ing)?|knit(?:ting)?|collect(?:ing)?|hav(?:e|ing)|us(?:e|ing)|rid(?:e|ing)|run(?:ning)?|work(?:ing)? on)';
const THE = '(?:(?:the|my|a|an|our|some|any|this|that) )?';
const X = '(?<x>\\p{L}[\\p{L}\\p{N}\' -]*?)';
const NOW = '(?: (?:now|still|these days|any ?more|lately|again|so far|already))*';
type Asks = 'start' | 'got' | 'still' | 'last' | 'going' | 'long';
const EN: [Asks, RegExp][] = [
  ['start', re(`(?:when|what (?:year|month|day)|how long ago) did i (?:first )?(?:start|begin|take up|get into|pick up|try)(?: (?:to )?${DO})? ${THE}${X}(?: (?:lessons|classes))?`)],
  ['got', re(`(?:when|what (?:year|month|day)|how long ago) did i (?:first )?(?:get|buy|rent|adopt) ${THE}${X}`)], ['start', re(`when did (?:my|the) ${X} (?:start|begin)`)], ['start', re(`(?:when (?:was|is) )?(?:the |my )?first (?:time )?(?:i (?:ever )?)?(?:played|did|tried|went to|baked|made) ${THE}${X}`)],
  ['still', re(`(?:do|am) i (?:still )(?:${DO} )?${THE}${X}${NOW}`)], ['still', re(`have i (?:stopped|quit|given up|finished)(?: ${DO})? ${THE}${X}`)], ['still', re(`did i (?:stop|quit|give up|finish)(?: ${DO})? ${THE}${X}`)],
  ['start', re(`when did i (?:first )?(?:play|learn|practice|study) ${THE}${X}`)], ['last', re(`(?:when (?:did i last|was the last time i|did i)|(?:the )?last time i) (?:${DO}|played|did|went to|baked|made|had|practiced|used|saw|touched) ${THE}${X}(?: last)?`)],
  ['going', re(`how(?:'s| is| are)(?: (?:it|things) going with)? ${THE}${X}(?: (?:going|doing|coming along|coming|getting on|go))?${NOW}`)], ['going', re(`(?:how far|where) am i with ${THE}${X}`)],
  ['long', re(`how long (?:has|have) ${THE}${X} been (?:gone|missing|away|lost|broken|here|with me|around|in my life)`)], ['long', re(`how long (?:have i|did i)(?: been)? (?:${DO} )?${THE}${X}${NOW}`)], ['long', re(`since when (?:do|have|did|am) i (?:been )?(?:${DO} )?${THE}${X}`)],
];
const DO_RU = '(?:игра\\p{L}+(?: на)?|занима\\p{L}+|учи\\p{L}+(?: играть)?(?: на)?|ходи\\p{L}*(?: на| в| к)?|хожу(?: на| в| к)?|дела\\p{L}+|пек\\p{L}*|печ\\p{L}+|рис\\p{L}+|лепи\\p{L}+|вяза\\p{L}+|шить|шью)';
const X_RU = '(?<x>\\p{L}[\\p{L}\\p{N} -]*?)';
const RU: [Asks, RegExp][] = [
  ['start', re(`(?:когда|как давно|в каком (?:году|месяце)) я (?:впервые )?(?:начал[аи]?|стал[аи]?|взял(?:ась|ся|ись) за|увлекл(?:ась|ся|ись)|попробовал[аи]?)(?: ${DO_RU})? ${X_RU}`)], ['start', re(`когда (?:у меня |у нас )?(?:начал(?:ась|ся|ись|ось)|появил(?:ась|ся|ись|ось)) (?:моя |мой |мои )?${X_RU}`)],
  ['got', re(`когда (?:я |мы |у нас |у меня )?(?:завел|взял|купил|приютил|подобрал|приобрел)[аи]? (?:себе |нашу |нашего |мою |моего |свою |своего )?${X_RU}`)], ['still', re(`${X_RU} ли я(?: (?:сейчас|еще|до сих пор|все еще|теперь))+`)], ['still', re(`${DO_RU} ли я (?:сейчас |еще |до сих пор |все еще )*${X_RU}`)],
  ['still', re(`(?:я )?(?:все )?(?:еще|до сих пор) (?:я )?(?:${DO_RU} )?${X_RU}`)], ['still', re(`я (?:бросил[аи]?|забросил[аи]?) (?:${DO_RU} )?${X_RU}`)],
  ['last', re(`когда (?:я )?(?:в )?последний раз (?:я )?(?:${DO_RU}|был[аи]? (?:на|в|у)) ${X_RU}`)], ['last', re(`когда я ${DO_RU} ${X_RU}`)],
  ['long', re(`(?:сколько|как долго|как давно) (?:лет |времени |уже )?я (?:уже )?${DO_RU} ${X_RU}`)],
  ['going', re(`как (?:там |идет |идут |дела с |обстоят дела с |продвигается )?(?:моя |мой |мо[ией] )?${X_RU}`)],
];
/** No thing that comes back: a time, a mood, a person, my work, or what has answers of its own. */
const OWN_ANSWERS = /^(?:it|this|that|them|him|her|me|you|life|work(?:ing)?|job|day|days|week|month|year|today|time|sleep(?:ing)?|steps?|mood|health|weather|data|app|selfkeeper|love|money|family|friends?|kids|phone|messages?|photos?|music|books?|living.*|dating.*|talking.*|writing to.*|writing with.*|everyone.*|.* with \p{L}+|жизнь|день|дни|неделя|месяц|год|работа\p{L}*|дела|сон|сплю|спать|шаги|настроение|здоровье|погода|данные|приложение|семья|друзья|деньги|жить.*|писать.*|общаться.*|встречаться.*|дружить.*)$/u;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar']);
/** The line says itself that it began then. */
const BEGAN = /(?:^|[.!?] |: )(?:i |we |я |мы )?(?:started|starting|began|signed up|took up|начал\p{L}*|записал(?:ась|ся|ись) на)(?!\p{L})/iu;

const LEARNED = /(?<!\p{L})(?:learn(?:ed|ing)? (?:how )?to|научил(?:ась|ся|ись)) /u;
const OF_LEARNING = /(?<!\p{L})(?:learn\p{L}*|lessons?|class(?:es)?|course|school|licen[cs]e|taught|first (?:time|try|ride)|учи\p{L}+|науч\p{L}+|урок\p{L}*|курс\p{L}*|заняти\p{L}+|перв\p{L}+ раз|впервые|прав[аао]? получ\p{L}+|получил\p{L}* прав\p{L})(?!\p{L})/iu;

const VISIT = /^(?:when|what (?:year|month|day)) (?:did i|was the last time i|did i last|did i first) (?:go|went|been|visit)(?: to)?(?!\p{L})/u;
/** "Dentist tomorrow, scared" is no visit yet. */
export const AHEAD = /(?<!\p{L})(?:tomorrow|tonight|next (?:week|month|year|time|\p{L}+day)|soon|cancel\p{L}*|postpone\p{L}*|завтра|послезавтра|скоро|на следующ\p{L}+|отмен\p{L}*|перен[её]с\p{L}*)(?!\p{L})/iu;
export const ENDED = /(?<!\p{L})(?:died|dead|passed away|put (?:him|her|it) (?:down|to sleep)|funeral|без него|умер\p{L}*|не стало|похорон\p{L}*|усыпил\p{L}*)(?!\p{L})/iu;

/** One line a day, the oldest first. */
function daysOf(life: LeadLife, hide: ((entry: Entry) => boolean) | null, says: (text: string) => boolean): Entry[] {
  const out = new Map<string, Entry>();
  for (const entry of life.found) {
    if (OWN.has(entry.kind) && entry.day.length === 10 && entry.day <= life.today && !out.has(entry.day) && says(entry.text) && !hide?.(entry) && tellable(life, entry.text)) out.set(entry.day, entry);
  }
  return [...out.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}
/** What I do, in the forms a line of mine has it. */
const VERBS = [
  'draw draws drew drawn drawing рисую рисовала рисовал рисовать', 'paint paints painted painting', 'run runs ran running бегаю бегала бегал бегать пробежала пробежал', 'swim swims swam swimming плаваю плавала плавал плавать',
  'sing sings sang singing пою пела пел петь', 'dance danced dancing танцую танцевала танцевал танцевать', 'cook cooks cooked cooking готовлю готовила готовил готовить', 'bake bakes baked baking пеку пекла пёк печь испекла',
  'knit knits knitted knitting вяжу вязала вязал вязать', 'sew sews sewed sewing шью шила шил шить', 'climb climbed climbing bouldering', 'cycle cycled cycling',
  'ski skied skiing', 'surf surfed surfing', 'hike hiked hiking', 'meditate meditated meditating',
  'garden gardened gardening', 'fish fished fishing', 'smoke smoked smoking курю курила курил курить', 'box boxed boxing',
  'sail sailed sailing',
].map((line) => line.split(' '));

/** The lines of my own with every word of the thing in them, the oldest first, one a day. */
function linesOf(x: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null): Entry[] {
  const its = [...new Set(words(x))];
  // "learn to drive" isn't told by a file on Google Drive
  const says = (text: string): string => (its.includes('driv') || its.includes('drive') ? text.replace(/(?:google|hard|flash|thumb|usb|external) drives?|drive\.google/giu, ' ') : text);
  const like = its.length === 1 ? VERBS.find((one) => one.includes(x)) : undefined; // "Do I still draw?", and a line that says "drew"
  const does = like && new RegExp(`(?<!\\p{L})(?:${like.join('|')})(?!\\p{L})`, 'iu');
  if (does) return daysOf(life, hide, (text) => does.test(text) && !/^(?:On my list|A wish|A worry)/u.test(text));
  if (!its.length || its.length > 4) return [];
  // «хлеб» is in "Baking bread" too
  const forms = its.map((stem) => [stem, ...[...(MEANING.get(stem) ?? [])].filter((one) => ru.isCyrillic(one) !== ru.isCyrillic(stem))].map((one) => ({ stem: one, start: one.slice(0, Math.max(3, one.length - 2)).toLowerCase() })));
  const out = new Map<string, Entry>();
  for (const entry of life.found) {
    if (!OWN.has(entry.kind) || entry.day.length !== 10 || entry.day > life.today || out.has(entry.day)) continue;
    const low = says(entry.text).toLowerCase();
    if (!forms.every((ways) => ways.some(({ start }) => low.includes(start)))) continue; // the words of a line are worked out only when they may be there
    const said = new Set(words(says(entry.text)));
    if (!forms.every((ways) => ways.some(({ stem }) => said.has(stem))) || hide?.(entry) || !tellable(life, entry.text)) continue;
    out.set(entry.day, entry);
    // a class every Monday: its last evening until today is a line of its own
    const until = entry.days?.filter((day) => day <= life.today).sort().at(-1);
    if (until && until > entry.day && !out.has(until)) out.set(until, { ...entry, day: until });
  }
  return [...out.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}

export function aboutThread(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  let asks: Asks | null = null;
  let x = '';
  for (const [kind, one] of russian ? RU : EN) {
    const found = one.exec(q)?.groups?.x;
    if (found) { [asks, x] = [kind, found]; break; }
  }
  if (!asks || OWN_ANSWERS.test(x) || (asks === 'going' && /^(?:я |зовут|звать|звали|назва|называ)/u.test(x)) || kinOf(x) !== null || x.split(' ').some((word) => kinOf(word) !== null)) return null;
  if (/\d/u.test(x) || life.people.some(({ name, group }) => !group && x.split(' ').some((word) => sameName(name, word)))) return null;
  if (asks === 'got' && /^\p{L}{3,}ed$/u.test(x)) return null; // "when did I get fired" is no thing I got
  if (placeAsked(x).known.length) return null; // a town is told by my trips and homes
  // "working out" is no work, and when I went somewhere is told by the visit itself (lasttime.ts)
  if (/ (?:out|up|off|down|over|in|on)$/u.test(x) || (VISIT.test(q) && asks !== 'last')) return null;
  const all = linesOf(x, life, careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null);
  // "when did I learn to juggle": a line about learning it, for doing it once says nothing of that
  const every = LEARNED.test(q) ? all.filter(({ text }) => OF_LEARNING.test(text)) : all;
  // "Leo went to the dentist" is no visit of mine, and neither is one I only worry about
  const others = life.people.map(({ name }) => name.split(' ')[0].toLowerCase());
  const visit = VISIT.test(q);
  const lines = !visit ? every : every.filter(({ text }) => { const [start] = text.toLowerCase().split(/[^\p{L}]+/u); return !others.includes(start) && kinOf(start) === null && !/^(?:On my list|A wish|A worry)/u.test(text) && !NOT_DONE.test(text) && !AHEAD.test(text); });
  if (!lines.length) return null;
  // who or what is gone is told with more care
  const its = words(x);
  if (life.found.some(({ kind, text }) => OWN.has(kind) && ENDED.test(text) && its.every((stem) => words(text).includes(stem)))) return null;
  const [first, last] = [lines[0], lines[lines.length - 1]];
  const on = (entry: Entry) => (russian ? ru.date(when(entry.day)) : when(entry.day));
  const said = (entry: Entry) => quote(entry.text, russian);
  const ago = (entry: Entry) => howLong(entry.day, life.today, null, russian);
  const one = lines.length === 1;
  const begins = BEGAN.test(first.text);
  const old = first.day.slice(0, 7) !== life.today.slice(0, 7);
  if (visit) return { kind: 'answer', say: phrase(last, russian), from: last.kind === 'calendar' ? 'calendar' : 'mine', lines: [...lines].reverse().slice(1, 4), rest: [...lines].reverse().slice(4), sure: true };
  const opening = russian
    ? `${begins ? 'Началось' : 'Первая запись об этом'}: ${on(first)}${old ? `, ${ago(first)} назад` : ''}. ${said(first)}`
    : `${begins ? 'It began' : 'The first I wrote about it is from'} ${begins ? `on ${on(first)}` : on(first)}${old ? `, ${ago(first)} ago` : ''}: ${said(first)}`;
  const latest = russian ? `${one ? 'Единственная запись об этом' : 'Последняя запись об этом'}: ${on(last)}. ${said(last)}` : `${one ? 'The only line of mine about it is' : 'The last I wrote about it is'} from ${on(last)}: ${said(last)}`;
  const many = lines.length > 2 ? (russian ? ` Всего записей об этом: ${lines.length}, первая ${ru.date(when(first.day))}.` : ` I wrote about it on ${lines.length} days since ${when(first.day)}.`) : '';
  const got = russian ? `${ru.date(when(first.day))}${old ? `, ${ago(first)} назад` : ''}: ${said(first)}` : `On ${on(first)}${old ? `, ${ago(first)} ago` : ''}, I wrote: ${said(first)}`;
  const say = asks === 'got' ? got : asks === 'start' || asks === 'long'
    ? `${opening}${one ? '' : ` ${latest}`}`
    : asks === 'going' ? `${latest}${one ? '' : ` ${opening}`}` : `${latest}${many}`;
  const shown = [...lines].reverse();
  return { kind: 'answer', say, from: last.kind === 'calendar' ? 'calendar' : last.kind === 'my note' || last.kind === 'Keep note' ? 'note' : last.kind === 'diary' ? 'diary' : last.kind.endsWith('post') ? 'post' : 'mine', lines: shown.filter((entry) => !say.includes(quote(entry.text, russian))).slice(0, 3), rest: shown.slice(3), sure: true, day: (asks === 'start' || asks === 'long' || asks === 'got' ? first : last).day };
}

const SPOT = [
  re(`(?:have|had|did|was|were) (?:i|we) (?:ever )?(?:been (?:to|at|in)|gone to|go to|visit(?:ed)?|at|to|in|see|seen) ${THE}${X}`), re(`(?:when|what (?:year|month)|how many times|how often) (?:was|were|did|have) (?:i|we) (?:last |first |ever )?(?:been (?:to|at|in)|gone to|go to|visit(?:ed)?|at|in|see) ${THE}${X}(?: last)?`),
];
const SPOT_RU = [re(`(?:(?:когда|сколько раз) )?(?:я |мы )?(?:был[аи]?|ходил[аи]?|ездил[аи]?|посещал[аи]?|посетил[аи]?)(?: ли)?(?: я| мы)? (?:в|на|у) ${X_RU}`)];

/** A place by its name in my location history or on my phone's list: "Galata Tower", "LX Factory". */
export function aboutSpot(question: string, life: LeadLife, marks: Marks): Reply | null {
  if (!life.months) return null;
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const x = (russian ? SPOT_RU : SPOT).map((one) => one.exec(q)?.groups?.x).find(Boolean) ?? (q.split(' ').length < 5 ? q : '');
  if (x.length < 4) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const months: { month: string; name: string; times: number }[] = [];
  for (const [month, { visited }] of life.months) {
    if (month > life.today.slice(0, 7)) continue;
    const one = visited.find(([name]) => sameTitle(x, name));
    if (one) months.push({ month, name: one[0], times: one[1] });
  }
  const lines = life.found.filter((entry) => entry.kind === 'location history' && months.some(({ month }) => entry.day.slice(0, 7) === month) && !hide?.(entry));
  const seen = months.filter(({ month }) => lines.some((entry) => entry.day.slice(0, 7) === month)).sort((a, b) => (a.month < b.month ? -1 : 1));
  if (!seen.length) return null;
  const { name } = seen[0];
  const times = seen.reduce((sum, one) => sum + one.times, 0);
  const list = seen.slice(-4).map(({ month }) => (russian ? ru.monthLabel(Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1) : monthTitle(month)));
  const say = russian
    ? `В моей истории мест: ${name}, ${ru.inWords(list)}${times > seen.length ? `, посещений: ${times}` : ''}.`
    : `My location history has ${name} in ${joined(list)}${times > seen.length ? `, ${times} visits altogether` : ''}.`;
  const shown = [...lines].reverse();
  return { kind: 'answer', say, from: 'trips', lines: shown.slice(0, 3), rest: shown.slice(3), sure: true };
}
