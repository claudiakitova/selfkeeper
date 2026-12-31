// "Garage pin", "sofa price", «почем диван», «выпускной дата»: only the thing and what is asked of it, the way people type with one thumb.
// The rules know the whole question: "how much was the sofa" finds the line that "sofa price" doesn't. So where nothing was told, such an ask
// is put in full and asked once more, and what that finds goes through every check an answer goes through.
//
// Only an ask that names the kind of thing it wants is put in full: a code, a price, a day, a birthday. A name isn't among them: "boat name"
// finds a line about the boat that has no name in it. "Sofa" alone is a word to look for. A sentence that asks or tells something by itself
// stays as it is.
//
// In English and Russian. Phone-only.

import { isCyrillic } from './words.ts';

/** More words than this, and it is no bare ask any more. */
const MOST = 7;
const FIRST = /^(?:(?:ok|okay|hey|hi|hello|so|and|um|uh|ugh|well|quick|please|pls|plz|again|the|а|и|ну|так|ой|блин|слушай|привет|пожалуйста|плиз) )+/u;
/** Whose it is stays in the question: "my rent price" isn't answered by somebody else's rent. */
const MINE = 'my|our|мой|моя|мое|мои|наш|наша|наше|наши';
const ONLY_MINE = new RegExp(`^(?:${MINE})$`, 'u');
const LAST = /(?: (?:please|pls|plz|again|now|tho|though|thanks|thx|asap|пожалуйста|плиз|пж|пжлст|спасибо|точный|точная|точно|щас|сейчас|срочно))+$/u;
/** It has a verb or a word of its own that asks: the rules read it as it is. */
const ASKS_ITSELF = /^(?:what|whats|what's|which|who|whos|who's|whose|where|wheres|when|whens|why|how|is|are|am|was|were|do|does|did|have|has|had|can|could|will|would|should|tell|show|find|remind|give|i|you|we|he|she|they|что|чего|кто|кого|кому|чей|чья|чье|где|куда|откуда|когда|почему|зачем|как|сколько|какой|какая|какое|какие|скажи|покажи|найди|напомни|дай|я|ты|мы|он|она|они|есть|был|была|было|были)(?!\p{L})/u;
/** It tells something of the thing: "wifi password changed", «код поменяли». */
const TELLS = /(?<!\p{L})(?:is|are|was|were|am|has|have|had|changed|doesn'?t|isn'?t|won'?t|don'?t|not|no|i|he|she|they|we|you|не|нет|я|ты|он|она|они|мы|поменял\p{L}*|сменил\p{L}*|забыл\p{L}*|потерял\p{L}*|готов\p{L}*|пришел|пришла|пришло)(?!\p{L})/u;

const low = (question: string): string => question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/(?<=\p{L})-(?=fi|фай)/gu, '').replace(/[^\p{L}\p{N}'\s-]+/gu, ' ').replace(/\s+/gu, ' ').trim();
const WIFI = 'wifi|wi fi|internet|вайфай|вай фай|вафля|интернет';
const CODE = 'pw|pwd|passwd|psw|pass|password|passcode|pin|pincode|code|combo|combination';
const CODE_RU = 'пароль|пароля|пасс|код|кода|пин|пинкод|пин-код';
const inFullEn = (word: string): string => (/^p(?:w|wd|asswd|sw|ass)$/u.test(word) ? 'password' : word === 'combo' ? 'combination' : word === 'pincode' ? 'pin' : word);

/** "Vera retired what day": what somebody did is asked with its own verb, and the rules read that as it is. */
const DID = /(?<!\p{L})(?:\p{L}{2,}ed|left|quit|got|met|began|came|went|broke|sold|bought|told|lost|found|won|had|made|took|gave|said|did)(?!\p{L})/u;
type Way = [is: RegExp, full: (found: string[]) => string | null];
const re = (source: string) => new RegExp(`^(?:${source})$`, 'u');
const EN: Way[] = [
  [re(`(?:(?:${MINE}) )?(?:${WIFI})`), () => 'What is the wifi password?'],
  [re(`(.+?) (${CODE})`), ([, of, code]) => `What is the ${of} ${inFullEn(code)}?`],
  [re(`(${CODE}) (?:for|to|of|on) (?:the )?(.+)`), ([, code, of]) => `What is the ${of} ${inFullEn(code)}?`],
  [re(`(${CODE}) (${WIFI})`), ([, code]) => `What is the wifi ${inFullEn(code)}?`],
  [re("(.+?)(?:'?s)? (?:bday|b-day|birthday|bday date|birthday date|dob)"), ([, whose]) => `When was ${whose} born?`],
  [re("(?:bday|b-day|birthday) (?:of |for )?(.+)"), ([, whose]) => `When was ${whose} born?`],
  [re('(.+?) (?:cost|price|fee|cost me|how much|cost how much|cost me how much|cost me what|cost what|how much was it|how much did it cost)'), ([, of]) => `How much was the ${of}?`],
  [re('(?:(?:cost|price)(?: (?:of|for|was|is))?|how much(?! for )) (?:the )?(.+)'), ([, of]) => `How much was the ${of}?`],
  [re('(?:day|date|what day|what date|which day) (?:that |when )?(.+)'), ([, of]) => (DID.test(of) ? null : `When was the ${of}?`)],
  [re('(.+?) (?:date|what day|what date|which day|day)'), ([, of]) => (DID.test(of) || /(?:^|\s)(?:first|last|second|next|every|good|bad|what|birth)$/u.test(of) ? null : `When was the ${of}?`)],
];
/** «Была свадьба», «был развод», «было собрание», «были роды». */
const was = (thing: string): string => { const word = thing.split(' ').find((one) => !/(?:ин|ов|ев|ый|ий|ой|ая|яя|ое|ее|ые|ие|ина|ова|ева|ины|ого|его|ей)$/u.test(one)) ?? thing.split(' ').pop() ?? ''; return /[аяь]$/u.test(word) && !/^(?:день|дембель|рубль|путь|пароль)$/u.test(word) ? 'была' : /[ое]$/u.test(word) ? 'было' : /[ыи]$/u.test(word) ? 'были' : 'был'; };
const A_PAST = /(?<!\p{L})\p{L}{2,}(?:л|ла|ло|ли|лся|лась|лось|лись)(?!\p{L})/u;
const whenRu = (of: string): string => (A_PAST.test(of) ? `Когда ${of}?` : `Когда ${was(of)} ${of}?`);
const RU: Way[] = [
  [re(`(?:(?:${MINE}) )?(?:${WIFI})`), () => 'Какой пароль от вайфая?'],
  [re(`(?:${CODE_RU})`), ([code]) => `Какой ${/^пар|^пас/u.test(code) ? 'пароль' : 'код'}?`],
  [re(`(?:${CODE_RU})(?: от| для| на| к)? (.+)`), ([all, of]) => `Какой ${/^(?:пар|пас)/u.test(all) ? 'пароль' : 'код'} от ${of}?`],
  [re(`(.+?) (?:${CODE_RU})`), ([all, of]) => `Какой ${/ (?:пар\p{L}*|пасс)$/u.test(all) ? 'пароль' : 'код'} от ${of}?`],
  [re('(?:почем|цена|стоимость|цена на|скока стоит|скока стоила)(?: был[аио]?)? (.+)'), ([, of]) => `Сколько стоит ${of}?`],
  [re('(.+?) (?:почем|цена|стоимость|(?:сколько|скока) стоил[аои]?|(?:сколько|скока) стоит)(?: был[аио]?)?'), ([, of]) => `Сколько стоит ${of}?`],
  [re('(?:числа какого|какого числа|дата|в какой день|в каком году|какой день)(?: был[аио]?)? (.+)'), ([, of]) => whenRu(of)],
  [re('(.+?) (?:числа какого|какого числа|какого(?: был[аио]?)?|дата|в какой день|день какой|число|в каком году)(?: был[аио]?)?'), ([, of]) => whenRu(of)],
];

/** A bare ask as a whole question; null for anything else. */
export function askedInFull(question: string): string | null {
  const q = low(question).replace(FIRST, '').replace(LAST, '');
  const russian = isCyrillic(question);
  if (!q || q.split(' ').length > MOST) return null;
  const way = (russian ? RU : EN).find(([is]) => is.test(q));
  if (!way) return null;
  const found = way[0].exec(q) as RegExpExecArray;
  const of = found[1] ?? '';
  // "how much" and «какого числа» ask by themselves, and the rules have read them already: only the order of the words is put right
  if (ASKS_ITSELF.test(of) || TELLS.test(of) || ONLY_MINE.test(of)) return null;
  const full = way[1]([...found])?.replace(/ the (?=(?:my|our) )/u, ' ');
  return full && low(full) !== low(question) ? full : null;
}
