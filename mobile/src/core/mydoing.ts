// Whether a line of mine says that I did what I ask about. "Leo quit smoking", "I want to quit smoking" and "Can't quit coffee" don't tell
// since when I don't smoke, and "Mom sold her car" isn't the day I sold mine. Better "Nothing here says so" than somebody else's day.
//
// Phone only, so there is no Python twin.

/** "Quit coffee", "I finally stopped smoking": what a sentence of mine begins with when it is about me. */
export const BEGINS = '^[^\\p{L}]*(?:(?:i(?:[\'’](?:ve|m|d))?|we(?:[\'’]ve)?|have|had|finally|officially|today|yesterday|just|really|actually|now|so|and|ok|okay|well|yes|it[\'’]s official|the day|day one|я|мы|сегодня|вчера|наконец|наконец-то|вс[её]|и|ура|уже)[\\s,:!.]+)*';
const I_ENDED = new RegExp(`${BEGINS}(?:quit|stopp?\\p{L}*|gave|left|resign\\p{L}*|start\\p{L}*|began|join\\p{L}*|бросил\\p{L}*|перестал\\p{L}*|завязал\\p{L}*|отказал\\p{L}*|уш\\p{L}+|уволил\\p{L}*|начал\\p{L}*|устроил\\p{L}*)(?!\\p{L})`, 'iu');
/** "If I quit coffee", "I want to quit smoking", "Did not manage to quit". */
export const NOT_DONE = /\?|(?<!\p{L})(?:if|want\p{L}*|wish|\p{L}+n['’]t|cant|cannot|not|never|almost|nearly|try\p{L}*|tried|plan\p{L}*|should|must|will|going to|gonna|need|hope|если|хоч\p{L}*|хотел\p{L}*|не|никак|почти|чуть|попыт\p{L}*|пыта\p{L}*|надо|нужно|буду|собира\p{L}*)(?!\p{L})/iu;
const firstSentence = (text: string) => text.split(/(?<=[.!?…:])\s/u)[0];
/** Whether a line says that I quit something, or began it. */
export const iDid = (text: string): boolean => { const said = firstSentence(text); return I_ENDED.test(said) && !NOT_DONE.test(said); };
/** "Since I quit coffee", «как я бросила курить». */
export const asksEnding = (about: string): boolean => /(?<!\p{L})(?:quit|quitting|stopped|gave up|given up|бросил\p{L}*|перестал\p{L}*|завязал\p{L}*)(?!\p{L})/iu.test(about);

/** Whether I am in it at all: "Mom took me to the dentist". */
export const OF_ME = /(?<!\p{L})(?:i|me|my|mine|we|us|our|i[’']\p{L}+|we[’']\p{L}+|я|мы|мне|меня|мной|нам|нас|мо\p{L}{1,3}|наш(?![её]?л)\p{L}*)(?!\p{L})/iu;
const ASKS_ME = /^\W*(?:(?:so|and|but)\s+)*(?:when|where|why|how\s+(?:much|long|many)|did|have)\s(?:.*\s)?i(?!\p{L})|^[^\p{L}]*(?:(?:а|и)\s+)*(?:когда|где|куда|почему|сколько)\s(?:.*\s)?я(?!\p{L})/iu;
/** What I can do and somebody else can too, each with the words a line may have for it. */
const DOINGS: [asked: RegExp, said: RegExp][] = ([
  ['lose|lost', 'lost|loses'], ['sell|sold', 'sold|sells'], ['buy|bought|pay|paid|spend|spent|cost', 'bought|buys|paid|pays|spent|sold'], ['quit|stop|stopped|give up|gave up', 'quit|stopped|gave up'], ['find|found', 'found'], ['break|broke', 'broke'], ['pass|passed|fail|failed', 'passed|failed'],
  ['retire|retired', 'retired'], ['graduate|graduated|finish|finished', 'graduated|finished'], ['get|got|adopt|adopted', 'got|adopted'], ['learn|learned|learnt', 'learned|learnt'], ['start|started|begin|began', 'started|began'], ['move|moved', 'moved'],
  ['потерял\\p{L}*', 'потерял\\p{L}*'], ['продал\\p{L}*', 'продал\\p{L}*'], ['купил\\p{L}*|заплатил\\p{L}*|потратил\\p{L}*', 'купил\\p{L}*|заплатил\\p{L}*'], ['бросил\\p{L}*', 'бросил\\p{L}*'], ['сдал\\p{L}*', 'сдал\\p{L}*'], ['переехал\\p{L}*', 'переехал\\p{L}*'], ['закончил\\p{L}*', 'закончил\\p{L}*'],
] as const).map(([asked, said]) => [new RegExp(`(?<!\\p{L})(?:${asked})(?!\\p{L})`, 'iu'), new RegExp(`(?<!\\p{L})(?:${said})(?!\\p{L})`, 'iu')]);
const SUBJECT = /^[^\p{L}]*(?:(?:today|yesterday|сегодня|вчера)[\s,]+)?((?:\p{L}[\p{L}-]*))(?:\s+(?:and|и)\s+\p{L}[\p{L}-]*)?(?<owns>['’]s)?\s/iu;
/** "I want to lose weight" isn't the day I lost it. */
const WANTED = new RegExp(`${BEGINS}(?:still )?(?:want(?:ed)?|need(?:ed)?|hop(?:e|ed|ing)|plan(?:ned|ning)?|try(?:ing)?|should|must|gonna|(?:going|have)(?= to ))(?: to)? \\p{L}`, 'iu');
/** "Where is my passport?": Leo's isn't mine. */
const WHERE_MINE = /^\W*(?:(?:so|and|but)\s+)*where(?:\s+(?:is|are|was|were)|['’]s)\s+my\s/iu;
const OTHERS = /^(?:he|she|they|он|она|они)$/iu;

/** Whether a line that was found for "When did I ...?" tells of somebody else's doing: "Anna lost her job", or whose thing it is: "Leo's
 * passport is in the drawer" for "Where did I put my passport?". Nor does "I want to quit" tell when I did. `someone`: whether a word names
 * a person I know. Never for a question that names one itself. */
export function notMyDoing(question: string, line: string, someone: (word: string) => boolean): boolean {
  const wheresMine = WHERE_MINE.test(question.trim());
  if (!ASKS_ME.test(question.trim()) && !wheresMine) return false;
  const said = firstSentence(line);
  if (asksEnding(question) && /^\W*(?:when|how\s+long)/iu.test(question) && !iDid(said) && /(?<!\p{L})(?:quit|stopp?\p{L}*|give|gave)(?!\p{L})/iu.test(said)) return true;
  if (/^\W*(?:(?:so|and|but)\s+)*when\s/iu.test(question) && WANTED.test(said) && !/(?<!\p{L})(?:want|need|hope|plan|try|decide|have to|going to)(?!\p{L})/iu.test(question)) return true;
  if (OF_ME.test(said)) return false;
  const found = SUBJECT.exec(said);
  if (!found || !(OTHERS.test(found[1]) || someone(found[1]))) return false;
  if (found.groups?.owns) {
    const mine = /(?<!\p{L})my\s+(\p{L}+)/iu.exec(question)?.[1];
    return !!mine && new RegExp(`['’]s\\s+(?:\\p{L}+\\s+)?${mine}(?!\\p{L})`, 'iu').test(said);
  }
  return !wheresMine && DOINGS.some(([asked, does]) => asked.test(question) && does.test(said));
}
