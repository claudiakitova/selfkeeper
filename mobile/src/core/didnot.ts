// "When did I buy a boat", «я бросила курить?»: every rule finds a line by its words, and "Thinking of buying a boat", "Dreamed that I bought a
// boat" and "Sold the boat" have them all. Each was told as the day I did it. So a line of mine is looked at once more, whichever rule brought
// it (holds.ts: lastLook): it was only thought of, or it is the other way round. Who did it is in whodid.ts.
//
// A plain no, "Decided not to buy a boat", is an answer to "did I buy a boat", and none to "when".
//
// In English and Russian. Phone-only.

const word = (source: string) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'iu');

const WHEN = /^(?:(?:so|and|but|ok|hey) )*(?:when|what (?:day|month|year)|how long ago) (?:did|have|was) i(?!\p{L})|^(?:(?:а|и|ну) )*(?:когда|в каком году|какого числа) (?:же )?(?:я )?\p{L}+(?:л|ла|лся|лась)(?!\p{L})/u;
const WHETHER = /^(?:(?:so|and|but|ok|hey) )*(?:did|have|was) i(?!\p{L})|^(?:(?:а|и|ну) )*я (?:(?:уже|когда нибудь|хоть раз) )?\p{L}+(?:л|ла|лся|лась)(?!\p{L})/u;
/** What I wanted, thought, heard or saw is asked, and no deed. */
const NO_DEED = word(String.raw`\p{L}+n't|(?:did|have|had|was|ca|could|wo)nt|not|never|want\p{L}*|wish|hope|plan\p{L}*|think|thought|dream\p{L}*|decide|try|tried|almost|nearly|consider|see|hear|know|notice|remember|find out|learn (?:that|about|of)|read|watch|tell|talk|say|ask|не|хо(?:тел|чу)\p{L}*|дума\p{L}*|мечта\p{L}*|планир\p{L}*|реш\p{L}*|собира\p{L}*|пыта\p{L}*|попыта\p{L}*|чуть|узна\p{L}*|услыша\p{L}*|слыша\p{L}*|виде\p{L}*|увиде\p{L}*|замети\p{L}*|помни\p{L}*|чита\p{L}*|смотре\p{L}*|посмотре\p{L}*|говори\p{L}*|сказа\p{L}*|проси\p{L}*|снил\p{L}*`);

const SMALL = '(?:\\p{L}{2,} )?(?:(?:finally|really|just|also|ever|again|have|had|a|an|the|to|yet|even|actually|наконец|снова|тоже|уже|еще|даже) )*$';
/** Only thought of, right before what is asked about. */
const THOUGHT = new RegExp(String.raw`(?<!\p{L})(?:(?:if|wish|wished) (?:i|we)|(?:want(?:ed)?|hop(?:e|ed|ing)|plan(?:ned|ning)?) to|wanna|should (?:i|we)|(?:i|we) will|(?:i|we)'ll|gonna|(?:i'm|we're) going to|(?:thinking|dreaming) (?:of|about)|(?:dream(?:ed|t)|had a (?:\p{L}+ )?dream)(?: that)?(?: (?:i|we))?|(?:movie|film|show|series|book|novel) (?:where|in which) .{1,30}|если(?: бы)?(?: (?:я|мы))?|хо(?:чу|тим|тела?|тели)(?: бы)?|хочется|мечта(?:ю|ем|ла?)|планиру(?:ю|ем)|собира(?:юсь|емся)|дума(?:ю|ем) (?:о|об|про)(?: том)?(?: чтобы)?|(?:при)?снил(?:ось|ся)(?: сон)?(?: (?:что|как|будто))?(?: (?:я|мы))?|(?:фильм|сериал|книг|роман)\p{L}* (?:где|в котор\p{L}+) .{1,30}) ${SMALL}`, 'u');
/** Said to be not so, right before it. */
const NOT_SO = new RegExp(String.raw`(?<!\p{L})(?:(?:did|have|has|had|wo)n'?t|never|(?:can|could)n?'?t afford to|decided (?:not to|against)|almost|nearly|не мо(?:гу|жем|г|гла|гли) (?:себе )?позволить(?: себе)?|(?<!если )не) ${SMALL}`, 'u');
/** "Dentist canceled" is no day I was there. */
const CALLED_OFF = word(String.raw`cancel\p{L}*|called off|postponed|rescheduled|отмен\p{L}+`);
/** «Думаю купить лодку»: the thinking, and then what for. */
const THINKS_TO = word(String.raw`дума(?:ю|ем) (?:\p{L}+ )?\p{L}+(?:ть|ти|чь)(?:ся)?`);
const A_LIST = /^(?:(?:my )?(?:goals?|to ?do|plans?|wish ?list|bucket list|resolutions?)|цели|планы?|список (?:дел|желаний)|мечты)(?: (?:for|на) [^:]{2,30})?:/iu;
const DONE = word(String.raw`finally|at last|did it|done|came true|✓|наконец|сбыл\p{L}+|получил\p{L}+|сделала?`);
/** What undoes what: bought and sold, begun and given up. */
const TURNS: [one: RegExp, other: RegExp][] = [
  [word(String.raw`buy|bought|buying|куп\p{L}+`), word(String.raw`sell|sold|selling|прода\p{L}+`)],
  [word(String.raw`start|started|begin|began|нача\p{L}+`), word(String.raw`stop|stopped|quit|gave up|брос\p{L}+|переста\p{L}+`)],
];

/** Whether a line of mine doesn't say I did what is asked: `parts` are the parts of it that are about that, each with what stands before the
 * first word that is asked for. */
export function didNot(q: string, text: string, parts: [part: string, before: string][]): boolean {
  const when = WHEN.test(q);
  if ((!when && !WHETHER.test(q)) || NO_DEED.test(q) || !parts.length) return false;
  if (TURNS.some(([one, other]) => (one.test(q) && !other.test(q) && other.test(text) && !one.test(text)) || (other.test(q) && !one.test(q) && one.test(text) && !other.test(text)))) return true;
  if (DONE.test(text)) return false;
  return A_LIST.test(text) || parts.every(([part, said]) => {
    const before = `${said.toLowerCase().replace(/ё/gu, 'е').replace(/[’`]/gu, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()} `;
    return (when && CALLED_OFF.test(part) && !CALLED_OFF.test(q)) || THOUGHT.test(before) || THINKS_TO.test(part) || (when && NOT_SO.test(before));
  });
}

const GOT_IT = /(?<!\p{L})(?:got|adopted|bought|buy|get|adopt|купил\p{L}*|взял\p{L}*|зав[её]л\p{L}*|купить|взять|завести)(?!\p{L})/giu;
/** "Dreamed I bought a boat", «лодку так и не купила»: how long I have had it isn't counted from there. */
export function neverGot(text: string): boolean {
  const all = [...text.matchAll(GOT_IT)];
  return all.length > 0 && !DONE.test(text) && all.every(({ index }) => {
    const before = `${text.slice(Math.max(0, index - 200), index).split(/[.!?\n;]/u).pop()?.toLowerCase().replace(/ё/gu, 'е').replace(/[’`]/gu, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()} `;
    return THOUGHT.test(before) || NOT_SO.test(before) || /(?<!\p{L})(?:мечта\p{L}*|чуть|(?:did|have|had) not)(?: \p{L}+){0,2} $/u.test(before);
  });
}

const GAVE = '(?:gave|bought|sent|brought|lent|подарил\\p{L}*|дал[аи]?|отдал\\p{L}*|купил\\p{L}*|прислал\\p{L}*|прин[её]с\\p{L}*|привез\\p{L}*|прив[её]з|одолжил\\p{L}*)';
const WHO_GAVE_ME = new RegExp(`^(?:who|кто) (?:(?:мне|нам) ${GAVE}|${GAVE}(?!\\p{L}).*(?<!\\p{L})(?:me|us|мне|нам))(?!\\p{L})`, 'u');
/** With nobody named, «подарила» is I, and «подарили» somebody else. */
const I_GAVE = new RegExp(`(?<!\\p{L})(?:i|we|я|мы) (?:\\p{L}+ )?${GAVE}(?!\\p{L})|^\\P{L}*(?!\\p{L}+ли(?!\\p{L}))${GAVE}(?!\\p{L})`, 'iu');
/** "Who gave me the scarf" and "I gave Omar the scarf". `parts`: what I say about it. */
export const iGaveIt = (q: string, parts: string[]): boolean => WHO_GAVE_ME.test(q) && parts.length > 0 && parts.every((part) => I_GAVE.test(part) && !/(?<!\p{L})(?:me|us|my|мне|нам|меня|from|от)(?!\p{L})/iu.test(part));

const TO_ME = /^(?:(?:so|and|but) )?(?:when |why |where |how often )?did .+ me(?!\p{L})(?! (?:that|about|how|when|where|what|why|who|if)(?!\p{L}))|^(?:(?:а|и|ну) )?(?:когда |почему |где |как часто )?(?=.*(?:л|ла|ло|ли|лся|лась|помог|вез|нес|спас)(?!\p{L})).*(?<!\p{L})(?:меня|мне)(?!\p{L})/u;
const OBJECT = "(?:to |at |with |for |on )?(?:me|us)(?!\\p{L})";
/** "When did Omar hit me" and Omar's own "he hit me again", "I hit my sister": there it was done to him, or to somebody else. `theirs`: the
 * parts of what they wrote about it, each from the word that says what was done, with the word before that. */
export function toOthers(q: string, theirs: { from: string; before: string }[]): boolean {
  return theirs.length > 0 && TO_ME.test(q) && theirs.every(({ from, before }) =>
    new RegExp(`^\\p{L}+ ${OBJECT}`, 'iu').test(from) || /^\p{L}+ (?:меня|мне|нас|нам)(?!\p{L})/iu.test(from) || /^(?:меня|мне|нас|нам)$/iu.test(before)
    || (/^(?:i|we|я|мы)$/iu.test(before) && /^\p{L}+ (?:(?:to|at|with|for|on) )?(?:(?:my|his|her|our) \p{L}+|him|her|them|(?:сво|мо)\p{L}+ \p{L}+|его|ему|е[её]|ей|их|им|сестр[уе]|брат[ау]|мам[уе]|пап[уе])(?!\p{L})/iu.test(from) && !/(?<!\p{L})(?:you|your|u|ты|тебя|тебе|вас|вам)(?!\p{L})/iu.test(from)));
}
