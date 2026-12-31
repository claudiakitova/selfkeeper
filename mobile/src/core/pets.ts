// «Сколько сообщений с Тимой?» when my chats have him as «Тимка», «что я писала Аньке» when she is «Аня»: a Russian name has a dozen
// forms, and people save one and say another. The question is read with the name as my chats have it, in the same case. Only when no chat
// has the form that was typed, when one person fits, and when the word isn't an everyday one («мишка», «майка») written small.
//
// Russian only. Phone-only.

import type { LeadLife } from './lead.ts';
import * as ru from './words.ts';

/** Forms that no rule makes, each line one name. */
const MORE = `
Алексей Лёша Лёха Алёша
Сергей Серёжа Серёга
Александр Саша Саня Санёк Шура Шурик
Александра Саша Шура Сандра
Дмитрий Дима Митя Димон Димас
Тимофей Тима Тимоша Тимон
Тимур Тима Тимурка Тимон
Мария Маша Маруся Маня Мария Марья
Анна Аня Нюра Нюша Анюта Аннушка
Николай Коля Колян
Евгений Женя Жека
Евгения Женя Жека
Владимир Вова Володя Вован Вовчик
Антон Антоша Антоха Тоха
Роман Рома Ромчик
Максим Макс
Иван Ваня Ванёк
Павел Паша Павлик
Пётр Петя
Михаил Миша Миха Мишаня
Екатерина Катя Катерина Катюха
Елена Лена Ленуся
Ольга Оля Ольга
Наталья Наташа Ната Наталия Натали
Татьяна Таня Тата
Ирина Ира Ириша
Светлана Света Лана Светик
Марина Мариша Мара
Анастасия Настя Стася Настасья
Ксения Ксюша Ксюха Аксинья
Андрей Андрюша Андрюха Дрюня
Виктор Витя Витёк
Юрий Юра Юрик
Владислав Влад Владик Слава
Артём Тёма Артёмка
Илья Илюша Илюха
Кирилл Кирюша Кирюха
Денис Дениска Дэн
Григорий Гриша
Георгий Гоша Жора Гога
Игорь Игорёк Гарик
Анатолий Толя Толик
Леонид Лёня Лёнчик
Людмила Люда Люся Мила
Вероника Ника
Виктория Вика
Дарья Даша
Юлия Юля
Полина Поля
Софья Соня София Софа
Елизавета Лиза Лизавета
Маргарита Рита Марго
Валентина Валя
Галина Галя
Любовь Люба
Надежда Надя
Тамара Тома
`;
/** Everyday words, a name only with a capital letter. */
const WORDS = new Set('мишка мишки мишке мишку мишкой майка майки майке майку майкой галка галки галке галку галкой полька польки польке польку полькой норка норки норке норку норкой кирка кирки кирке кирку киркой света свете свету светик слава славе славу славой люба любой ника вера вере веру верой надежда надежды надежде надежду надеждой любовь любви роман романа роману романом романе мила роза розы розе розу розой поля полю поле полей лана мара мары марке марка марки марку маркой'.split(' '));

/** A first name in its six cases. */
export function cases(name: string): string[] {
  const [stem, last] = [name.slice(0, -1), name.slice(-1)];
  const hush = /[шжчщкгх]$/u.test(stem);
  if (last === 'а') return [name, `${stem}${hush ? 'и' : 'ы'}`, `${stem}е`, `${stem}у`, `${stem}${/[шжчщц]$/u.test(stem) ? 'ей' : 'ой'}`, `${stem}е`];
  if (last === 'я') return [name, `${stem}и`, stem.endsWith('и') ? `${stem}и` : `${stem}е`, `${stem}ю`, `${stem}ей`, stem.endsWith('и') ? `${stem}и` : `${stem}е`];
  if (last === 'й') return [name, `${stem}я`, `${stem}ю`, `${stem}я`, `${stem}ем`, stem.endsWith('и') ? `${stem}и` : `${stem}е`];
  if (last === 'ь') return /(?:овь|ель|иль)$/u.test(name) && /любовь|нинель|рахиль/u.test(name) ? [name, name, name, name, name, name] : [name, `${stem}я`, `${stem}ю`, `${stem}я`, `${stem}ем`, `${stem}е`];
  if (/[ёе]к$/u.test(name)) { const base = `${name.slice(0, -2)}ьк`; return [name, `${base}а`, `${base}у`, `${base}а`, `${base}ом`, `${base}е`]; }
  if (/[бвгдзклмнпрстфх]$/u.test(name)) return [name, `${name}а`, `${name}у`, `${name}а`, `${name}ом`, `${name}е`];
  return [name, name, name, name, name, name];
}
/** The endings that make a pet name of one: «Аня» is «Анька», «Анечка», «Анюша», and «Тима» is «Тимка», «Тимочка». */
function petsOf(name: string): string[] {
  const last = name.slice(-1);
  if (!/[ая]/u.test(last) || name.length < 3) return /[бвгдзклмнпрстфх]$/u.test(name) ? [`${name}ка`, `${name}чик`, `${name}ик`, `${name}ушка`] : [];
  const stem = name.slice(0, -1);
  if (stem.endsWith('и')) return []; // «Мария»
  if (/ушк$|очк$|ечк$|к$/u.test(stem)) return [];
  const soft = last === 'я';
  return soft
    ? [`${stem}ька`, `${stem}ечка`, `${stem}енька`, `${stem}юша`, `${stem}юшка`, `${stem}юля`, `${stem}юха`, `${stem}юня`]
    : [`${stem}ка`, `${stem}очка`, `${stem}ечка`, `${stem}енька`, `${stem}онька`, `${stem}уля`, `${stem}уня`, `${stem}уся`, `${stem}оша`, `${stem}ута`, `${stem}ушка`];
}

const fold = (word: string) => word.toLowerCase().replace(/ё/gu, 'е');
let groups: string[][] | null = null;
function groupsOf(): string[][] {
  if (groups) return groups;
  const all = MORE.trim().split('\n').map((line) => new Set(line.toLowerCase().split(' ')));
  for (const [shorts, fulls] of ru.NAMES) {
    for (const full of fulls) {
      const name = full.replace(/\*$/u, '').toLowerCase();
      if (!ru.isCyrillic(name)) continue;
      const had = all.find((one) => one.has(name) && [...one][0] === name) ?? new Set([name]);
      if (!all.includes(had)) all.push(had);
      for (const short of shorts) had.add(short.replace(/\*$/u, '').toLowerCase());
    }
  }
  return (groups = all.map((one) => [...new Set([...one].flatMap((name) => [name, ...petsOf(name)]))]));
}

/** Every form of a first name, with its cases: «тимкой» → «тимка», the fifth case. */
const FORMS = new Map<string, Map<string, number>>();
function formsOf(first: string): Map<string, number> {
  const key = first.toLowerCase();
  const had = FORMS.get(key);
  if (had) return had;
  const out = new Map<string, number>();
  const its = groupsOf().filter((group) => group.some((name) => fold(name) === fold(key))).flat();
  for (const name of new Set([key, ...petsOf(key), ...its])) cases(name).forEach((form, i) => { if (!out.has(fold(form))) out.set(fold(form), i); });
  FORMS.set(key, out);
  return out;
}

/** Whether a word is a form of that first name: «тимой» is «Тимка». */
export const isPetOf = (first: string, word: string): boolean => ru.isCyrillic(first) && ru.isCyrillic(word) && !WORDS.has(fold(word)) && formsOf(first).has(fold(word));

/** A line with that person's pet names as their chat has them: «тиме 8!» is «Тимке 8!» for «Тимка». */
export function asPetOf(first: string, text: string): string {
  if (!ru.isCyrillic(first)) return text;
  const forms = formsOf(first);
  return text.replace(/(?<![\p{L}-])\p{L}{3,}(?![\p{L}-])/gu, (word) => {
    const at = forms.get(fold(word));
    if (at === undefined || WORDS.has(fold(word)) || (/^\p{Ll}/u.test(word) && (ru.COMMON.has(fold(word)) || ru.ORDINARY.has(fold(word))))) return word;
    const form = cases(first.toLowerCase())[at];
    return `${form[0].toUpperCase()}${form.slice(1)}`;
  });
}

const FAR_MORE = 3;
/** The question with a pet name as my chats have it: «Сколько сообщений с Тимкой?» for «с Тимой». */
export function asMyChats(question: string, people: LeadLife['people']): string {
  if (!ru.isCyrillic(question)) return question;
  const known = people.filter(({ name, group }) => !group && ru.isCyrillic(name)).map((one) => ({ ...one, first: ((ru.withoutWhose(one.name) || one.name).match(/\p{L}+/u) ?? [''])[0] })).filter(({ first }) => first.length > 2 && !ru.isFamily(first));
  if (!known.length) return question;
  // every word of a chat's name, in any case: that is who is meant
  const own = new Set(people.filter(({ group }) => !group).flatMap(({ name }) => (name.match(/\p{L}+/gu) ?? []).flatMap((word) => cases(word.toLowerCase()).map(fold))));
  return question.replace(/(?<![\p{L}-])\p{L}{3,}(?![\p{L}-])/gu, (word, at: number) => {
    const low = fold(word);
    if (own.has(low) || (/^\p{Ll}/u.test(word) && (WORDS.has(low) || ru.COMMON.has(low) || ru.ORDINARY.has(low)))) return word;
    if (/^\s+\p{L}{2,}(?:овн|евн|ичн|ович|евич)(?:а|ы|е|у|ой|ем|ом)?(?!\p{L})/iu.test(question.slice(at + word.length))) return word; // «Елена Павловна»
    const fits = known.filter(({ first }) => formsOf(first).has(low)).sort((a, b) => b.messages - a.messages);
    if (!fits.length || (fits.length > 1 && fits[0].messages < FAR_MORE * fits[1].messages)) return word;
    const { first } = fits[0];
    const form = cases(first.toLowerCase())[formsOf(first).get(low) as number];
    return `${form[0].toUpperCase()}${form.slice(1)}`;
  });
}
