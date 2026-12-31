// «Кто такой Пиксель?» and a note "Adopted Pixel the cat", «Сколько я работаю в Люмене?» and "Lumen Studio" on LinkedIn, "When did I meet
// Zhenya?" and «Познакомилась с Женей»: a name of a cat, a firm or a street typed in the other alphabet. People and towns are known by
// both already (ask.ts, again.ts). When nothing was found, the word is looked for among the names in my own lines by its sound, and the
// question is asked once more with the name as my lines have it.
//
// Phone-only.

import type { Entry } from './ask.ts';
import { kindsOf } from './kinds.ts';
import { isCyrillic, nameHasTyped, typedName } from './words.ts';

const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar', 'LinkedIn']);
/** Words of a question that are no name, however they sound. */
const NO_NAME = /^(?:когда|где|куда|кто|что|чего|как|какой|какая|какие|сколько|почему|зачем|чей|чья|мой|моя|мои|мне|меня|нас|наш(?![её]?л)\p{L}*|был\p{L}*|есть|такой|такая|такое|давно|долго|последн\p{L}*|перв\p{L}*|работа\p{L}*|делал\p{L}*|этот|этом|году?|день|дня|раз|это|when|where|what|who|how|why|which|did|does|was|were|have|has|the|my|our|with|about|first|last|long|many|much|time|times|year|day)$/iu;

/** The names in my own lines, with a capital letter in the middle of a sentence or in two lines at least. Made once for a life. */
const kept = new WeakMap<Entry[], Map<string, number>>();
function namesIn(found: Entry[]): Map<string, number> {
  let names = kept.get(found);
  if (names) return names;
  const seen = new Map<string, number>();
  for (const { kind, text } of found) {
    if (!OWN.has(kind)) continue;
    for (const [word, before] of [...text.matchAll(/(^|[.!?:“"«]\s*|\s)(\p{Lu}\p{Ll}[\p{L}\p{M}'’-]+)/gu)].map((one): [string, string] => [one[2].replace(/['’]s$/u, ''), one[1]])) {
      seen.set(word, (seen.get(word) ?? 0) + (/^\s$/u.test(before) ? 2 : 1));
    }
  }
  kept.set(found, names = new Map([...seen].filter(([, n]) => n > 1)));
  return names;
}

type Names = { names: string[]; times: number[] };
const byAlphabet = new WeakMap<Entry[], { russian: Names; other: Names }>();
/** Those names in the alphabet a word isn't in, in their order, each with how often it comes. */
function inOther(found: Entry[], russian: boolean): Names {
  let its = byAlphabet.get(found);
  if (!its) {
    byAlphabet.set(found, (its = { russian: { names: [], times: [] }, other: { names: [], times: [] } }));
    for (const [name, n] of namesIn(found)) { const some = its[isCyrillic(name) ? 'russian' : 'other']; some.names.push(name); some.times.push(n); }
  }
  return russian ? its.other : its.russian;
}

/** The name in my lines that a word sounds like, "" for none. A question is asked in several wordings, most of whose words are the same ones,
 * and each is held against thousands of names: once for a word. */
const HEARD = new WeakMap<Entry[], Map<string, string>>();
function heardAs(word: string, found: Entry[]): string {
  let known = HEARD.get(found);
  if (!known || known.size > 1000) HEARD.set(found, (known = new Map()));
  const had = known.get(word);
  if (had !== undefined) return had;
  const russian = isCyrillic(word);
  const typed = typedName(word.toLowerCase().replace(/['’]s$/u, ''));
  let [best, most] = ['', 0];
  const { names, times } = inOther(found, russian);
  for (let i = 0; i < names.length; i++) {
    const [name, n] = [names[i], times[i]];
    if (n <= most || Math.abs(name.length - word.length) > 4) continue;
    // Finance is «финанс», with its c as an s
    if (nameHasTyped(name, typed) || (russian && /c[eiy]/u.test(name) && nameHasTyped(name.replace(/c(?=[eiy])/gu, 's'), typed))) [best, most] = [name, n];
  }
  known.set(word, best);
  return best;
}

/** The question with a name as my lines write it, or null when no word of it sounds like one. */
export function soundsAlike(question: string, found: Entry[], isPerson: (word: string) => boolean): string | null {
  let said = question;
  for (const word of question.match(/\p{L}[\p{L}'’-]{2,}/gu) ?? []) {
    if (NO_NAME.test(word) || isPerson(word)) continue;
    const best = heardAs(word, found);
    if (best) said = said.replace(word, () => best);
  }
  return said === question ? null : said;
}
