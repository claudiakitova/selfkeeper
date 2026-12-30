// "Where did I celebrate my 40th", "what did I do on my 21st birthday", «как я отметила сорокалетие», «кто был на моём 30-летии»: which year
// that was, said in the question before anything looks for an answer, for the days of my life are kept by their years. Only when it is
// known what year I was born in, and only my own birthday: "Leo's 40th" is his.
//
// In English and Russian. Phone-only.

import { isCyrillic } from './words.ts';

const ORDINALS: Record<string, number> = { eighteenth: 18, 'twenty first': 21, 'twenty-first': 21, thirtieth: 30, fortieth: 40, fiftieth: 50, sixtieth: 60, seventieth: 70, eightieth: 80 };
const EN = new RegExp(`(?<![\\p{L}\\d])my (?:(\\d{1,3})(?:st|nd|rd|th)|(${Object.keys(ORDINALS).join('|')}))(?: (?:birthday|bday|b-day)(?!['’]?\\p{L})|(?=\\s*[?.!]*$))`, 'iu');
/** "My 40th" alone may be a flight or a country, unless it is celebrated. */
const KEPT = /(?<!\p{L})(?:birthday|bday|b-day|celebrat\p{L}+|spen[dt]|party|partied|on my \d+\p{L}+|for my \d+\p{L}+|turn\p{L}*)(?!\p{L})/iu;

const TENS: Record<string, number> = { восемнадцати: 18, двадцати: 20, тридцати: 30, сорока: 40, пятидесяти: 50, шестидесяти: 60, семидесяти: 70, восьмидесяти: 80 };
const TENTH: Record<string, number> = { восемнадцат: 18, двадцат: 20, тридцат: 30, сороков: 40, пятидесят: 50, шестидесят: 60, семидесят: 70, восьмидесят: 80 };
const OWN = '(?:(?:мо|сво)\\p{L}{1,2} )?';
const DAY = '(?:д(?:ень|ня|ню|н[её]м|не) рождени\\p{L}|др)';
/** Nothing after it that says whose it is: «сорокалетие Лео», «день рождения мамы». */
const MINE = '(?=\\s*(?:[?.!,]*$|(?:в|с|со|у|на|и|где|кто|что|мы|я|дома|вместе) ))';
const RU = [
  new RegExp(`(?<!\\p{L})${OWN}(?:(${Object.keys(TENS).join('|')})летие?(?:м|я|ю)?|(\\d{1,3})[- ]?летие?(?:м|я|ю|и)?)(?!\\p{L})${MINE}`, 'iu'),
  new RegExp(`(?<!\\p{L})${OWN}(?:(${Object.keys(TENTH).join('|')})\\p{L}{2,3}|(\\d{1,3})(?:-?(?:й|ый|ой|м|ом|ем|го|ый))?) ${DAY}(?!\\p{L})${MINE}`, 'iu'),
  new RegExp(`(?<=(?<!\\p{L})(?:на|отме(?:тил|чал)\\p{L}{0,2}|(?:от)?праздновал\\p{L}{0,2}) )${OWN}(?:(сорок|тридцать|пятьдесят|двадцать)|(\\d{2})) лет(?!\\p{L})${MINE}`, 'iu'),
];
const NUMBERS: Record<string, number> = { двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50 };
const OF_YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)|(?<!\p{L})(?:last|this|next) year|(?:в|на) (?:прошлом|этом|следующем) год/iu;
const WHEN = /^(?:(?:and|so|а|и) )?(?:when|what (?:day|date|year)|how old|когда|какого числа|в каком году|сколько)(?!\p{L})/iu;

/** «Где я отмечала день рождения» asks where I was, and «как я его отметила» what I did. */
function asADay(question: string): string {
  const its_ = /^((?:(?:so|and) )?)(?:how did (i|we) (?:spend|celebrate|mark)|what did (i|we) do (?:for|to celebrate)) (my (?:last |own )?(?:birthday|bday|b-day))(?!['’]?\p{L})(?=\s*(?:[?.!,]*$|(?:in|last|this) ))(.*)$/iu.exec(question);
  if (its_) return `${its_[1]}what did ${its_[2] ?? its_[3]} do on ${its_[4]}${its_[5]}`;
  const its = new RegExp(`^((?:а |и )?(?:где|как) (я|мы)) (?:отме(?:тил|чал)|(?:от)?праздновал|встретил|встречал|пров[её]л)(а|и|о)? ${OWN}(${DAY})(?!\\p{L})${MINE}(.*)$`, 'iu').exec(question);
  if (!its) return question;
  const [, asks, who, end = '', , after] = its;
  return /где/iu.test(asks) ? `где ${who} был${end} на день рождения${after}` : `что ${who} делал${end} на день рождения${after}`;
}

/** The question with the year of the birthday it asks about; the same question when it asks about none of mine. `born`: the year I was born. */
export function whichBirthday(question: string, born: string | null, today: string): string {
  const russian = isCyrillic(question);
  const plain = asADay(question);
  if (!born || OF_YEAR.test(question) || WHEN.test(question)) return plain;
  let age = 0;
  let said = question;
  if (russian) {
    for (const [i, pattern] of RU.entries()) {
      const its = pattern.exec(question);
      if (!its) continue;
      age = its[2] ? Number(its[2]) : [TENS, TENTH, NUMBERS][i][its[1].toLowerCase()];
      said = question.slice(0, its.index) + 'день рождения' + question.slice(its.index + its[0].length);
      break;
    }
  } else {
    const its = EN.exec(question);
    if (its && KEPT.test(question)) {
      age = its[1] ? Number(its[1]) : ORDINALS[its[2].toLowerCase()];
      said = question.slice(0, its.index) + 'my birthday' + question.slice(its.index + its[0].length);
    }
  }
  const year = Number(born) + age;
  if (!age || age > 110 || year > Number(today.slice(0, 4))) return plain;
  const end = /\s*[?.!]*$/u.exec(said)?.[0] ?? '';
  const whole = `${said.slice(0, said.length - end.length)} ${russian ? 'в' : 'in'} ${year}${end}`;
  return asADay(whole);
}
