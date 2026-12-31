// "Where did I study?", "What university did I go to?", "What did I major in?", "When did I graduate?", "Do I have a PhD?", «Кто я по
// образованию?»: my own lines that say I entered, studied and finished. The word "university" is in many lines, most of them about somebody
// else's, a conference hall or a language course.
//
// In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { clip, dateOf, phrase, quoted, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';

type Level = 'school' | 'uni' | 'grad';
/** What it was about: "my thesis is about herring". */
const THESIS = "(?:dissertation|thesis|диссертаци\\p{L}+|диплом\\p{L}*|дисс?ер\\p{L}{0,3})";
const OF = new RegExp(`${THESIS}(?:,? (?:which|that|and it))? (?:is |was |will be )?(?:about|combin\\p{L}+|explor\\p{L}+|deals? with|devoted to|called|titled|deal\\p{L}+ with|про|о том|посвящен\\p{L}*|называ\\p{L}+|на тему)(?!\\p{L})|(?:topic|title|subject|тема) (?:of )?(?:my |моей |моего )?${THESIS}`, 'iu');
const OF_FIELD = new RegExp(`${THESIS} (?:in|on|по) (?!\\p{L}*day|time|the |my |a )\\p{L}{4,}`, 'iu');
type Study = { level: Level; does: 'start' | 'finish' | 'during'; /** the name of the place */ named: boolean; /** what I learned to be */ field: boolean; entry: Entry; said: string };

const UNI = "(?:universit(?:y|ies)|uni|college|institute|academy|bachelor'?s?|undergrad(?:uate)?|университет\\p{L}*|универ\\p{L}{0,2}|институт\\p{L}*|академи\\p{L}+|колледж\\p{L}*|вуз\\p{L}{0,2}|бакалавриат\\p{L}*)";
const GRAD = "(?:ph\\.?d|doctorate|doctoral|post-?grad\\p{L}*|grad(?:uate)? school|master'?s?|mba|dissertation|thesis|аспирантур\\p{L}*|магистратур\\p{L}*|диссертаци\\p{L}+)";
const SCHOOL = '(?:(?:high |secondary |middle |elementary |primary )?school|first grade|школ\\p{L}{1,2}|перв\\p{L}+ класс\\p{L}*)';
/** Schools and courses that aren't where one is schooled, and working at one. */
const COURSE = /(?<!\p{L})(?:(?:summer|winter|music|art|dance|driving|language|sunday|swimming|english|online|evening|sailing|riding|ski|cooking|летн\p{L}+|зимн\p{L}+|музыкальн\p{L}+|художественн\p{L}+|авто|онлайн-?|языков\p{L}+|вечерн\p{L}+)[ -]?(?:\p{L}+ )?(?:school|академи|школ)\p{L}*|(?:work|teach|taught|job|hired)\p{L}*|course\p{L}*|bootcamp|workshop|duolingo|курс\p{L}*|choir|хор)(?!\p{L})/iu;
const at = (words: string) => new RegExp(`(?<!\\p{L})${words}(?!\\p{L})`, 'iu');
const [IS_UNI, IS_GRAD, IS_SCHOOL] = [at(UNI), at(GRAD), at(SCHOOL)];
const I = "(?<!\\p{L})(?:i|we)(?:'ve| have| had| finally| just| also| officially)*";
const FINISHED = new RegExp(`${I} (?:graduated(?! student)|(?:finished|completed|got|received|earned|defended) (?:my |a |the |our )*(?:\\p{L}+ )?(?:${UNI}|${GRAD}|${SCHOOL}|degree|diploma|studies|(?:postgraduate|graduate) studies))(?!\\p{L})|(?<!\\p{L})(?:я |мы )?(?:закончил|окончил|получил|защитил)\\p{L}{0,2} (?:\\p{L}+ ){0,2}(?:${UNI}|${GRAD}|${SCHOOL}|диплом\\p{L}*|образовани\\p{L}+)(?!\\p{L})`, 'iu');
const STARTED = new RegExp(`${I} (?:entered|enrolled (?:in|at)|got into|was (?:admitted|accepted) (?:to|into|at|by)|started(?: at| in)?|began) (?:[^.;:!?]{0,50} )?(?:${UNI}|${GRAD}|${SCHOOL}|physics|medicine|law|economics|engineering|biology|chemistry|history|mathematics|philosophy)(?!\\p{L})|(?<!\\p{L})(?:я |мы )?(?:поступил|пош[её]л|пошла)\\p{L}{0,2} (?:[^.;:!?]{0,30} )?(?:в|на) (?:\\p{L}+ ){0,3}(?:${UNI}|${GRAD}|${SCHOOL}|факультет\\p{L}*)(?!\\p{L})`, 'iu');
const DURING = new RegExp(`${I} (?:studied|majored in|went to|did my|have an? (?:degree|diploma)|hold an?) (?:[^.;:!?]{0,50} )?(?:${UNI}|${GRAD}|degree|diploma)(?!\\p{L})|(?<!\\p{L})i(?:'m| am| was) (?:an? )?\\p{L}+(?: \\p{L}+)? by (?:degree|education|training|my first degree)(?!\\p{L})|(?<!\\p{L})i majored in|(?<!\\p{L})(?:я )?учил(?:ась|ся|ись) (?:в|на) (?:\\p{L}+ ){0,3}(?:${UNI}|${GRAD}|факультет\\p{L}*)|(?<!\\p{L})(?:я )?по образованию(?: я)? \\p{L}+`, 'iu');
/** "Master's in design at Oslo": a title of the years it took. */
const TITLED = new RegExp(`^(?:my )?${GRAD}(?: (?:studies|degree|program|programme))?(?: in | at |$)|^(?:my )?(?:bachelor'?s?|degree)(?: (?:studies|degree|program))? (?:in|at) `, 'iu');
/** "Bergen Harbor College", «Бергенский институт». */
const NAMED = /\p{Lu}[\p{L}'-]+ (?:(?:of|and|for|State|the|\p{Lu}[\p{L}'-]+) ){0,5}(?:University|Institute|Academy|College|Polytechnic)(?!\p{L})|(?<!\p{L})(?:University|Institute|Academy|College) of (?:the )?\p{Lu}|\p{Lu}[\p{L}-]+(?:ий|ая|ой|ую|ом|ый) (?:\p{L}+ ){0,3}(?:университет|институт|академи|колледж)|(?<!\p{L})\p{Lu}[\p{Lu}\p{Ll}]{0,3}(?:ГУ|ГТУ|НИУ|МИ)(?!\p{L})/u;
const FIELD = /(?<!\p{L})(?:as an? \p{L}{3,}|major(?:ed)? in|degree in|studies in|studied (?!at|in|for|all|with|hard)\p{L}{4,}|faculty of|by (?:degree|training|education)|enrolled in (?!an? |the |my )\p{Ll}|(?:ph\.?d|doctorate|master'?s|bachelor'?s|diploma) in|по образованию|по специальности|на \p{L}+(?:ого|его|а|я)(?= в )|факультет\p{L}*)(?!\p{L})/iu;
const OTHERS = /(?<!\p{L})(?:her|his|their|your|его|ее|её|их|твой|твою)(?!\p{L})/iu;

/** My lines about studying, each with what it says. */
function studies(life: LeadLife, hidden: ((entry: Entry) => boolean) | null): Study[] {
  const out: Study[] = [];
  for (const entry of life.found) {
    const note = entry.kind === 'my note' || entry.kind === 'Keep note';
    if ((!note && entry.kind !== 'diary' && !entry.kind.endsWith(' post') && entry.kind !== 'my words') || hidden?.(entry) || entry.day > life.today) continue;
    const text = entry.text.replace(/[’‘]/gu, "'");
    if (!IS_UNI.test(text) && !IS_GRAD.test(text) && !IS_SCHOOL.test(text) && !/major|degree|graduated|образовани|факультет/iu.test(text)) continue;
    const head = note ? headOf(text) : '';
    const titled = !!head && TITLED.test(head);
    const parts = [head, ...text.slice(head ? head.length + 2 : 0).split(/(?<=[.!?…;])\s+/u).slice(0, note ? 3 : 8)].filter(Boolean);
    const part = titled ? head : parts.find((one) => (FINISHED.test(one) || STARTED.test(one) || DURING.test(one)) && !COURSE.test(one) && !OTHERS.test(one) && !/\?$|(?<!\p{L})(?:if|would|want\p{L}*|going to|will|dream\p{L}*|never|didn't|хочу|если|бы|не)(?!\p{L})/iu.test(one));
    if (!part) continue;
    // a title that says it began or ended is said with what stands after it, which may have the name of the place
    const said = note && text.split(': ')[0].includes(part.split(': ')[0]) ? text : note && head ? `${head}: ${part}` : part;
    const level: Level = IS_GRAD.test(part) || (!IS_UNI.test(part) && !IS_SCHOOL.test(part) && IS_GRAD.test(text)) ? 'grad' : IS_UNI.test(part) || !IS_SCHOOL.test(part) ? 'uni' : 'school';
    out.push({ level, does: titled ? 'during' : FINISHED.test(part) ? 'finish' : STARTED.test(part) ? 'start' : 'during', named: NAMED.test(said), field: FIELD.test(said), entry, said });
  }
  // a note is of its day, and what I wrote years later stands behind it
  const of = ({ entry }: Study) => (entry.kind === 'my note' ? 0 : entry.kind === 'my words' ? 1 : 2);
  return out.sort((a, b) => of(a) - of(b) || (a.entry.day < b.entry.day ? -1 : 1));
}

const PLACE = '(?:university|uni|college|institute|academy)';
const HIGHER = "(?:ph\\.?d|doctorate|dissertation|thesis|master'?s?(?: degree)?|grad(?:uate)? school|post-?grad\\p{L}*(?: studies)?|mba)";
const TIME_OF = "(?: (?:from|at|in|my|the))*";
const RULES: [asks: 'where' | 'what' | 'has' | 'finish' | 'start', level: Level | null, is: string][] = [
  ['where', 'uni', `(?:what|which) ${PLACE}(?: did i| have i| was i| i)(?: go| study| attend| graduate| finish| enroll| studied| went| attended| finished| graduated)*(?: to| at| in| from)?`], ['where', 'uni', `where did i (?:study|go to ${PLACE}|graduate(?: from(?: ${PLACE})?)?|get my (?:degree|diploma|education|bachelor'?s?))`],
  ['where', 'uni', `(?:what|where) (?:is|was) my (?:alma mater|${PLACE})`], ['where', 'uni', `where (?:have i studied|was i studying)`], ['where', 'grad', `where did i (?:do|get|study for|write|defend) my ${HIGHER}`],
  ['where', 'school', '(?:what|which) (?:high |elementary )?school did i (?:go to|attend|finish|graduate from|study (?:at|in))'], ['where', 'school', 'where did i go to (?:high |elementary )?school'],
  ['what', 'uni', `what did i (?:study|major in|graduate (?:in|as)|specialize in)(?: (?:at|in) (?:the |my )?(?:${PLACE}|school))?`], ['what', 'uni', "what(?: is| was|'s) my (?:major|degree|education|diploma|specialty|field of study|profession by education)(?: in| about)?"], ['what', 'uni', '(?:what|which) (?:degrees?|education|diplomas?) (?:do|did) i (?:have|get|earn)'], ['what', 'uni', 'what am i by (?:education|training|degree)'],
  ['what', 'grad', `what (?:is|was) my ${HIGHER} in`], ['has', 'grad', `(?:do i have|did i (?:get|finish|do|defend)|have i got) (?:a |an |my )?${HIGHER}`], ['has', 'uni', '(?:do i have|did i get|have i got) (?:a |an |any )?(?:(?:college|university|higher) )?(?:degree|diploma|education|bachelor\'?s?(?: degree)?)'], ['has', 'uni', `did i (?:go to|finish|graduate from) ${PLACE}`],
  ['finish', 'grad', `(?:when|what year|in what year) did i (?:finish|get|complete|receive|defend)${TIME_OF} ${HIGHER}`], ['finish', 'school', '(?:when|what year|in what year) did i (?:finish|graduate(?: from)?|leave) (?:high )?school'], ['finish', 'uni', `(?:when|what year|in what year) did i (?:graduate|(?:finish|complete|graduate from|leave)${TIME_OF} (?:${PLACE}|studies|degree)|get my (?:degree|diploma|bachelor'?s?))`],
  ['start', 'grad', `(?:when|what year|in what year) did i (?:start|begin|enter|enroll in|get into)${TIME_OF} ${HIGHER}`], ['start', 'uni', `(?:when|what year|in what year) did i (?:start|begin|enter|enroll in|go to|get into)${TIME_OF} ${PLACE}`], ['start', 'school', '(?:when|what year|in what year) did i (?:start|begin|go to) (?:school|first grade)'],
];
const VUZ = '(?:университет|универ|институт|вуз|колледж|академи)\\p{L}*';
const ASPIR = '(?:аспирантур\\p{L}*|магистратур\\p{L}*|диссер\\p{L}*|phd|кандидатск\\p{L}+)';
const S = '(?:а|и|ась|ся|ил|ила)?';
const RULES_RU: typeof RULES = [
  ['where', 'uni', `(?:где|в каком городе) я учил(?:ась|ся)(?: (?:в|на) (?:${VUZ}))?`], ['where', 'uni', `(?:в каком|какой|какую|в какой|где) ${VUZ} я (?:учил(?:ась|ся)|за?кончил${S}|окончил${S}|закончил${S})`], ['where', 'uni', `где я (?:получил${S}|получал${S}) (?:высшее )?(?:образование|диплом)`], ['where', 'uni', 'какая (?:у меня|моя) альма[- ]матер'],
  ['where', 'grad', `где я (?:учил(?:ась|ся) в|закончил${S}|защитил${S}|писал${S}) ${ASPIR}`], ['where', 'school', `(?:в какой|какую|какой) школ\\p{L}+ я (?:учил(?:ась|ся)|закончил${S}|окончил${S})`], ['where', 'school', 'где я (?:ходил(?:а)? в школу|учил(?:ась|ся) в школе)'],
  ['what', 'uni', 'на кого я учил(?:ась|ся)'], ['what', 'uni', '(?:какое|что) у меня (?:за )?образование'], ['what', 'uni', 'кто я по образованию'], ['what', 'uni', `(?:какая|какой) у меня (?:специальность|диплом)(?: по диплому)?`], ['what', 'uni', `(?:что я изучал${S}|на каком факультете я учил(?:ась|ся))(?: в ${VUZ})?`],
  ['has', 'uni', '(?:есть ли у меня|у меня есть) (?:высшее образование|диплом|образование)'], ['has', 'grad', '(?:есть ли у меня|у меня есть) (?:ученая степень|учёная степень|phd|кандидатская(?: степень)?)'],
  ['finish', 'grad', `(?:когда|в каком году) я (?:закончил|окончил|защитил)${S} ${ASPIR}`], ['finish', 'school', `(?:когда|в каком году) я (?:закончил|окончил)${S} школу`], ['finish', 'uni', `(?:когда|в каком году) я (?:закончил|окончил)${S} (?:${VUZ}|учебу|учёбу|учиться)`], ['finish', 'uni', `(?:когда|в каком году) я (?:получил)${S} диплом`],
  ['start', 'grad', `(?:когда|в каком году) я поступил${S} в ${ASPIR}`], ['start', 'uni', `(?:когда|в каком году) я поступил${S}(?: учиться)?(?: в ${VUZ})?`], ['start', 'school', '(?:когда|в каком году) я (?:пошла|пошел|пошёл) в (?:школу|первый класс)'],
];
const ALL = [RULES, RULES_RU].map((rules) => rules.map(([asks, level, is]) => ({ asks, level, is: new RegExp(`^(?:(?:so|and|а|и|ну) )?${is}$`, 'iu') })));

/** "What was my dissertation about?": the sentence that says it. */
const ABOUT = /^(?:(?:so|and|а|и|ну) )?(?:what (?:is|was|did i write) my (?:dissertation|thesis|diploma(?: work)?) (?:about|on)(?: about)?|what did i write my (?:dissertation|thesis) (?:about|on)|what (?:is|was) the (?:topic|title|subject) of my (?:dissertation|thesis)|(?:о ч[её]м|про что) (?:была |была? )?(?:у меня )?моя? (?:диссертация|диплом|дисс?ер)(?: была?)?|(?:какая|какой) (?:была )?тема (?:у )?(?:моей|моего) (?:диссертации|диплома))$/iu;
export function byStudies(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  if (ABOUT.test(q)) {
    const hide = careHidden(marks, question, life.today);
    const own = life.found.filter((entry) => (entry.kind === 'my note' || entry.kind === 'Keep note' || entry.kind === 'diary' || entry.kind.endsWith(' post')) && entry.day <= life.today && !hide?.(entry));
    for (const says of [OF, OF_FIELD]) for (const entry of own) {
      const part = entry.text.split(/(?<=[.!?…\n]) ?|: /u).find((one) => says.test(one) && !OTHERS.test(one) && !/\?\s*$/u.test(one));
      if (part) return { kind: 'answer', from: 'note', say: phrase({ ...entry, text: part }, russian), lines: [entry], rest: [], sure: true, ruled: true };
    }
    return null;
  }
  const asked = ALL[russian ? 1 : 0].find(({ is }) => is.test(q));
  if (!asked) return null;
  const all = studies(life, careHidden(marks, question, life.today));
  if (!all.length) return null;
  const { asks, level } = asked;
  const of = (...levels: Level[]) => all.filter((one) => levels.includes(one.level));
  const first = (list: Study[], ...order: Study['does'][]) => order.map((does) => list.find((one) => one.does === does)).find(Boolean);
  const say = (one: Study) => {
    const words = clip(one.said, 42).replace(/[:.]+$/u, '');
    const day = dateOf(one.entry.day, russian);
    return russian ? `${day}, мои слова: ${quoted(words, true)}` : `${one.entry.day.length === 10 ? 'On' : 'In'} ${day} I wrote: ${words}`;
  };
  const told = (list: (Study | undefined)[]): Reply | null => {
    const its = [...new Set(list.filter((one): one is Study => !!one))];
    if (!its.length) return null;
    const others = all.filter((one) => !its.includes(one) && one.entry.kind === 'my note').map(({ entry }) => entry);
    return { kind: 'answer', from: 'note', say: `${its.map(say).join(russian ? '. ' : '. ')}`, lines: [...its.map(({ entry }) => entry), ...others].slice(0, 3), rest: others.slice(3), sure: true, ruled: true };
  };
  const unknown = (en: string, russian_: string): Reply => ({ kind: 'unknown', why: russian ? russian_ : en, rest: all.slice(0, 3).map(({ entry }) => entry), sure: true, settled: true });
  if (asks === 'where') {
    const named = (list: Study[]) => list.filter((one) => one.named);
    if (level === 'school') return told([first(of('school').filter(({ said }) => /(?:School|школ\p{L}*) (?:No\.?|№|#)? ?\d|\p{Lu}[\p{L}'-]+ (?:High )?School/u.test(said)), 'finish', 'during', 'start')]) ?? (russian || !/^where/iu.test(q) ? unknown('Nothing here names my school.', 'Название школы здесь не написано.') : told([first(named(of('uni')), 'finish', 'during', 'start')]));
    if (level === 'uni') return told([first(named(of('uni')), 'finish', 'during', 'start') ?? first(named(all), 'finish', 'during', 'start')]);
    // the sentence of a line about it that has the name of the place
    for (const one of of('grad')) { const its = one.entry.text.split(/(?<=[.!?…;])\s+/u).find((part) => NAMED.test(part)); if (its) return told([{ ...one, said: its }]); }
    return null;
  }
  if (asks === 'what') return told([first(of('uni').filter((one) => one.field), 'finish', 'during', 'start'), first(of('grad').filter((one) => one.field), 'during', 'finish', 'start')]);
  // the years of a doctorate say how it ended, and a day of its end only that one
  if (asks === 'has') return told([level === 'grad' ? first(of('grad'), 'during', 'finish') : first(of('uni'), 'finish', 'during')]);
  return told([first(of(level as Level).filter(({ entry }) => entry.kind === 'my note' || entry.kind === 'diary'), asks as 'finish') ?? (level === 'grad' ? all.find((one) => one.level === 'grad' && one.does === 'during' && one.entry.kind === 'my note') : undefined)]);
}
