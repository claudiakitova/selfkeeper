// The question inside a longer message. People who dictate, or who type the way they would write a letter, say hello, tell what happened and
// then ask: "I had put the good platter away before the guests came. I looked in every cupboard. Where did it end up?" A search for all those
// words finds the guests and the cupboards, and "it" is nothing to search for. This reads out of the message what is asked, "Where did the good
// platter end up?", and the rules are given that. The page shows the message as it was typed.
//
// A message with one plain question in it is left alone, letter for letter, and so is one where it isn't clear what is asked: the list is
// empty then. What a message tells of me, a feeling or a danger, is looked for in the whole of it before (asked.ts: firstAnswer).
//
// In English and Russian. Phone-only.

import type { Marks } from './ask.ts';
import { asWords, PASTS as KNOWN } from './closest.ts';
import type { LeadLife } from './lead.ts';
import { kinWord, whosIn, type Who } from './relatives.ts';
import * as ru from './words.ts';

const [A, Z] = ['(?<!\\p{L})', '(?!\\p{L})'];
const re = (text: string, flags = 'iu') => new RegExp(text, flags);
const word = (list: string) => re(`${A}(?:${list})${Z}`);
/** Pasts that Ask reads elsewhere by their stem alone. */
const PASTS = new Map([...KNOWN, ...'told tell|said say|went go|came come|saw see|got get|made make|had have|put put|cut cut|let let|sat sit|read read|led lead|became become|hurt hurt|hit hit|shut shut|set set|knew know|laid lay|lay lie|meant mean|rang ring|rose rise|shot shoot|stuck stick|swept sweep|bit bite|hung hang|quit quit|died die|lied lie|tied tie'.split('|').map((pair) => pair.split(' ') as [string, string])]);
const tidy = (text: string): string => text.replace(/\s+/gu, ' ').replace(/\s+([,.?!])/gu, '$1').replace(/^[\s,.;:!?…–-]+|[\s,;:–-]+$/gu, '').trim();

// ---------- what is asked ----------

const ASKERS = 'what|which|who|whom|whose|when|where|why|how';
const HELPERS = "did|does|do|is|are|was|were|am|have|has|had|can|could|will|would|should|didn't|doesn't|don't|isn't|wasn't";
const TIED = '(?:(?:in|on|at|for|to|from|with|of|about|by|until|since) )?';
/** "What day did", "how many jars were", "whose turn is": the helper stands before the one who does it. */
const TURNED = re(`^${TIED}(?:(?:${ASKERS})(?:['’]?s|['’]?re)|(?:who|whom|when|where|why) (?:else |exactly |on earth )?(?:${HELPERS}|u|r)|(?:what|which|whose|how)(?: (?!(?:${HELPERS}|i|we|he|she|they|you|it|a|an)${Z})[\\p{L}\\d'’-]+){0,4}? (?:${HELPERS}|u|r))${Z}`);
/** "Who bought the boat", "how much for the boat", "what day". */
const BY_ITSELF = re(`^${TIED}(?:who (?!(?:i|we|he|she|they|you|it|knows|cares)${Z})\\p{L}+|which (?!(?:is|was|means)${Z})\\p{L}+ \\p{L}+|what (?:happened|made|helped|else)${Z}|(?:how (?:much|many|long|old|far|often)|(?:what|which) \\p{L}+|whose \\p{L}+)$|how (?:much|many) (?!(?:i|we|he|she|they|you|it)${Z}))`);
/** "Found it where", "the boat left when". */
const AT_THE_END = re(`^(?!(?:i|we) (?:know|remember|forgot)${Z})(?:\\S+ ){1,6}(?:what|who|when|where|why|how (?:much|many|long))$`);
const YES_NO = re(`^(?:(?:did|does|do|is|are|was|were|has|have|had|can|will|would|should|could|am|r) (?:i|you|u|we|he|she|it|they|there|this|that)|(?:did|does|is|are|was|were|has|will|can) (?!(?:the|a|an|my|our|some|not)${Z})\\p{L}+ \\p{L}+)${Z}`);
const EXCLAIMED = re(`^(?:what (?:a|an)|how (?!(?:much|many|long|old|far|often|big|tall|heavy|soon|late|early|do|did|does|is|was|are|were|can|come|to|will|should|would|could|has|have|had|am)${Z})\\p{L}+)${Z}`);

const ASKERS_RU = 'что|чего|чему|чем|кто|кого|кому|кем|ком|где|куда|откуда|когда|почему|зачем|отчего|как|как(?:ой|ая|ое|ие|ого|ую|им|их|ом)|чей|чья|чье|чьи|сколько|скольки|поч[её]м';
const TIED_RU = '(?:(?:в|во|на|с|со|к|ко|у|о|об|от|до|за|из|по|для|под|через) )?';
const ASKS_RU = re(`^${TIED_RU}(?:${ASKERS_RU})${Z}`);
/** «Как же я устала», «какая красота», «что-то холодно»: no question. */
const EXCLAIMED_RU = re(`^(?:как (?:же|хорошо|жаль|жалко|грустно|красиво|всегда|обычно|будто|раз)|какая (?:красота|прелесть)|как(?:ой|ая) (?:же|ужас)|что[ -](?:то|нибудь)|как[ -]то|когда[ -]то|где[ -]то|кто[ -]то)${Z}`);

/** Whether a piece of a message asks, by its words alone. `sure`: with a question word. */
function asks(piece: string): 'sure' | 'maybe' | null {
  const said = piece.replace(/[’‘`]/gu, "'").replace(/[.?!…\s]+$/u, '');
  if (ru.isCyrillic(said)) {
    if (EXCLAIMED_RU.test(said)) return null;
    if (ASKS_RU.test(said)) return /^(?:когда|как|где|что|чем)(?!\p{L})[^?]*,/iu.test(said) && !/\?\s*$/u.test(piece) && !/^(?:что|как|где) (?:мне|нам|я|мы|у)(?!\p{L})/iu.test(said) ? 'maybe' : 'sure';
    return /\?\s*$/u.test(piece) ? 'maybe' : null;
  }
  if (EXCLAIMED.test(said)) return null;
  if (TURNED.test(said) || BY_ITSELF.test(said)) return 'sure';
  if (/\?\s*$/u.test(piece) && re(`^${TIED}(?:${ASKERS})${Z}`).test(said)) return 'sure';
  if (AT_THE_END.test(said)) return 'sure';
  return YES_NO.test(said) || /\?\s*$/u.test(piece) ? 'maybe' : null;
}

// ---------- what goes ----------

const MACHINE = "(?:(?:hey|ok|okay|hi|hello),? )?(?:siri|alexa|google|cortana|bixby|computer|selfkeeper)|(?:(?:окей|ок|привет|слушай|эй),? )?(?:сири|алиса|маруся|салют|гугл|афина)";
const HELLO = "(?:hello|hi|hey|good (?:morning|afternoon|evening|day)|dear|excuse me|excuse my english|sorry to (?:bother|trouble) you|sorry|pardon me|thank you|thanks|алло|привет|здравствуй(?:те)?|добр(?:ое|ый) (?:утро|день|вечер)|извини(?:те)?|простите|спасибо)";
const TO_WHOM = '(?:there|again|dear|miss|sir|madam|my dear|friend|everyone|всем|еще раз|ещё раз|девушка|снова|опять)';
const ASIDE = '(?:quick question|one (?:more|last) question|(?:my |the |one |last )?question(?: (?:is|for you))?|testing|test|(?:так,? )?тестирую|проверка|(?:еще |ещё |последний |один )*вопрос(?: на сегодня| такой)?)';
/** What stands before the question and asks nothing, taken off again and again. */
const BEFORE = [
  re(`^(?:${MACHINE})(?=[,.!:]? (?:а |и |ну |please |can |could )*(?:${TIED}(?:(?:${ASKERS})s?|${HELPERS})|${TIED_RU}(?:${ASKERS_RU})|напомни|подскажи|скажи|tell|remind)${Z})[,.!:]?`),
  re(`^${HELLO}(?:,? ${TO_WHOM})*${Z}[,.!:]*`), re(`^(?:miss|ma'am|sir|девушка)[, ]+`), re(`^${ASIDE}${Z}[,.!:]*`),
  re("^(?:please|pls|well|now|so|ok|okay|oh|um|uh|also|then|and|but|anyway|listen|ну|а|и|так|вот|но|слушай|кстати|пожалуйста|будьте добры|будь добра?|скажи(?:те)?|подскажи(?:те)?|напомни(?:те)?)(?!\\p{L})(?: мне(?!\\p{L}))?[, ]+"),
  re(`^(?:(?:can|could|would|will) you (?:please |kindly )?(?:tell|remind|show) me|(?:please )?(?:tell|remind) me)[, ]+(?=(?:${HELPERS}|my|i)${Z})`),
  re("^(?:(?:can|could|would|will) you (?:please |kindly )?(?:tell|remind|show) me|(?:please )?(?:tell|remind) me|do you (?:know|remember)|i (?:just )?(?:want|need|would like|'d like|wanna) to know|i wonder|(?:i )?(?:can't|cannot|cant|don't|dont) (?:(?:for the life of me|quite|even|really) )*(?:remember|recall)|i (?:forgot|forget)|не (?:помню|могу вспомнить)|забыл[аи]?|хочу (?:узнать|вспомнить))[, ]+(?=(?:about |that )?(?:" + `${TIED}(?:${ASKERS})s?|${TIED_RU}(?:${ASKERS_RU})` + ')(?!\\p{L}))'),
];
/** What stands after it. */
const AFTER = [
  // not in "what did I forget" and "who did say thank you"
  re("(?<!(?:^|\\s)(?:did|do|does|to|say|says|said))[, ]+(?:please and thank you|thank you(?: (?:so much|very much|in advance|dear))?|thanks(?: in advance)?|please|pls|if you (?:please|can|have (?:it|that|one)|know|don't mind)|if it(?:'s| is) not too much trouble|i mean|(?:i )?(?:can't|cannot|cant|don't) (?:for the life of me |quite |even |really )?(?:remember|recall)(?: (?:it|that|now|anymore|exactly))?|i (?:forgot|forget)(?: (?:it|that))?|спасибо(?: (?:заранее|большое))?|заранее спасибо|(?:напомни|подскажи|скажи)(?:те)?(?: мне)?(?: пожалуйста)?|пожалуйста|хоть убей|дословно)[\\s.!?]*$"), re(', (?:я )?(?:(?:уже|что-то|никак) )?(?:не (?:помню|могу вспомнить)|забыл[аи]?)[\\s.!?]*$'),
  re(' а то(?!\\p{L}).{2,60}$'), re(',? (?:уже )?(?:второй|третий|пятый|десятый|сотый) раз спрашиваю[\\s.!]*$'),
  // ", I have to answer him", ", for the form", ", with the year": why it is asked, and how it is to be told
  re(",(?: (?:and|but|because|so))? (?:i(?:'m|'ve|'d)?|it's|it was|she|he|they|we) (?!(?:and|or) )[^?]*$"), re(', (?:for|with) (?:the|a|my|an) [^,?]{2,40}[.]?$'), re('(?<=(?:\\S+ ){2}\\S+), (?:(?:но|а|ведь) )?(?:он|она|они|я|мы|это)(?: же| ведь| уже)? (?!(?:и|или) )[^?]*$'),
];
/** Sentences that say how it is to be answered, or that I don't know: none of them holds the thing. */
const SAYS_NOTHING = re(`^(?:${MACHINE}|exactly|urgent(?:ly)?|word for word|дословно|срочно|точно|this is (?!(?:the|a|an|my|about|for|what|how|not|why)${Z})[^,.]{2,40}|it(?:'s| is) (?:me|\\p{L}+ again)(?!\\p{L}).*|again|please|you (?:are|can|never|always|know) .*|i (?:keep|kept) (?:thinking|forgetting).*|i (?:can't|cannot|don't|forgot|forget)(?: \\p{L}+){0,3}|(?:это )?(?:снова|опять)(?: я)?|не помню.*|забыл[аи]?.*)[\\s.!]*$`, 'iu');

const strip = (piece: string, list: RegExp[]): string => {
  let left = tidy(piece);
  for (let n = 0; n < 6; n++) {
    const next = list.reduce((text, one) => { const cut = tidy(text.replace(one, ' ')); return cut.includes(' ') || /\p{L}{2}/u.test(cut) || list === BEFORE ? cut : text; }, left);
    if (next === left) break;
    left = next;
  }
  return left;
};

// ---------- a message in pieces ----------

const SHORTENED = /(?:^|\s)(?:mr|mrs|ms|dr|st|jr|sr|prof|mt|vs|approx|г|ул|им|т|д|тыс|руб|кв|ст|стр|обл|пер|др|пр)\.$|(?:^|\s|\.)(?:\p{Lu}|[Мм]р|Mr|Mrs|Ms|Dr|St)\.$/u;
/** "When the shop closed, where did we buy bread": one question, with its time first. */
const WHILE = re(`^(?:when(?! (?:${HELPERS})${Z})|while|after|before|since|until|once|когда|после|пока|до|перед)${Z}`);
type Piece = { text: string; /** it was a sentence of its own, and not a part after a comma */ whole: boolean };
/** Where a question begins inside a sentence: after a comma, a colon or "and", or with nothing before it but what was told. */
function begins(before: string, rest: string, russian: boolean): boolean {
  const last = /([\p{L}'’]+)?([,:;–-]*)\s*$/u.exec(before);
  const [said, sign] = [(last?.[1] ?? '').toLowerCase(), last?.[2] ?? ''];
  if (russian) {
    if (!ASKS_RU.test(rest) || EXCLAIMED_RU.test(rest)) return false;
    if (sign.includes(':')) return true;
    if (/^(?:а|но)$/u.test(said)) return !/^когда(?!\p{L})[^?]*,/iu.test(rest);
    if (/^(?:спрашива(?:ет|ют)|спросил[аи]?|узнать|вспомнить|пойму|помню|знаю|интересно|вопрос)$/u.test(said)) return !/^(?:что|как)(?!\p{L})/iu.test(rest) || /^вопрос$/u.test(said);
    // «она сказала, что едет», «больше, чем вчера?», «город, где я жила?» and «в тот год, когда мы жили» aren't questions, «сарай закрыт, как мне войти» is
    return sign === ',' && (/^(?:сколько|поч[её]м|(?:как|где|куда|кому|что) (?:мне|нам)|за сколько|во сколько|какого числа|в каком|в какой)(?!\p{L})/iu.test(rest) || (/\?\s*$/u.test(rest) && !asks(strip(before, BEFORE)) && looksDone(said) && !/^(?:что|чтобы?|чем|как|когда)(?!\p{L})/iu.test(rest) && !WHILE.test(before))) && !/^(?:сказал[аи]?|сказать|говорит|знаю|помню|думаю|того|тот|та|те)$/u.test(said);
  }
  // "the man who was kind", "who turned the mattress": a "who" after somebody tells more of them
  const turned = (TURNED.test(rest) || (/^(?:but|or|and)$/u.test(said) && (/,\s*\p{L}+\s*$/u.test(before) || !asks(before)) && /^(?:was|is|did|does|do|were|are) (?:it|he|she|they|i|we) /iu.test(rest))) && !EXCLAIMED.test(rest) && !(/^(?:who|which|whose)(?!\p{L})/iu.test(rest) && !/^(?:and|asked|remember|know|recall|forget|forgot)$/u.test(said) && !(sign && asks(before) === null && thingOf(before)));
  if (sign.includes(':') || sign.includes(';')) return turned || BY_ITSELF.test(rest);
  if (sign.includes(',')) return turned && !WHILE.test(before);
  if (/^(?:and|but|so|or)$/u.test(said)) return turned;
  // "he wondered why did it stop", "I can't remember which year was that"; "I know what is going on" and "that's when did it" are told
  // "what did I search for when": the little word belongs to what stands before it
  if (re(`^${TIED.replace(')?', ')')}`).test(rest)) return false;
  return turned && !/^(?:know|knew|see|saw|that's|is|was|of|about|like|by|with|from|to|for|in|on|at|the|a|my)$/u.test(said) && !/(?:'s|’s)$/u.test(rest.split(' ')[0]) && before.trim().split(' ').length > 3;
}
function piecesOf(typed: string): Piece[] {
  const out: Piece[] = [];
  const sentences: string[] = [];
  for (const line of typed.split(/\n+/u)) for (const part of line.trim().split(/(?<=[.!?…]["”»)]*)\s+/u)) {
    const last = sentences[sentences.length - 1];
    if (last && SHORTENED.test(last)) sentences[sentences.length - 1] = `${last} ${part}`; else if (part.trim()) sentences.push(part.trim());
  }
  for (const sentence of sentences) {
    const russian = ru.isCyrillic(sentence);
    const words = sentence.split(/\s+/u);
    let from = 0;
    for (let i = 1; i < words.length; i++) {
      const [before, rest] = [words.slice(from, i).join(' '), words.slice(i).join(' ')];
      if (/^(?:(?:and|so|but|ok|okay|well|oh|hey|hi|please|а|и|ну|так|но|слушай|кстати|пожалуйста|привет)[, ]*)+$/iu.test(before) || !begins(before, rest, russian)) continue;
      // "What did I order and who brought it" is two questions; "when did I last see what is left" is one
      out.push({ text: before.replace(/[,:;–-]*(?:\s+(?:and|but|so|or|а|но))?\s*$/iu, ''), whole: from === 0 });
      from = i;
    }
    out.push({ text: words.slice(from).join(' '), whole: from === 0 });
  }
  return out.filter(({ text }) => /\p{L}/u.test(text));
}

// ---------- what it is about ----------

const SMALL_EN = new Set(("i we he she they it you me us him her them my our his their your its this that these those the a an some any no not and or but so if then than as of in on at to for from with by about into onto over under after before since until while when where which who whom whose what why how did do does is are was were am be been being have has had will would can could should may might must " +
  "away back out up down off again here there now today yesterday tomorrow somewhere anywhere everywhere never ever always just only also too very really still already once finally all both each every other another same one two three get got go went come came say said says tell told think know want need like would look looked put place way same first last such own " +
  "wants needs gets goes keeps comes tells asks thinks likes loves makes takes gives says knows looks seems feels works lives sits stands calls hopes means please thank thanks good long time times day days week weeks month months year years morning evening night summer winter spring fall life hour minute lot bit thing things").split(' '));
/** A word of time or a small one is no thing to ask about. */
const NO_THING = word("morning|evening|night|afternoon|day|week|weekend|month|year|summer|winter|spring|fall|autumn|time|moment|way|life|truth|end|beginning|middle|rest|same|other|one|lot|bit|kind|sort|whole|year's|god|soul|thing|something|matter|reason|story|people|memory|mind|heart|head|part|cash|money|attention|care|sense");
const DOES = (one: string): boolean => PASTS.has(one) || (/^\p{L}{3,}ed$/u.test(one) && !/eed$|^(?:shed|sled|bred)$/u.test(one));
/** "my green coat", "the good platter", "Dad's tools": where they stand in what was told. `after`: the little word before it. */
type Phrase = { text: string; after: string; own: boolean; many: boolean };
const PLACED = /^(?:in|on|at|from|to|near|behind|under|into|by|inside|before|after|during|since|until|for|with|about|of)$/u;
function phrasesOf(told: string): Phrase[] {
  const out: (Phrase & { end: number })[] = [];
  const words = told.split(/\s+/u);
  const bareOf = (i: number): string => (words[i] ?? '').replace(/[^\p{L}\d'’-]/gu, '').toLowerCase();
  for (let i = 0; i < words.length; i++) {
    const [first, open] = [words[i].replace(/[^\p{L}'’]/gu, ''), !/[,.;:!?]$/u.test(words[i])];
    const own = /^(?:my|our|his|her|their)$/iu.test(first) || (/\p{L}['’]s$/u.test(first) && !/^(?:it|that|there|here|he|she|what|who|let)['’]s$/iu.test(first));
    const small = /^(?:the|a|an|some|this|that|these|those)$/iu.test(first);
    // "I baked bread today": the bare word after what was done
    const bare = !own && !small && i > 0 && !SMALL_EN.has(bareOf(i)) && !DOES(bareOf(i)) && !/ly$/u.test(first) && (DOES(bareOf(i - 1)) || (/^(?:up|out|down|away)$/u.test(bareOf(i - 1)) && DOES(bareOf(i - 2)))) && bareOf(i).length > 2;
    if (!bare && (!open || !(own || small))) continue;
    const its: string[] = bare ? [words[i].replace(/[,.;:!?]+$/u, '')] : [];
    if (!bare || open) for (let j = i + 1; j < words.length && its.length < 4; j++) {
      const one = bareOf(j);
      if (!one || (SMALL_EN.has(one) && !(its.length === 0 && /^(?:good|long|first|last|other|own)$/u.test(one))) || (its.length > 0 && (DOES(one) || (/[^s]s$/u.test(one) && SOMEBODY.test(its[its.length - 1]))))) break;
      its.push(words[j].replace(/[,.;:!?]+$/u, ''));
      if (/[,.;:!?]$/u.test(words[j])) break;
    }
    const text = its.join(' ');
    if (!its.length || NO_THING.test(its[its.length - 1]) || /^(?:good|long|first|last|other|own)$/iu.test(text)) continue;
    const end = i + its.length + (bare ? 0 : 1);
    const last = out[out.length - 1];
    // "the key to the shed", "the tax on my car" is one thing
    if (last && i === last.end + 1 && /^(?:to|of|for|on)$/u.test(bareOf(i - 1)) && !/[,.;:!?]$/u.test(words[last.end - 1]) && !bare) { last.text = `${last.text} ${bareOf(i - 1)} ${words[i]} ${text}`; last.end = end; }
    // "take it off the shelf" says where from, "took off my coat" what
    else out.push({ text: bare ? text : `${words[i]} ${text}`, after: bare ? '' : bareOf(i - 1) === 'off' && /^(?:it|them|him|her)$/u.test(bareOf(i - 2)) ? 'from' : bareOf(i - 1), own, many: /[^s'’]s$/u.test(text) || word('people|children|kids|scissors|pants|glasses|papers').test(text), end });
    i = end - 1;
  }
  return out;
}

/** Only names what it is about: "Dad's tools", "the roofer", «лодка». The part before a comma or "who", when the rest tells more of it. */
function thingOf(told: string): string | null {
  const said = tidy(told).replace(/^(?:about|it's about|про|насч[её]т) /iu, '').replace(/[.!?…]+$/u, '').replace(/,? i mean$/iu, '');
  if (SAYS_NOTHING.test(said)) return null;
  const head = tidy(said.split(/,| (?:who|which|when|after|where|because|котор\p{L}+|где|когда)(?!\p{L})| that (?=(?:i|we|he|she|they|it|you|was|is|has|had)(?!\p{L}))/iu)[0]);
  return [said, head].find(onlyNames) ?? null;
}
function onlyNames(text: string): boolean {
  if (ASKS_RU.test(text) || EXCLAIMED.test(text) || TURNED.test(text)) return false;
  const words = text.toLowerCase().replace(/[’‘`]/gu, "'").replace(/,/gu, '').split(' ');
  if (!text || words.length > 9 || /^(?:some|nobody|everybody|everyone|somebody|someone|no|another|when|if|because|say) /iu.test(text)) return false;
  if (ru.isCyrillic(text)) return !words.some((one) => looksDone(one) || /^(?:я|мы|он|она|они|мне|меня|нет|не|был\p{L}?|есть|надо|нужно|могу|никто|всем)$/u.test(one)) && words.some((one) => one.length > 2 && !ru.SMALL.has(one) && !IDLE_RU.test(one));
  if (words.some((one, i) => /^(?:i|i'm|i've|im|we|he|she|they|you|u|it|it's|its|is|are|was|were|am|did|do|does|have|has|had|will|would|can|could|should|please|not|never|always|don't|dont|says|wants|let|got|gotta|r)$/u.test(one) || (i > 0 && DOES(one) && !/^(?:my|the|a|an|our)$/u.test(words[i - 1])))) return false;
  return words.some((one) => !SMALL_EN.has(one) && one.length > 2);
}
/** A Russian word that is a verb, as far as its ending tells. */
const looksDone = (one: string): boolean => (ru.looksLikePast(one) && one.length > 3) || /^(?:на|по|при|у|во|вы|за|со|про|до|пере|подо|ото)?ш(?:[её]л|ла|ли)$/u.test(one) || /(?:[аеиоуыя]л(?:ся|ась|ись)|(?:ть|ться|тся|шь|ете|ите|аю|яю|рю|влю|блю|плю|ет|ют|ут|ят|ишься|юсь|усь))$|^(?!(?:креди|визи|ауди|бронхи|гастри|артри|лими|транзи|магни|грани)т$)\p{L}{3,}ит$/u.test(one) && one.length > 3 && !/^(?:билет|обед|паспорт|совет|пакет|предмет|кабинет|портрет|букет|интернет|туалет|браслет|кровать|тетрадь|мать|часть|смерть|площадь|дверь|печать|скатерть|шерсть)$/u.test(one);
const IDLE_RU = word('летом|зимой|осенью|весной|утром|вечером|ночью|дн[её]м|вчера|сегодня|завтра|потом|теперь|сейчас|тогда|очень|просто|давно|недавно|опять|снова|такие|такой|такая|такое|чтобы|чтоб|который|которая|которые|себе|раз|год|года|году|неделю|неделе|месяц|месяце|день|время|куда-то|где-то|везде|нигде|ничего|никак|уже|потому|поэтому|пожалуйста');
/** «Ключи от дачи» out of «я ключи от дачи переложила»: the words that stand together and are no verbs. */
function phrasesRu(told: string): Phrase[] {
  const out: Phrase[] = [];
  for (const part of told.split(/[,.;:!?()]+/u)) {
    let its: string[] = [];
    let after = '';
    const close = () => {
      while (its.length && TIE_RU.test(its[its.length - 1])) its.pop();
      if (its.length) out.push({ text: its.join(' '), after, own: /^(?:мо\p{L}{1,2}|наш(?![её]?л)\p{L}*|сво\p{L}{1,3})$/iu.test(its[0]), many: /[иы]$/u.test(its.find((one) => !/^(?:мо\p{L}|наш\p{L}|сво\p{L})$/iu.test(one)) ?? '') });
      [its, after] = [[], ''];
    };
    for (const one of part.trim().split(/\s+/u)) {
      const small = one.toLowerCase().replace(/ё/gu, 'е');
      if (TIE_RU.test(small)) { if (its.length) its.push(one); else after = small; continue; }
      if (small.length < 3 || (ru.SMALL.has(small) && !/^(?:мо\p{L}{1,2}|наш(?![её]?л)\p{L}*)$/u.test(small)) || IDLE_RU.test(small) || looksDone(small)) { close(); continue; }
      its.push(one);
      if (its.length > 4) close();
    }
    close();
  }
  return out.filter(({ text }) => !/^(?:мо\p{L}{1,2}|наш(?![её]?л)\p{L}*)$/iu.test(text));
}
const TIE_RU = /^(?:в|во|на|с|со|к|ко|у|о|об|от|до|за|из|по|для|под|через|над|при)$/iu;

const SHE: readonly string[] = ['daughter', 'sister', 'mom', 'wife', 'grandma', 'niece', 'aunt', 'granddaughter'];
const HE: readonly string[] = ['son', 'brother', 'dad', 'husband', 'grandpa', 'nephew', 'uncle', 'grandson'];
const SOMEBODY = word("man|woman|lady|guy|girl|boy|baby|cat|dog|doctor|vet|nurse|teacher|plumber|neighbou?r|landlord|landlady|boss|friend|coach|driver|kid|child|granddaughter|grandson|great-granddaughter|puppy|kitten|horse|roommate|coworker|dentist|therapist|lawyer|electrician|mechanic|barber|hairdresser|accountant|priest|pastor|singer|painter|carpenter|manager|horse|cow|parrot|врач|сосед|соседка|начальни[кц]\\p{L}*|кот|кошка|собака|п[её]с|мастер|подруга|друг|учитель\\p{L}*|тренер|малыш|реб[её]нок|коллега|сантехник|электрик|хозяйка|хозяин");

/** Everybody a piece names, but for me, and for "she" and a town after "to", which are names in some line too. */
function namedIn(piece: string, life: LeadLife, marks: Marks): Who[] {
  const words = asWords(piece).split(' ');
  return whosIn(words, life, marks).filter((who) => !who.me && !SMALL_EN.has(who.said) && !ru.SMALL.has(who.said) && !(!who.name && !who.kin && /^(?:to|in|into|near|в|во|из|на)$/u.test(words[who.from - 1] ?? '')));
}
/** Who "he" or "she" is: the last one named before who can be. */
function whoIs(told: string[], female: boolean | null, life: LeadLife, marks: Marks, unnamed: boolean): string | null {
  for (const one of [...told].reverse()) {
    const its = namedIn(one, life, marks).filter((who) => !(who.kin && female !== null && (female ? HE : SHE).includes(who.kin)));
    // somebody I write with, then a name («my brother Karl»), then one of my family
    const best = its.filter((who) => !who.of && who.name && !who.kin).pop() ?? its.filter((who) => !who.kin && re(`\\p{Lu}${who.said.replace(/'s$/u, '').slice(1)}`, 'u').test(one)).pop() ?? its.filter((who) => !who.of).pop() ?? its.pop();
    const phrase = (ru.isCyrillic(one) ? phrasesRu(one) : phrasesOf(one)).filter(({ text }) => SOMEBODY.test(text)).pop();
    // "what was his name" is asked of somebody I didn't name: the roofer, and not Dad who called him
    if (best && !(unnamed && phrase)) return calledIn(best, one);
    const thing = thingOf(one);
    if (thing && SOMEBODY.test(thing)) return thing.replace(/^(?:that|this) /iu, 'the ');
    if (phrase) return re(`^.*?${SOMEBODY.source}(?=['’]s )`).exec(phrase.text)?.[0] ?? phrase.text;
    // "Biscuit is asleep on my foot": a name at the beginning, of whoever it is
    const name = /^(\p{Lu}\p{Ll}{2,}) (?:is|was|has|had|wants|says|said|gets|went|came|will) /u.exec(tidy(one))?.[1];
    if (name && !SMALL_EN.has(name.toLowerCase()) && !/^(?:Everyone|Everybody|Someone|Somebody|Nobody|Everything|Something|Nothing|Mister|Money|Work)$/u.test(name)) return name;
  }
  return null;
}
/** As it was typed, with "my" before a family word. */
function calledIn(who: Who, told: string): string {
  const typed = told.split(/[^\p{L}'’-]+/u).find((one) => one.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/'s$/u, '') === who.said.replace(/'s$/u, ''))?.replace(/['’]s$/u, '') ?? who.said.replace(/'s$/u, '');
  if (!who.kin || who.name || ru.isCyrillic(typed) || /^\p{Lu}/u.test(typed)) return typed;
  // "my brother Karl", "my husband was Anton": the name says more
  return re(`${A}${typed},? (?:(?:was|is|named|called) )?(\\p{Lu}\\p{Ll}+)`, 'u').exec(told)?.[1] ?? `my ${typed}`;
}

/** "It", "they": what was named by itself, or else my own thing that was told of, before one that only says where or when. */
function whatIs(told: string[], many: boolean, but?: Phrase): Phrase | null {
  const things = told.map(thingOf).filter((one): one is string => one !== null);
  if (things.length) return { text: things[things.length - 1], after: '', own: true, many };
  const all = told.flatMap((one, n) => (ru.isCyrillic(one) ? phrasesRu(one) : phrasesOf(one)).filter(({ text }) => !kinWord(text.split(' ').pop() ?? '')).map((phrase, i) => ({ phrase, worth: (SOMEBODY.test(phrase.text.split(' ').pop() ?? '') ? -4 : 0) + (phrase.own ? 1.5 : 0) + (PLACED.test(phrase.after) || TIE_RU.test(phrase.after) ? 0 : 2) - (!phrase.after && one.startsWith(phrase.text) && !ru.isCyrillic(one) ? 1.2 : 0) + (phrase.many === many ? 1 : 0) - i * 0.3 + n * 0.5 })));
  return all.sort((a, b) => b.worth - a.worth).find(({ phrase }) => phrase.text !== but?.text)?.phrase ?? null;
}
/** In the middle of a sentence: "The lease" is "the lease", and "his watch", of nobody that is named, "the watch". */
const inside = (thing: string, whose = false): string => thing.replace(/^(?:The|That|This|My|Our|His|Her|Their|These|Those)(?!\p{L})/u, (one) => one.toLowerCase()).replace(whose ? /^(?:an?|some) (?=\p{L})/iu : /^(?:his|her|their|an?|some) (?=\p{L})/iu, 'the ');

const owned = (name: string): string => (ru.isCyrillic(name) ? name : /s$/iu.test(name) ? `${name}'` : `${name}'s`);
const PERSON_EN = re(`${A}(?:(he|him)|(his)|(she)|(her|hers))${Z}`);
const PERSON_RU = re(`${A}(?:(он|его|него|ему|нему|ним|н[её]м)|(она|е[её]|не[её]|ей|ней|нею))${Z}`);
/** A living thing or a name that stands before "she" in the question itself: that is who she is. */
const standsBefore = (text: string): boolean => SOMEBODY.test(text) || /\s\p{Lu}\p{Ll}+/u.test(text);

/** What tells a question apart, and what every second one has. */
const PLAIN_WORDS = word("date|day|number|name|names|word|words|year|month|time|times|price|cost|much|many|old|long|big|first|last|end|finally|exactly|called|happen(?:ed)?|begin|began|start(?:ed)?|finish(?:ed)?|come|came|coming|going|back|left|give|gave|paid|pay|made|say|call|who|now|then|even|people|song|happened|день|дня|число|числа|году|год|дата|имя|зовут|звали|называется|называются|назывался|называлась|цена|стоит|стоил[аио]?|было|был|была|были|это|потом|сейчас|отдал[аи]?");
const tells_ = (question: string): number => question.toLowerCase().split(/[^\p{L}\d'’-]+/u).filter((one) => one.length > 2 && !SMALL_EN.has(one) && !ru.SMALL.has(one) && !PLAIN_WORDS.test(one) && !ASKS_RU.test(one)).length;

/** "I sang", "Vera moved": "did I sing", "did Vera move". */
function base(one: string): string {
  const low = one.toLowerCase();
  const known = PASTS.get(low);
  if (known) return known;
  if (/ied$/u.test(low)) return `${low.slice(0, -3)}y`;
  const cut = low.replace(/ed$/u, '');
  if (cut === low) return low;
  if (/([bdgmnprt])\1$/u.test(cut)) return cut.slice(0, -1);
  return /(?:[^aeiou][aeiou][bcgksvz]|[aeiou][cgsvz]|[lr]v|bl|dl|gl|pl|tl|[^aeiou]u[lmrt]|[^aeiou]i[lmrt]|[^aeiou]o[lmrtk]|[^aeiou]a[lmrtk])$/u.test(cut) ? `${cut}e` : cut;
}
const DOER = "((?:[Ii]|[Ww]e|[Hh]e|[Ss]he|[Tt]hey|[Ii]t)|(?:[Mm]y|[Oo]ur|[Tt]he|[Hh]is|[Hh]er|[Tt]heir) \\p{L}+(?: \\p{Lu}\\p{L}+)?|\\p{Lu}\\p{L}+(?: \\p{Lu}\\p{L}+)?)";
const DID = re(`^${DOER} (?:(?:finally|first|just|also|then|once) )?(\\p{L}+) ?(.*)$`, 'u');
const HELPED = re(`^${DOER} (is|was|are|were|will|can|has|had|have) (.+)$`, 'u');
/** Who did it, in the middle of a sentence: "The vet came" is "when did the vet come". */
const doer = (one: string): string => one.replace(/^(?:The|My|Our|His|Her|Their|We|He|She|They|It)(?!\p{L})/u, (first) => first.toLowerCase());
/** "What was it the coach called us", "when is it I start", "who was it that called": the same without "was it". */
const WAS_IT = re(`^((?:${ASKERS})(?: \\p{L}+){0,2}) (?:is|was) it (?:that |who )?(.+)$`);
function lessIt(question: string): string {
  const its = WAS_IT.exec(question);
  if (!its) return question;
  const [, ask, rest] = its;
  const helped = re("^(i|we|he|she|they|you)(?:'(m|re|s)| (am|is|are|was|were|can|will|had|have|has)) (.+)$").exec(rest);
  if (helped) return `${ask} ${helped[3] ?? (helped[2] === 'm' ? 'am' : helped[2] === 're' ? 'are' : 'is')} ${helped[1]} ${helped[4]}`;
  const did = DID.exec(rest);
  if (did && DOES(did[2].toLowerCase())) return `${ask} did ${doer(did[1])} ${base(did[2])}${did[3] ? ` ${did[3]}` : ''}`;
  if (did && /^(?:i|we|they|you)$/iu.test(did[1])) return `${ask} do ${rest}`;
  return /^who$/iu.test(ask) && DOES(rest.split(' ')[0].toLowerCase()) ? `${ask} ${rest}` : question;
}
/** "When the shop was sold" put as a question: "when was the shop sold"; "the year he retired": "when did he retire". */
function turned(given: string): string {
  const question = lessIt(given);
  const said = / (?:on|for|of|at|in|to)$/iu.test(question) ? question : question.replace(re(`^(?:the|his|her|my) (?:day|date|year|month|time)(?: (?:when|that))? (?=${DOER} \\p{L}+)`), 'when ');
  const its = re(`^(${TIED}(?:when|where|why|how|what (?:day|year|month|time|date)|which \\p{L}+|how (?:much|long|many \\p{L}+)|what)) (.+)$`).exec(said);
  if (!its || TURNED.test(said)) return said;
  const helped = HELPED.exec(its[2]);
  if (helped) return `${its[1]} ${helped[2]} ${helped[1]} ${helped[3]}`;
  const did = DID.exec(its[2]);
  return did && DOES(did[2].toLowerCase()) ? `${its[1]} did ${doer(did[1])} ${base(did[2])}${did[3] ? ` ${did[3]}` : ''}` : said;
}

/** "When was that", «когда это было»: the thing told before, asked for its time. */
const THAT = re("^(?:when|what (?:day|date|year|month)|which (?:day|year|month)|how long ago) (?:was|did) (?:that|it|this)(?: (?:happen|be))?$|^(?:which|what) (?:day|year|month) (?:that|it) was$");
const THAT_RU = re('^(?:когда|в каком (?:году|месяце)|какого числа) (?:же )?(?:это|все это|такое) (?:было|случилось|произошло)$|^когда же это$');
function whenOfIt(told: string[], russian: boolean, by = russian ? 'когда' : 'when'): string | null {
  for (const one of told) {
    const said = strip(one, AFTER).replace(/[.!…]+$/u, '');
    if (russian) { if (said.split(' ').some((each) => looksDone(each.toLowerCase()))) return `${by} ${said.split(',')[0]}`; continue; }
    const did = DID.exec(said.split(/,/u)[0]);
    if (did && DOES(did[2].toLowerCase())) return `${by} did ${doer(did[1])} ${base(did[2])}${did[3] ? ` ${did[3]}` : ''}`;
  }
  return null;
}

const NEEDS = re(`^(?:i|we|they|he|she|the \\p{L}+) (?:need|want|am looking for|'m looking for|would like|'d like|have to have)s? ((?:the|his|her|my) (?:exact )?(?:day|date|year|name|number|address|price|time|recipe|size|word|words)${Z}.*)$`);
const FACT = re(`^(?:the|his|her|my|\\p{L}+['’]s) (?:exact )?(?:day|date|year|name|number|address|price|recipe|size|word|birthday)${Z}`);
/** "They want to know when he moved in", "I tell them where the key is". */
const INSIDE = re(`(?:${A}(?:line|blank|box|space|question|asks?|asked|ask me|asks me|asked me|tell them|tell her|tell him|to know|remember|forget|forgot|wonder(?:ing)?|спрашива(?:ет|ют)|спросил[аи]?|узнать|вспомнить)${Z})(?: (?:for|about|me|мне|меня))?,? (${TIED}(?:${ASKERS}|how (?:much|many))${Z} .+|${TIED_RU}(?:${ASKERS_RU})${Z} .+)$|, ((?:what|where|when|who|how) (?:i|we|he|she|they|it) (?:was|were|is|had|did|\\p{L}+ed) .+)$`);
/** "for the form", "for the visa": why the fact is needed. */
const FOR_IT = re(` for (?:the|my|a|his|her) (?:\\p{L}+ )?(?:forms?|cards?|papers?|paperwork|stone|clinic|nurse|doctor|insurance|accountant|application|book|records?|invitations?|taxes)$`);
const WANTED = re("(?:i (?:would like|want|need|have|'d like|should|used|can't|cannot|don't|forgot|put|lost|must)|не (?:помню|могу|знаю)|надо|нужно|хочу|забыл[аи]?|потерял[аи]?)(?!\\p{L})");
const REQUEST = re("^(?:\\S+,? ){0,3}?(?:подскажи(?:те)?|(?:can|could|would|will) you (?:please |kindly )?(?:tell|remind) me (?:my|i)|(?:tell|remind) me my)(?!\\p{L})");
/** "Forty chairs or less", «в мае или нет»: which of the two is asked, without a question word. */
const EITHER = /(?<!\p{L})(?:or (?:more|less|not|no|never)|или (?:нет|больше|меньше))$/iu;

/** What it is, where the question has only "it": "Olga changed where she works. What is it now?" */
const WHAT_IS_IT = /^(?:what|where|who|when) (?:is|was) (?:it|that)( now| again| today)?$/iu;
const TOLD_WHAT = re(`(?:${A}(?:changed|forgot|lost|asked|told|said|decided|knew|know|remember)${Z}).* ((?:what|where|who|when) (?:he|she|they|i|we|it|\\p{L}+) (?:is|was|are|were|will|\\p{L}+(?:s|ed)) .+)$`);
/** "How many was it", "how long was that": counted of what was told. */
const HOW_IT_WAS = /^how (many|long|much)(?: (?:was|is|were) (?:it|that))?$/iu;
const UNITS = word('years|months|weeks|days|times|hours|pounds|miles|jars|people|dollars');

/** Whether a question still points at something that stands outside of it. */
const AWAY = re(`${A}(?:it|(?:over |up |down |in |out |back )?there|(?:was|is|about|did|like) that)$`);
const AWAY_RU = re(`${A}(?:это|этого|этим|об этом|там|туда|оттуда|тогда)(?: было| была| были)?$`);
const pointsAway = (said: string, russian: boolean): boolean => (russian ? AWAY_RU : AWAY).test(said.replace(/ (?:now|again|today|last|теперь|сейчас|опять)$/iu, ''));
/** The question with what it points at said by its name, and what it is about, when it says too little by itself. `told`: the pieces before it;
 * `later`: what was only named after it, "who gets the boat. grandpa's". `goesOn`: another question came before the message, and may say who
 * "his" is (followup.ts). `joined`: the question stands in one sentence with what was told. */
function filled(question: string, told: string[], later: string[], life: LeadLife, marks: Marks, goesOn: boolean, joined: boolean): string | null {
  const russian = ru.isCyrillic(question);
  if (!told.length && !later.length) return question;
  let said = question;
  const all = [...later, ...told];
  if ((russian ? THAT_RU : THAT).test(said)) { const when = whenOfIt(told, russian); if (when) return when; }
  const how = russian ? null : HOW_IT_WAS.exec(said);
  if (how && /(?:it|that)$/iu.test(said)) {
    const unit = how[1].toLowerCase() === 'many' ? UNITS.exec(told.join(' '))?.[0] : undefined;
    const did = whenOfIt(told, false, unit ? `how many ${unit}` : how[1].toLowerCase() === 'many' ? 'how long' : `how ${how[1]}`);
    if (did && (unit || how[1].toLowerCase() === 'long')) return did.replace(/ (?:for )?a (?:long|good) (?:time|while)$/iu, '');
  }
  const what = russian ? null : WHAT_IS_IT.exec(said);
  const itsWhat = what && told.map((one) => TOLD_WHAT.exec(one)?.[1]).filter(Boolean).pop();
  if (what && itsWhat) said = `${turned(itsWhat)}${what[1] ?? ''}`;

  let used = false;
  const put = (from: RegExp, name: string): void => { used = true; said = said.replace(from, () => inside(name, goesOn)); };
  const things = all.map(thingOf).filter((one): one is string => one !== null);
  const person = (russian ? PERSON_RU : PERSON_EN).exec(said);
  const before = person ? said.slice(0, person.index).replace(/^\S+/u, '') : '';
  // «сколько брат за него заплатил»: my brother paid it for something else
  const forIt = russian && !!person && /^н/iu.test(person[0]) && /(?<!\p{L})(?:за|на|про|в|из|от|о)$/iu.test(before.trim());
  if (person && (forIt || !standsBefore(before))) {
    const female = russian ? !!person[2] : !!(person[3] || person[4]);
    const asked = told.find((one) => /^who(?!\p{L})/iu.test(one));
    // a Russian thing is he or she too: «лодка. кому я ее продала»
    const who = asked ? 'they' : whoIs(all, female, life, marks, word('name|named|called|зовут|звали|имя').test(said));
    const own = russian ? things.filter((one) => !kinWord(one.split(' ')[0]) && !SOMEBODY.test(one.split(' ')[0]) && !namedIn(one.split(' ')[0], life, marks).length) : [];
    const name = forIt ? (own[own.length - 1] ?? whatIs(all, false)?.text ?? null) : own.length ? own[own.length - 1] : who ?? (russian ? (whatIs(all, false)?.text ?? null) : null);
    if (name && russian) put(re(PERSON_RU.source, 'giu'), name);
    else if (name) {
      // "her" before a word is whose, and at the end or before a small word whom
      put(re(`${A}(?:his|hers|her(?= (?!(?:${[...SMALL_EN].join('|')})${Z})\\p{L}))${Z}`, 'giu'), name === 'they' ? 'their' : owned(name));
      put(re(`${A}(?:he|him|she|her)${Z}`, 'giu'), name);
    }
  }
  if (russian) {
    const it = person ? null : re(`${A}(?:это|этого|(их|им|они|ими|них))${Z}`).exec(said);
    const name = it && !/^(?:это|этого)$/iu.test(it[0]) ? whatIs(all, true)?.text : it ? things[things.length - 1] : null;
    if (it && name) put(re(`${A}${it[0]}${Z}`), name);
  } else {
    // "who was it that came", "how much is it to park", and "it" after its own thing
    const it = re(`${A}it${Z}`).exec(said);
    const idle = !it || re(`${A}(?:was|is) it (?:that|who|i|we|he|she|they|to|(?!called|named)\\p{L}+ed|came|gave)${Z}`).test(said) || phrasesOf(said.slice(0, it.index)).length > 0;
    const its = idle ? null : whatIs(all, false);
    if (its) put(re(`${A}it${Z}`), its.text);
    // "that" at the end, or before the verb: "who drives that now", "how many boxes that fills"
    const that = !its && re(`${A}that(?= (?:now|then|today|makes?|made|cost|come|came|last)${Z}|$)`).exec(said);
    const thatOne = that ? (whatIs(told.slice(-1), true) ?? whatIs(all, false)) : null;
    if (that && thatOne) put(re(`${A}that(?= (?:now|then|today|makes?|made|cost|come|came|last)${Z}|$)`), thatOne.text);
    const they = !its && re(`${A}(?:they|them)${Z}`).test(said) && !/^who(?!\p{L})/iu.test(told[told.length - 1] ?? '');
    const those = they ? whatIs(all, true) : null;
    if (those && (/[^s'’]s$/u.test(those.text) || word('people|children|scissors').test(those.text) || things.some((one) => one === those.text && word('people|children|scissors|\\p{L}+[^s]s').test(one)))) put(re(`${A}(?:they|them)${Z}`), those.text);
    const there = re(`${A}(?:over |up |down |in |out )?there(?=[?.!\\s]*$)`).exec(said);
    const place = there && all.flatMap(phrasesOf).filter(({ after }) => /^(?:in|on|at|to|near|behind|under|inside)$/u.test(after)).pop();
    if (there && place) put(re(`${A}${there[0]}$`), `${place.after === 'to' ? 'at' : place.after} ${place.text}`);
  }
  // "what was the number", "who drives the van after Hugo": what it is about is said beside it
  const has = new Set(asWords(said).split(' ').flatMap((one) => [one, one.replace(/(?:'s|s)$/u, '')]));
  const more = (text: string): boolean => asWords(text).split(' ').some((one) => one.length > 2 && !SMALL_EN.has(one) && !/^(?:mine|little|old|big|dear|own)$/u.test(one) && !has.has(one) && !has.has(one.replace(/(?:'s|s)$/u, '')));
  const thing = things[things.length - 1];
  if (thing && more(thing)) return `${said} ${inside(thing, goesOn)}`;
  // "I adore that film, when did I see it": what "it" is wasn't found, and without it the question asks for something else
  if (!used && pointsAway(said, russian)) return null;
  if (used || tells_(said) > (joined ? 1 : 0)) return said;
  if (russian && told.length) { const last = told[told.length - 1]; if (last.split(' ').length < 13 && more(last)) return `${said} ${last}`; }
  const near = whatIs(told, false);
  if (near && more(near.text)) {
    // "who do I call" after "the pipe burst in the cellar": what happened says more than where
    if (!russian && PLACED.test(near.after) && !/^from$/u.test(near.after)) { const event = told[told.length - 1].replace(/^(?:(?:and|so|but|say|if|when|because) )*(?:i|we|he|she|they)(?:'m|'ve)? (?:(?:was|am|have|had) )?/iu, ''); return `${said} ${event.split(/,| and /u)[0]}`; }
    const next = whatIs(told, false, near);
    return `${said} ${near.after === 'from' ? 'from ' : ''}${near.text}${next && !russian && more(next.text) ? ` ${next.after === 'from' ? 'from ' : ''}${next.text}` : ''}`;
  }
  const who = told.map((one) => namedIn(one, life, marks)[0]).filter(Boolean).pop();
  const last = told[told.length - 1];
  return who && last ? `${said} ${calledIn(who, last)}` : said;
}

/** What a longer message asks, in the words the rules can read, the first question first; empty when the message is to be read as it is. */
export function questionsIn(typed: string, life: LeadLife, marks: Marks, goesOn = false): string[] {
  const text = typed.replace(/[’‘`]/gu, "'").trim();
  const count = text.split(/\s+/u).length;
  if (count < 3 || count > 160) return [];
  const bare = (one: string): string => one.replace(/[.?!…\s]+$/u, '');
  const pieces = piecesOf(text).map(({ text: piece, whole }) => { const cut = bare(strip(piece, BEFORE)); return { whole, cut, kind: asks(/\?\s*$/u.test(piece) ? `${cut}?` : cut) ?? (EITHER.test(cut) ? 'maybe' as const : null) }; }).filter(({ cut }) => /\p{L}/u.test(cut));
  const only = pieces.length === 1 && [text, text.replace(/^[>\s]*(?:(?:and|so|but|ok|okay|well|oh|hey|hi|please|а|и|ну|так|но|слушай|кстати|пожалуйста|привет),? )+/iu, '')].some((one) => pieces[0].cut === bare(tidy(one))) ? pieces[0] : null;
  // one plain question, with nothing before or after it
  if (only?.kind && !AFTER.some((one) => one.test(only.cut))) return [];
  const sure = pieces.filter(({ kind }) => kind === 'sure');
  const asked = sure.length ? sure : pieces.filter(({ kind }) => kind === 'maybe');
  /** The question, once what it points at is said. */
  const whole = (its: string, one: (typeof pieces)[number], lead = ''): string | null => {
    const at = pieces.indexOf(one);
    const [told, after] = [pieces.slice(0, at), pieces.slice(at + 1)].map((some) => some.filter(({ cut }) => !SAYS_NOTHING.test(cut)).map(({ cut }) => cut));
    // what comes after the question tells why it is asked, unless it only names something: "who is singing at it. the wedding"
    const later = after.map((next) => strip(next, AFTER)).filter((next) => next.split(' ').length < 5 && thingOf(next) !== null);
    const said = filled(turned(strip(its, AFTER)), [...told, ...(lead ? [lead] : [])], told.some((past) => thingOf(past)) ? [] : later, life, marks, goesOn, !one.whole && !lead);
    return said === null ? null : tidy(said);
  };
  if (asked.length) {
    const said = asked.slice(0, 2).map((one) => whole(one.cut, one));
    return said.includes(null) ? [] : [...new Set(said)].filter((one): one is string => !!one && one !== bare(tidy(text)));
  }
  // nothing asks outright: the fact I need is named, or the question stands inside what I tell
  for (const one of pieces) {
    const within = INSIDE.exec(one.cut);
    const its = within?.[1] ?? within?.[2] ?? NEEDS.exec(one.cut)?.[1] ?? (FACT.test(one.cut) && (pieces.length > 1 || strip(one.cut, AFTER) !== one.cut) ? one.cut : undefined);
    if (its) return [whole(within ? its : its.replace(FOR_IT, ''), one, within ? tidy(one.cut.slice(0, one.cut.length - its.length)) : '')].filter((said): said is string => !!said);
  }
  // «подскажите тетя заезжала к нам», "remind me my blood type": what I want told is asked, in whatever words
  if (pieces.length === 1 && REQUEST.test(text) && pieces[0].cut.split(' ').length > 1) return [strip(pieces[0].cut, AFTER)];
  // "The roofer. I should pay him": the thing itself, and that I need it
  const [first, ...others] = pieces;
  const thing = first && others.length && first.whole ? thingOf(first.cut) : null;
  return thing && others.some(({ cut }) => WANTED.test(cut)) ? [thing] : [];
}
