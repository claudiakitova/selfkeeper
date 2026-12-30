// A line that only sounds like the answer: "who helped me when I was sick" and "so sick of this rain, help me", "when did I get my US visa" and the
// day of a Portuguese one, "what is Leo working on" and the shed he built nine years ago. holds.ts asks this of every line it may tell.
//
// In English and Russian. Phone-only.

import { addDays } from './dates.ts';
import { everyMatch } from './matches.ts';
import { plainly } from './whowhat.ts';

/** A word asked about, and the turns of speech that have it and mean something else. */
const TURNS: [RegExp, RegExp, RegExp][] = [
  [/(?<!\p{L})(?:sick|sickness|ill)(?!\p{L})(?! of)/u, /(?<!\p{L})sick(?!\p{L})/gu, /(?<!\p{L})sick (?:of|and tired)(?!\p{L})/gu],
  [/(?<!\p{L})tired(?!\p{L})(?! of)/u, /(?<!\p{L})tired(?!\p{L})/gu, /(?<!\p{L})tired of(?!\p{L})/gu],
  [/(?<!\p{L})(?:die|died|dying|dead|death)(?!\p{L})/u, /(?<!\p{L})(?:die|died|dying|dead)(?!\p{L})/gu, /(?<!\p{L})(?:dying (?:to|for|of laughter|laughing)|died (?:laughing|of laughter)|to die for|dead tired|(?:battery|phone|laptop) (?:died|is dead|dead|is dying))(?!\p{L})/gu],
];
const HELPED = /(?<!\p{L})who(?:'s| has)? (?:ever )?helped(?!\p{L})|(?<!\p{L})кто (?:мне |нам )?помог\p{L}*/u;
const HAS_HELPED = /(?<!\p{L})(?:helped|thank\p{L}*|took care|looked after|came|brought|помог(?!и(?:те)?(?!\p{L}))\p{L}*|помогал\p{L}*|спасибо|ухаживал\p{L}*|прин[её]с\p{L}*|привез\p{L}*|прив[её]з)(?!\p{L})/iu;

/** Countries as they are said before a visa or a passport. */
const LANDS: [string, string][] = [
  ['us', 'us|usa|u s|american?|america|united states|сша|америк\\p{L}*'], ['tr', 'turkish|turkey|turkiye|турец\\p{L}*|турци\\p{L}*'], ['ge', 'georgian?|грузи\\p{L}*'], ['ru', 'russian?|росси\\p{L}*|русск\\p{L}*'],
  ['uk', 'uk|british|britain|england|английск\\p{L}*|британ\\p{L}*|англи\\p{L}'], ['eu', 'schengen|europe|european|eu|шенген\\p{L}*|европ\\p{L}*'], ['ca', 'canadian|canada|канад\\p{L}*'], ['de', 'german|germany|немец\\p{L}*|герман\\p{L}*'],
  ['fr', 'french|france|франц\\p{L}*'], ['it', 'italian|italy|итал\\p{L}*'], ['es', 'spanish|spain|испан\\p{L}*'], ['pt', 'portuguese|portugal|португал\\p{L}*'], ['pl', 'polish|poland|польск\\p{L}*|польш\\p{L}*'], ['cn', 'chinese|china|кита\\p{L}*'],
  ['jp', 'japanese|japan|япон\\p{L}*'], ['in', 'indian?|инди\\p{L}*'], ['am', 'armenian?|армян\\p{L}*|армени\\p{L}*'], ['kz', 'kazakh|kazakhstan|казах\\p{L}*'], ['rs', 'serbian?|серб\\p{L}*'], ['ua', 'ukrainian|ukraine|украин\\p{L}*'],
  ['au', 'australian?|австрали\\p{L}*'], ['br', 'brazil|brazilian|бразил\\p{L}*'], ['mx', 'mexican|mexico|мексик\\p{L}*'], ['ie', 'irish|ireland|ирланд\\p{L}*'], ['th', 'thai|thailand|тайск\\p{L}*|та[ий]ланд\\p{L}*'], ['ae', 'emirati|uae|оаэ|эмират\\p{L}*'],
];
const LAND = LANDS.map(([land, said]) => [land, new RegExp(`(?<!\\p{L})(?:${said})(?!\\p{L})`, 'u')] as const);
const PAPER = '(?:visas?|passports?|residence permits?|residency|permits?|citizenship|driver\'?s licen[cs]es?|licen[cs]es?|taxes|виз[аыуеой]{1,2}|паспорт\\p{L}*|внж|гражданств\\p{L}*|прав[ао]?|налог\\p{L}*)';
const PAPER_OF = new RegExp(`(?<!\\p{L})(?<land>\\p{L}+(?: states)?)(?= (?:(?:tourist|work|student|digital nomad|nomad|travel|туристическ\\p{L}+|рабоч\\p{L}+) )?${PAPER}(?!\\p{L}))|(?<!\\p{L})${PAPER} (?:to|for|of|в|во) (?:the )?(?<land2>\\p{L}+)`, 'gu');
/** "gave us a visa" is no country: in a line, US is written big. */
const landsIn = (text: string, line = ''): string[] => LAND.filter(([land, said]) => (land === 'us' && line ? /(?<!\p{L})(?:US|U\.S\.?|USA|America|American|United States|США|[Аа]мерик\p{L}*)(?!\p{L})/u.test(line) : said.test(text))).map(([land]) => land);

const GOT_WHEN = /^when did (?:i|we) (?:finally )?(?:get|receive|obtain)(?!\p{L})/u;
const ONCE = /(?<!\p{L})(?:(?:once|when|if|until|till|as soon as|by the time) (?:i|we) (?:finally |ever )?(?:get|receive|have|obtain)|(?:after|before|without) (?:getting|receiving|obtaining)|(?:hope|want|plan|wait|waiting|going) (?:to (?:get|receive)|for))(?!\p{L})/u;
const HAVE_GOT = /(?<!\p{L})(?:got|received|obtained|issued|approved|granted|arrived|came|gave|given|picked)(?!\p{L})/u;

/** What somebody does these days. */
const THESE_DAYS = /^what(?: \p{L}+)? (?:is|are|am) .{1,40}?(?:working on|doing|reading|learning|studying|watching|writing|making|building|up to)(?: (?:now|lately|these days|right now|at the moment))?$|^(?:над чем|что) (?:(?:сейчас|теперь) )?\p{L}+(?: сейчас| теперь)? (?:работает|делает|читает|учит|изучает|пишет|смотрит)$|^(?:над чем|что) (?:(?:сейчас|теперь) )?(?:работает|делает|читает|учит|изучает|пишет|смотрит) \p{L}+(?: \p{L}+)?$/u;

/** "How much is my rent" and "her rent is 1400", "when did I get my US visa" and "Leo has his US visa". `mine` and `theirs`: the two sides of a chat. */
export function ofAnotherOne(question: string, text: string, mine = '', theirs = ''): boolean {
  const my = /(?<!\p{L})(?:my|our|мо[йяеюи]\p{L}{0,2}|наш(?![её]?л)\p{L}{0,3}) (?:(?:us|uk|eu|new|old|own|first|second|last|big|нов\p{L}+|перв\p{L}+) )?(\p{L}{3,})/u.exec(plainly(question))?.[1];
  if (!my) return false;
  const ofIt = my.slice(0, Math.max(3, my.length - 1));
  const whose = (who: string, of: string) => new RegExp(`(?<!\\p{L})(?:${who}) (?:(?:us|uk|eu|new|old|own|first|second|last|big|нов\\p{L}+|перв\\p{L}+) )?${ofIt}`, 'iu').test(plainly(of));
  // "what is my shoe size" and their own "my shoe size is 38"
  if (theirs && whose('my|мо[йяеюи]\\p{L}{0,2}', theirs) && !whose('your|our|тво\\p{L}{1,2}|наш(?![её]?л)\\p{L}{0,3}', theirs) && !whose('my|our|мо[йяеюи]\\p{L}{0,2}|наш(?![её]?л)\\p{L}{0,3}', mine)) return true;
  return (whose("her|his|their|\\p{L}{2,}'s|е[её]|его|их", text) || whose('your|твоя|твой|твоё|твое|твою|твоей', mine)) && !whose('my|our|мо[йяеюи]\\p{L}{0,2}|наш(?![её]?л)\\p{L}{0,3}', text) && !whose('your|твоя|твой|твоё|твое|твою|твоей', theirs);
}

const landOfPaper = (q: string): string | undefined => everyMatch(PAPER_OF, q).map(({ groups }) => landsIn(groups?.land ?? groups?.land2 ?? '')[0]).find((land) => land);
/** "My US visa" and "picked up my US visa": "us" is no small word there. */
export function sameLand(question: string, text: string): boolean {
  const of = landOfPaper(plainly(question));
  return !!of && landsIn(plainly(text), text).includes(of);
}

export function onlySounds(question: string, text: string, day: string, today: string): boolean {
  const q = plainly(question);
  const said = plainly(text);
  const times = (of: RegExp, where: string): number => where.match(of)?.length ?? 0;
  for (const [asked, word, turn] of TURNS) if (asked.test(q) && !times(turn, q) && times(word, said) > 0 && times(turn, said) >= times(word, said)) return true;
  if (HELPED.test(q) && !HAS_HELPED.test(said)) return true;
  const of = landOfPaper(q);
  if (of) { const its = landsIn(said, text); if (its.length && !its.includes(of)) return true; }
  // "when did I get my boat" and "I'd sell the car after getting my boat"
  if (GOT_WHEN.test(q) && ONCE.test(said) && !HAVE_GOT.test(said)) return true;
  return THESE_DAYS.test(q) && day < addDays(today, -400);
}
