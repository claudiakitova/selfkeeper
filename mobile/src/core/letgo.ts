// "Don't show me Leo any more", "I broke up with Leo". Ask can't tick a box for me, so it says where the box is and opens
// that page. Without this it counted our messages, which is the last thing I want to read that evening.
import { tells } from './danger.ts';
import type { LeadLife, Reply } from './lead.ts';
import { namedPlainly } from './meant.ts';
import type { Mine } from './mine.ts';
import { isGone, isQuiet } from './people.ts';
import { firstName } from './person.ts';
import { isCyrillic } from './words.ts';

/** An order to leave someone out: "stop showing me", "hide". Not "delete", which would promise more than the box does. */
const HIDE =
  /^(?:please,? )?(?:(?:(?:don['’]?t|do not|never|stop|no longer) (?:ever )?(?:show|bring|mention|remind|suggest)(?:ing)?|hide|mute)(?!\p{L})(?! and seek)|(?:(?:больше )?не (?:показывай|напоминай|упоминай|предлагай)|(?:перестань|хватит) (?:показывать|напоминать|упоминать|предлагать)|скрой|спрячь)(?!\p{L}))/iu;
/** Told, not asked: we are no longer together. */
const OVER =
  /(?<!\p{L})(?:broke up|broken up|breaking up|split up|splitting up|separated|got divorced|getting divorced|are divorced|are over|left me[.!]*$|расстал\p{L}*|расста[её]мся|разошлись|развел\p{L}*|разводимся|бросил\p{L}* меня)(?!\p{L})/iu;

export function letGo(given: string, people: LeadLife['people'], mine: Mine): Extract<Reply, { kind: 'answer' }> | null {
  const words = given.trim();
  if (words.length > 90 || !(HIDE.test(words) || (OVER.test(words) && tells(words)))) return null;
  const name = namedPlainly(words, people);
  const person = people.find((one) => one.name === name);
  if (!person || person.group || isGone(mine, person.name)) return null;
  const first = firstName(person);
  const russian = isCyrillic(words);
  const say = isQuiet(mine, person.name)
    ? russian
      ? `Приложение уже не напоминает о человеке ${first} само. Эта отметка на странице ${first}.`
      : `The app doesn’t bring ${first} up by itself any more. The box for it is on ${first}’s page.`
    : russian
      ? `На странице ${first} есть отметка «Keep ${first} out of Today». С ней приложение не будет само напоминать об этом человеке.`
      : `On ${first}’s page I can tick “Keep ${first} out of Today”. Then the app won’t bring ${first} up by itself.`;
  return { kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true, person: person.name };
}
