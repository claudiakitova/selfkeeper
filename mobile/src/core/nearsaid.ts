// What Ask says when it has no answer. "Nothing here says so" can stand over the very line that says it, and "This comes closest" alone over a
// line about something else. So over lines that are shown stand words that are true both ways: that Ask isn't sure, that these come closest,
// and that the answer may not be in them.
//
// Where nothing is shown, a search that missed a line would tell a fact with "Nothing here says so": that Grandma didn't pass away, that I have no
// allergy. It says what is true of a search, that it couldn't find it, and what to try next (notFound).
//
// The rules go on giving their reason (`why`), for other rules read it. Here, and nowhere else, it becomes what is read on the page.
//
// Phone-only.

/** The heading over them, in the language of the question. */
const UNSURE = { en: 'I’m not sure', ru: 'Точно сказать не могу' };
/** The words right over the closest lines: how many there are, one or more. */
const CLOSEST = { en: { one: 'This line comes closest', more: 'These lines come closest' }, ru: { one: 'Эта строка ближе всего', more: 'Эти строки ближе всего' } };
/** What follows them under "I'm not sure", for a line that comes close reads as an answer. */
const MAY_NOT = { en: { one: 'The answer may not be in it', more: 'The answer may not be in them' }, ru: { one: 'Ответа в ней может не быть', more: 'Ответа в них может не быть' } };
export const closest = (shown: number, russian: boolean): string => CLOSEST[russian ? 'ru' : 'en'][shown === 1 ? 'one' : 'more'];

/** Reasons that only say no, whole. One that says more stays as it is: that it hasn't happened yet, that a choice is mine, whose messages aren't
 * here, when somebody I ask about wrote last, that an address is from before I moved. */
const ONLY_NO = [
  /^Nothing here says (?!my address since)[^.]+\.$/u,
  /^Nothing here from .+ says so\.$/u,
  /^Nothing (?:I wrote to .+|.+ wrote to me|.+ and I wrote) says that\.$/u,
  /^(?:Прямо об этом здесь|Здесь об этом ничего|Здесь нигде об этом|О таком у меня здесь ничего) не сказано\.$/u,
  /^(?:За|До|После) .+ здесь об этом ничего нет\.$/u,
  /^(?:В моих сообщениях|В сообщениях от .+|В нашей переписке|.+: в сообщениях) этого нет(?: \(.+\))?\.$/u,
  /^Здесь (?:нигде )?не сказано, [^.]+\.$|^[^.]+ здесь (?:ничего |нигде )?не сказано\.$/u,
  /^(?:Возраст|Рост|О знакомстве|[^.]+: возраст)[^.]* здесь (?:ничего )?не записано?\.$/u,
];
/** A no, and then what the lines are, or when we wrote first: "These are the messages of that day." That stands over them. */
const WHAT_THEY_ARE = /^(?:Nothing here says .+|Прямо об этом здесь не сказано|О знакомстве здесь ничего не записано)\. ((?:These are|Вот|Our first message|Первое сообщение)[^.]+)\.$/u;

/** Whether a reason only says that nothing says it: then any line that comes close may stand under it. */
export const onlySaysNo = (why: string): boolean => ONLY_NO.some((one) => one.test(why));

/** What stands over lines that are shown, in place of the reason; null where the reason itself has to be told. */
export function overLines(why: string, shown: number, russian: boolean): string | null {
  if (!shown) return null;
  return WHAT_THEY_ARE.exec(why)?.[1] ?? (onlySaysNo(why) ? `${closest(shown, russian)}. ${MAY_NOT[russian ? 'ru' : 'en'][shown === 1 ? 'one' : 'more']}` : null);
}

/** The heading over the closest lines; null where the reason is told, or what the lines are, for then Ask is sure of what it says. */
export const unsure = (why: string, shown: number, russian: boolean): string | null => (shown && onlySaysNo(why) ? UNSURE[russian ? 'ru' : 'en'] : null);

/** All that stands over the lines, for a screen reader. */
export function saidOver(why: string, shown: number, russian: boolean): string | null {
  const over = overLines(why, shown, russian);
  return over && [unsure(why, shown, russian), over].filter(Boolean).map((one) => `${one}.`).join(' ');
}

// ---------- where nothing is shown ----------

type Said = { title: string; line: string };
const NOT_FOUND = { en: 'I couldn’t find it here', ru: 'Здесь этого не нашлось' };
const TRY = { en: 'Try other words: a name, a place or a year', ru: 'Можно спросить другими словами: имя, место или год' };

/** "Nothing here says who “she” is. With a name there may be an answer, like “When did Leo and I meet?”" */
const WHO_IS = /^Nothing here says who “([^”]+)” is\.(?: With a name there may be an answer(, like “.+”)?\.?)?$/u;
const WHO_IS_RU = /^Здесь не видно, кто «[^»]+»\./u;
/** That somebody passed away, and the day of our last message or the newest line, which stays. */
const PASSED = /^Nothing here says that .+ passed away\.(?: (.+))?$/u;
const PASSED_RU = /^(?:Здесь нигде не сказано, что .+ больше нет|[^:]+: о смерти здесь нигде не сказано)\.(?: (.+))?$/u;
/** A question for the day of it, and not whether somebody is alive. */
const WHAT_DAY = /(?<!\p{L})(?:when|what (?:day|date|year|month)|which (?:day|date|year|month)|the (?:day|date|year)|how long ago|когда|как(?:ой|ого|ом) (?:день|год\p{L}*|числ\p{L}*|месяц\p{L}*)|дат[ауеы]|сколько лет назад)(?!\p{L})/iu;
const THAT_DAY = { en: 'I couldn’t find that day here', ru: 'Здесь не нашлось, когда это было' };
/** What a miss would say about my health. */
const HEALTH: [why: RegExp, en: Said, russian: Said][] = [
  [/^(?:Nothing here says I have an allergy|Об аллергии здесь ничего не сказано)\.$/u, { title: 'I couldn’t find an allergy here', line: 'That doesn’t mean I have none' }, { title: 'Здесь не нашлось ничего про аллергию', line: 'Это не значит, что её нет' }],
  [/^(?:My own lines tell of no surgery of mine|В моих записях нет моей операции)\.$/u, { title: 'I couldn’t find a surgery here', line: 'That doesn’t mean I had none' }, { title: 'Здесь не нашлось ничего про операцию', line: 'Это не значит, что её не было' }],
];

/** The heading and the line under it where Ask has no answer and shows no line for one; null for a reason that says more than a no, which is told
 * as it is under "I don't know yet": it hasn't happened yet, it is mine to decide, somebody's messages aren't here. */
export function notFound(why: string, russian: boolean, question = ''): Said | null {
  const lang = russian ? 'ru' : 'en';
  const health = HEALTH.find(([one]) => one.test(why));
  if (health) return health[russian ? 2 : 1];
  const who = WHO_IS.exec(why);
  if (who) return { title: `It isn’t clear who “${who[1]}” ${who[1] === 'we' ? 'are' : 'is'}`, line: `Try it with the name${who[2] ?? ''}` };
  if (WHO_IS_RU.test(why)) return { title: 'Непонятно, о ком или о чём речь', line: 'Можно спросить с именем или названием' };
  const passed = PASSED.exec(why) ?? PASSED_RU.exec(why);
  if (passed) return { title: (WHAT_DAY.test(question) ? THAT_DAY : NOT_FOUND)[lang], line: passed[1]?.replace(/(?<!…)\.$/u, '') ?? TRY[lang] };
  return onlySaysNo(why) ? { title: NOT_FOUND[lang], line: TRY[lang] } : null;
}

/** All of it for a screen reader, or the reason alone where that is told. */
export function saidWithout(why: string, russian: boolean, question = ''): string {
  const none = notFound(why, russian, question);
  return none ? `${none.title}. ${none.line}${/[.!?…”»]$/u.test(none.line) ? '' : '.'}` : why;
}
