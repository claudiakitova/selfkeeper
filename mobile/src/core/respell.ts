// "whens my flihgt", "hoow old is Mateo", «кагда мы переехали»: ask.ts reads a typo as a name or a place of my life. The rules that came after
// it know a question by its small words, and those were read as typed. When nothing answered, a word that is no word, and in no line of mine,
// is read as the one word of a question a letter away from it, and asked once more. In English and Russian. Phone-only.

import { linesWith, oneEdit, words as stemsOf } from './ask.ts';
import type { LeadLife } from './lead.ts';
import { firstOf } from './names.ts';
import { isCyrillic, isReal } from './words.ts';

/** What questions are made of, the likelier first. */
const ASKED = `when what where who which how why does did was were have has had are is am the that this with about from
birthday flight coming tomorrow tonight today yesterday weekend doing going work working worked job boss manager doctor dentist appointment rent
money paid cost name names called live lives lived move moved married marry wedding anniversary pregnant baby daughter son dog cat pet school college
grade house apartment trip travel vacation restaurant friend friends best last first next time times year years month week day days old age young sick
hospital surgery medicine pills allergic allergy sister brother mother father grandma grandpa aunt uncle cousin husband wife boyfriend girlfriend parents
remember favorite movie book song music watch watched listen read wrote write said told answer happened happen start started finish finished quit leave left
arrive arrives meet meeting met visit visited talk talked call called text texted summer winter spring christmas thanksgiving easter january february march
april june july august september october november december monday tuesday wednesday thursday friday saturday sunday dinner lunch breakfast bought buy sell
sold lost lose found weigh weight height sleep gym running marathon ticket tickets hotel address phone number email password everything anything something
someone anyone people person feel feeling happy sad angry scared worried stressed owe borrow lend lent gift gifts present presents size sizes recipe`.split(/\s+/);
const ASKED_RU = `когда что где кто куда откуда сколько почему зачем какой какая какое какие который чей как меня мне мой моя мои сейчас сегодня завтра вчера
рождения день дата годовщина свадьба рейс самолет поезд билет работа работаю работает начальник врач стоматолог зубной прием аренда квартира деньги стоит стоила
зовут имя живет живу жили переехала переехали переезд замуж женат развод ребенок сын дочь собака кошка школа класс институт университет поездка отпуск ресторан
подруга друг лучший последний последняя последнее последние первый первая следующий следующая раз год лет месяц неделя больница операция лекарство таблетки
аллергия сестра брат мама папа бабушка дедушка тетя дядя муж жена парень девушка родители помню любимый любимая фильм книга песня музыка смотрела читала
слушала писала написала сказала сказал ответил ответила случилось было была был начала закончила уволилась встреча встретились познакомились виделись говорили лето
зима весна осень январь февраль март апрель июнь июль август сентябрь октябрь ноябрь декабрь понедельник вторник среда четверг пятница суббота воскресенье
купила продала потеряла нашла вес рост сплю бег марафон гостиница адрес телефон номер пароль подарок подарки размер рецепт`.split(/\s+/);
const SMALL = /^(?:wh\p{L}+|how|does|did|когда|где|что|кто|куда|сколько|какой|какая|какое|мой|моя)$/u;
const EVERY = new Set([...ASKED, ...ASKED_RU]);

/** The question with such words read right, or null when there are none. */
export function respelled(question: string, life: LeadLife): string | null {
  const russian = isCyrillic(question);
  const names = new Set(life.people.flatMap(({ name }) => [firstOf(name).toLowerCase(), ...name.toLowerCase().split(' ')]));
  let changed = 0;
  const said = question.replace(/[\p{L}']+/gu, (typed) => {
    const word = typed.toLowerCase().replace(/ё/gu, 'е');
    if (word.length < 3 || word.includes("'") || EVERY.has(word) || names.has(word) || (typed[0] !== typed[0].toLowerCase() && typed !== question.slice(0, typed.length))) return typed;
    // a word I use myself is one
    if ((isReal(word) && word !== 'wher') || (word.length > 3 && [false, true].reduce((n, chats) => n + linesWith(life.found, stemsOf(word), chats).length, 0) > 2)) return typed;
    if (russian && word.length < 4) return typed;
    const letters = [...word];
    const near = (russian ? ASKED_RU : ASKED).filter((one) => Math.min(one.length, word.length) > 2 && (word.length > 3 || /^wh/u.test(one)) && oneEdit(letters, [...one]));
    // «квартиры» is no slip of «квартира»: only another ending
    if (!near.length || (russian && near.some((one) => one.slice(0, -1) === word.slice(0, -1) || one === word.slice(0, -1) || word === one.slice(0, -1)))) return typed;
    // a short word may be a name nobody here has ("Lena"): only its letters in another order, or a word every question has
    const swapped = near.find((one) => [...one].sort().join('') === [...word].sort().join(''));
    if (!swapped && word.length < 5 && !SMALL.test(near[0]) && !near.some((one) => SMALL.test(one) && one.startsWith(word))) return typed;
    const best = swapped ?? near.find((one) => one.startsWith(word)) ?? near.find((one) => one[0] === word[0]) ?? near[0];
    changed += 1;
    return best;
  });
  return changed && changed <= 3 ? said : null;
}
