// What stands over the closest lines when Ask has no answer. "Nothing here says so" can stand over the very line that says it, and "This comes
// closest" alone over a line about something else. So over lines that are shown stand two sentences that are true both ways: that Ask
// isn't sure, and that these come closest. That nothing here says it is said only where nothing is shown.
//
// The rules go on giving their reason (`why`), for other rules read it. Here, and nowhere else, it becomes what is read on the page.
//
// Phone-only.

/** The heading over them, in the language of the question. */
const UNSURE = { en: 'I’m not sure', ru: 'Точно сказать не могу' };
/** The words right over the closest lines: how many there are, one or more. */
const CLOSEST = { en: { one: 'This comes closest', more: 'These come closest' }, ru: { one: 'Вот что ближе всего', more: 'Вот что ближе всего' } };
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
  /^(?:Возраст|О знакомстве|[^.]+: возраст)[^.]* здесь (?:ничего )?не записано?\.$/u,
];
/** A no, and then what the lines are, or when we wrote first: "These are the messages of that day." That stands over them. */
const WHAT_THEY_ARE = /^(?:Nothing here says .+|Прямо об этом здесь не сказано|О знакомстве здесь ничего не записано)\. ((?:These are|Вот|Our first message|Первое сообщение)[^.]+)\.$/u;

/** Whether a reason only says that nothing says it: then any line that comes close may stand under it. */
export const onlySaysNo = (why: string): boolean => ONLY_NO.some((one) => one.test(why));

/** What stands over lines that are shown, in place of the reason; null where the reason itself has to be told. */
export function overLines(why: string, shown: number, russian: boolean): string | null {
  if (!shown) return null;
  return WHAT_THEY_ARE.exec(why)?.[1] ?? (onlySaysNo(why) ? closest(shown, russian) : null);
}

/** The heading over the closest lines; null where the reason is told, or what the lines are, for then Ask is sure of what it says. */
export const unsure = (why: string, shown: number, russian: boolean): string | null => (shown && onlySaysNo(why) ? UNSURE[russian ? 'ru' : 'en'] : null);

/** All that stands over the lines, for a screen reader. */
export function saidOver(why: string, shown: number, russian: boolean): string | null {
  const over = overLines(why, shown, russian);
  return over && [unsure(why, shown, russian), over].filter(Boolean).map((one) => `${one}.`).join(' ');
}

/** The reason where nothing is shown: "not outright" speaks of a line that isn't there. */
export const withoutLines = (why: string): string => why.replace(/^Nothing here says so outright\.$/u, 'Nothing here says so.').replace(/^Прямо об этом здесь не сказано\.$/u, 'Здесь об этом ничего не сказано.');
