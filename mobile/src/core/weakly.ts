// "Worst week of 2025" was answered with "Two weeks in Japan", "Do I still read?" with "The door is still green": the line shares only a
// word with the question that says nothing about it. Such a line is no answer: what is asked about has to be in it, or in what stands
// under it. What is counted, and what a rule of its own found, isn't looked at here.
//
// Phone-only.

import { words, type Entry } from './ask.ts';
import type { From, Reply } from './lead.ts';

const list = (text: string) => new Set(text.split(/\s+/u).filter(Boolean).flatMap((word) => words(word)));
/** Words that are in every second line, and say nothing of what is asked. */
export const SAYS_NOTHING = list(`better best worse worst good bad badly well fine okay nice great amazing awful hard easy still right like just really even ever again always never already
  week weeks weekend day days month months year years time times today tonight yesterday tomorrow morning evening night now later soon ago often usually sometimes
  take took taken taking get got getting gotten go going went gone goes come came coming make made making thing things something anything nothing everything everyone someone one ones two way ways much many more most less lot
  new old big small long short last first next whole other same different few half full kind sort part bit
  think thought thinking know knew known feel felt feeling want wanted need needed say said saying tell told look looked looking see saw seen find found use used keep kept put let give gave given happen happened happening
  life people person back away over under out off through together alone enough maybe
  лучше хуже лучший худший худшая лучшая хорошо плохо хороший плохой хорошая плохая нормально ещё еще всё все уже снова опять всегда никогда просто очень правда
  неделя неделю недели день дни дня месяц месяца год года время раз разы сегодня вчера завтра утро вечер ночь сейчас потом скоро часто обычно иногда
  делать делала делал сделала сделал идти пошла пошёл шла пришла пришёл стать стала стал было была был были быть есть вещь вещи что-то ничего новый новая новое старый большой маленький долгий последний первый первая другой другая
  думать думала думаю знать знала знаю чувствовать хотеть хотела хочу сказать сказала сказал говорить видеть видела найти нашла надо нужно жизнь люди человек много мало больше меньше`);
/** Lines that were found by their words, and not counted or read from a list. */
const BY_WORDS = new Set<From>(['note', 'diary', 'post', 'mine', 'chats', 'calendar', 'others']);

/** What is said then: what my data counted beside that line, or that nothing is here. */
export function instead(reply: Reply & { kind: 'answer' }, russian: boolean): Reply {
  if (reply.full) return { kind: 'answer', say: reply.full, from: 'counted', lines: [], rest: [...reply.lines, ...reply.rest].slice(0, 6) };
  return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [...reply.lines, ...reply.rest].slice(0, 6) };
}

/** Whether the line found shares nothing with the question but such words, while the question has others. */
export function weakly(question: string, reply: Reply): reply is Reply & { kind: 'answer' } {
  if (reply.kind !== 'answer' || reply.sure || !BY_WORDS.has(reply.from)) return false;
  const own = [...new Set(words(question))].filter((word) => !/^\d+$/u.test(word));
  const says = own.filter((word) => !SAYS_NOTHING.has(word));
  if (!says.length && own.length < 2) return false;
  // "Nothing here from May 2024 says so. On Nov 12, 2023 I wrote: ...": the days in it are no words of the line
  const told = reply.say.replace(/^(?:Nothing here from [^.]+ says so|За [^.]+ здесь об этом ничего нет)\. /u, '').replace(/^On \p{L}+ \d+, \d{4}(?:, [^,]+ ago,)? I wrote: /u, '');
  const shown = new Set(words([told, ...(reply.from === 'chats' ? [] : reply.lines.map(({ text }: Entry) => text))].join(' ')));
  return own.some((word) => shown.has(word)) && !says.some((word) => shown.has(word));
}
