// "Remind me when I met Leo", "Do you know where I went in 2023?", «Напомни, где я была в мае»: a question told inside another
// sentence, turned into the question itself ("When did I meet Leo?"), so it gets the same answer. Only when it opens with
// such words: "When I was a child, where did I live?" stays as typed. And "How long since I talked to Daniel?", which asks
// when that was. The same as toolkit/selfkeeper/direct.py.

const ASKING = 'what|which|who|whom|whose|when|where|why|how|if|whether';
const RUSSIAN = 'что|чем|ч[её]м|чего|кто|кого|кому|кем|ком|когда|где|куда|откуда|как|какой|какая|какое|какие|каким|какую|каком|сколько|почему|зачем';
/** Not "I don't know why": that tells how I am, and is read as typed. */
const OPENING = new RegExp(
  `^\\W*(?:(?:so|ok|okay|hey|hi|please|and|but|well|now)\\b\\W*)*(?:(?:(?:can|could|would|will)\\s+you\\s+)?(?:please\\s+)?(?:remind|tell|show)\\s+me(?:\\s+(?:again|please))?`
  + `|(?:do|can)\\s+you\\s+(?:happen\\s+to\\s+)?(?:know|remember|recall|tell)|(?:do\\s+you\\s+have\\s+)?any\\s+idea|let\\s+me\\s+know|(?:(?:may|can|could)\\s+i|let\\s+me)\\s+ask(?:\\s+you)?|help\\s+me\\s+(?:to\\s+)?remember`
  + `|i(?:['’]ve)?\\s+(?:totally\\s+|completely\\s+)?forg[eo]t(?:ten)?|i\\s+(?:do\\s+not|don['’]?t|cannot|can['’]?t)\\s+(?:really\\s+)?(?:remember|recall)`
  + `|i(?:\\s+would|['’]d)?\\s+(?:just\\s+)?(?:want|need|like|love)\\s+to\\s+(?:know|remember|see|ask(?:\\s+you)?)|i(?:['’]m|\\s+am)?\\s+(?:just\\s+)?(?:wonder(?:ing)?|curious|trying\\s+to\\s+remember))`
  + `\\s*[,:]?\\s+(?=(?:${ASKING})(?![\\w]))(?!how\\s+to\\b)`,
  'iu',
);
const OPENING_RU = new RegExp(
  `^[^а-яё]*(?:(?:а|и|ну|так|слушай|пожалуйста)[\\s,]+)*(?:(?:ты\\s+)?не\\s+(?:напомнишь|подскажешь|помнишь|знаешь)(?:\\s+мне)?|(?:напомни|подскажи|скажи|покажи|расскажи)(?:те)?(?:\\s+мне)?(?:[\\s,]+пожалуйста)?`
  + `|ты\\s+(?:помнишь|знаешь)|(?:я\\s+)?(?:уже\\s+)?(?:забыла?|не\\s+помню|не\\s+могу\\s+вспомнить)|можно\\s+(?:(?:тебя|я)\\s+)?(?:спросить|спрошу)|(?:я\\s+)?(?:хочу|хотела?\\s+бы)\\s+(?:тебя\\s+)?(?:знать|узнать|вспомнить|спросить)|(?:мне\\s+)?интересно)`
  + `[\\s,:]+(?=(?:(?:с|со|о|об|обо|про|в|во|на|у|к|от|из|до|за)\\s+)?(?:${RUSSIAN})(?![-а-яё]))`,
  'iu',
);

/** What I did → do: the everyday ones, as people type them. */
const PAST = new Map(
  `said say|told tell|wrote write|went go|met meet|did do|thought think|felt feel|bought buy|ate eat|saw see|got get|took take|gave give|spent spend|slept sleep|left leave|made make|heard hear
|found find|lost lose|spoke speak|sent send|ran run|swam swim|drove drive|flew fly|came come|became become|began begin|knew know|kept keep|won win|sang sing|drank drink|paid pay|wore wear|grew grow
|fell fall|broke break|chose choose|forgot forget|taught teach|brought bring|caught catch|sold sell|built build|held hold|woke wake|rode ride|read read|quit quit|put put|talked talk|lived live|loved love
|stopped stop|planned plan|studied study|moved move|visited visit|called call|texted text|messaged message|changed change|started start|worked work|listened listen|watched watch|walked walk|liked like
|wanted want|asked ask|played play|cried cry|dated date|hated hate|promised promise|missed miss|learned learn|finished finish|turned turn|cooked cook|traveled travel|decided decide|stayed stay
|married marry|posted post|needed need|answered answer|replied reply|mentioned mention|used use|looked look|dreamed dream|celebrated celebrate|joined join|graduated graduate|booked book|weighed weigh`
    .split(/[|\n]+/).map((pair) => pair.split(' ') as [string, string]),
);
const NOW = new Set(PAST.values());
const THEN = new Map([...PAST].map(([past, now]) => [now, past]));
/** "meet" → "met"; null for a verb I don't know. */
export const pastOf = (verb: string): string | null => THEN.get(verb.toLowerCase()) ?? null;
const HELPS = new Set('am is are was were will would can could should'.split(' ')); // they change places with who it is about
const ALSO = new Set('usually always often first last really ever never once just mostly actually originally both all'.split(' '));
const SHORT = new Map(`i'm i am|i've i have|we're we are|we've we have|you're you are|you've you have|they're they are|they've they have|he's he is|she's she is|it's it is|i'll i will|we'll we will|you'll you will|he'll he will|she'll she will|it'll it will|they'll they will`.split('|').map((one) => [one.split(' ')[0], one.split(' ').slice(1)] as [string, string[]]));
const WHO = new Set('i we you they he she it'.split(' '));
const OF = new Set('my our your their his her the this that'.split(' '));
const FAMILY = new Set('mom mum mama mother dad papa father grandma grandpa granny grandmother grandfather sister brother husband wife'.split(' '));
const NOT_A_THING = new Set([...ASKING.split('|'), ...HELPS, ...PAST.keys(), ...'do does have has had happened while after before that because and or but'.split(' ')]);
const DONE = /^(?:been|done|gone|met|seen|written|read|had|known|made|spent|said|told|felt|lost|\w+ed)$/;

const bare = (word: string) => word.toLowerCase().replace(/’/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const upper = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1);

/** The verb as it stands after "did" or "does", with the word that goes before who it is about; null when I don't know it. */
function helped(word: string, next: string, many: boolean): [string, string] | null {
  if (HELPS.has(word)) return [word, ''];
  if (['have', 'has', 'had'].includes(word)) return DONE.test(next) ? [word, ''] : [word === 'had' ? 'did' : word === 'has' ? 'does' : 'do', 'have'];
  const past = PAST.get(word);
  if (past && !(word === past && many && word !== 'read')) return ['did', past];
  if (NOW.has(word)) return many ? ['do', word] : null;
  const one = word.replace(/ies$/, 'y').replace(/(o|ch|sh|ss)es$/, '$1');
  const base = one !== word ? one : word.replace(/s$/, '');
  return base !== word && NOW.has(base) ? ['does', base] : null;
}

/** "How long since I talked to Daniel?" is "When did I last talk to Daniel?"; "since I met Leo" is "When did I meet Leo?". */
const SINCE = /^\W*how\s+long\s+(?:(?:has|is)\s+it\s+(?:been\s+)?)?since\s+(I|we)\s+(?:(?:last|first)\s+)?([a-z]+)(?![\w'’])/iu;
const ONCE = new Set('met began left moved started married graduated joined quit became'.split(' '));

/** "What day is it?", "What year is it?", "What time is it?", «Какое сегодня число?»: all of them want today. */
const WHAT_DAY = /^\W*(?:(?:what|which)\s+(?:day|date|month|year|time)\s+(?:is\s+it|it\s+is)|what(?:['’]?s|\s+is)\s+(?:the|today['’]?s)\s+(?:date|day|month|year|time))(?:\s+(?:now|today|again|please|right))*\W*$/iu;
const WHAT_DAY_RU = /^[^\p{L}]*(?:а\s+)?(?:какое\s+(?:сегодня|сейчас)\s+число|какая\s+сегодня\s+дата|какой\s+(?:сейчас|сегодня|идет|идёт)\s+(?:год|месяц|день)|сколько\s+(?:сейчас\s+)?времени|который\s+час)[^\p{L}]*$/iu;
/** "When did Daniel and I stop writing?" is when we last wrote; "When did I stop writing to Daniel?" too. */
const STOPPED = /^\W*when\s+did\s+(.+?)\s+(?:stop|quit)\s+(?:talking|speaking|writing|texting|messaging|chatting)(?:\s+(?:to|with)\s+(?!each\s)(.+?))?(?:\s+(?:to|with)\s+each\s+other)?[\s?.!]*$/iu;
const STOPPED_RU = /^[^\p{L}]*когда\s+(мы(?:\s+с[о]?\s+.+?)?|я)\s+переста(?:ли|ла|л)\s+(?:переписываться|общаться|писать|разговаривать|говорить)(?:\s+друг\s+другу)?(\s+.+?)?[\s?.!]*$/iu;
/** "What did I even do last year?" */
const EVEN = /\b(did|do|have|was|am|were|are)\s+(i|we)\s+even\s+(?=\p{L})/iu;
/** "Read me Leo's messages", «Покажи сообщения Лео»: what I and they wrote. */
const THEIR_CHAT = /^\W*(?:(?:please|can\s+you|could\s+you|i\s+want\s+to)\s+)*(?:(?:read|show|open|find|see|give|get)\s+(?:me\s+)?)?(?:all\s+)?(?:of\s+)?(?:(?:my\s+)?(?:chats?|conversations?|messages|texts)\s+(?:from|with)\s+(.{2,40}?)|(\p{L}[\p{L}. '-]{1,40}?)['’]s?\s+(?:chat|messages|texts|words)(?:\s+to\s+me)?|what\s+(.{2,40}?)\s+wrote(?:\s+(?:to\s+)?me)?)\W*$/iu;
const THEIR_CHAT_RU = /^[^\p{L}]*(?:(?:прочитай|покажи|открой|найди|почитать|прочитать)\s+(?:мне\s+)?)(?:все\s+|нашу\s+|мою\s+)?(?:(?:сообщения|переписку|чат)\s+(?:от\s+|с\s+|со\s+)?(.{2,40}?))[^\p{L}]*$/iu;
/** Whose messages are asked for, and the question about them that gets them; null for any other question. */
export function theirChat(question: string): { who: string; asked: string } | null {
  const who = /^\W*(?:my|our)\s+(?:last|first)/iu.test(question) ? undefined : THEIR_CHAT.exec(question)?.slice(1).find(Boolean);
  if (who && !/\b(?:last|first|today|yesterday|this|in|on|and)\b|\d/iu.test(who)) return { who, asked: `Show me my messages with ${who}` };
  const whoRu = THEIR_CHAT_RU.exec(question)?.[1];
  return whoRu && !/\d|(?<!\p{L})(?:за|в|на|и|последн\p{L}*|перв\p{L}*)(?!\p{L})/iu.test(whoRu) ? { who: whoRu, asked: `Что мне писал ${whoRu}?` } : null;
}
/** «Кто такая Варежка?» asks what «Кто Варежка?» does. */
const WHO_IS_RU = /^[^\p{L}]*кто\s+так(?:ой|ая|ое|ие)\s+/iu;
/** The question itself, when it is told inside another sentence; as typed when it isn't. */
export function direct(asked: string): string {
  const question = asked.replace(EVEN, '$1 $2 ').replace(WHO_IS_RU, 'Кто ');
  const stopped = STOPPED.exec(question);
  const alone = !!stopped && !stopped[2] && /^(?:i|we)$/iu.test(stopped[1]); // with whom isn't said
  if (stopped && !alone) return stopped[2] && !/^(?:i|me)$/iu.test(stopped[2]) ? `When did I last write to ${/^(?:i|we)$/iu.test(stopped[1]) ? stopped[2] : stopped[1]}?` : `When did ${stopped[1]} last write${stopped[2] ? ' to me' : ''}?`;
  const stoppedRu = STOPPED_RU.exec(question);
  if (stoppedRu && (stoppedRu[2] || !/^(?:я|мы)$/iu.test(stoppedRu[1]))) return /^я$/iu.test(stoppedRu[1]) ? `Когда я последний раз писала${stoppedRu[2] ?? ''}?` : `Когда ${stoppedRu[1]} последний раз переписывались${stoppedRu[2] ?? ''}?`;
  if (WHAT_DAY.test(question)) return 'What day is it today?';
  if (WHAT_DAY_RU.test(question)) return 'Какой сегодня день?';
  const since = SINCE.exec(question);
  const did = since && PAST.get(since[2].toLowerCase());
  if (since && did) return `When did ${/^i$/i.test(since[1]) ? 'I' : 'we'} ${ONCE.has(since[2].toLowerCase()) ? '' : 'last '}${did}${question.slice(since[0].length)}`;
  const inside = OPENING_RU.exec(question);
  if (inside) return upper(question.slice(inside[0].length));
  const opening = OPENING.exec(question);
  if (!opening) return question;
  const rest = question.slice(opening[0].length).trim();
  const given = rest.split(/\s+/).flatMap((word) => {
    const [who, verb] = SHORT.get(bare(word)) ?? [];
    return who ? [who === 'i' ? 'I' : who, verb] : [word];
  });
  const words = given.map(bare);
  const plain = words[0] === 'if' || words[0] === 'whether';
  const counts = words[0] === 'how' && /^(?:many|much)$/.test(words[1] ?? '');
  let at = words[0] === 'how' && /^(?:many|much|often|long|old|far|well|late|early)$/.test(words[1] ?? '') ? 2 : 1;
  // "how much time I spent", "what kind of music I listened to": the thing comes before who it is about
  const starts = (i: number) => WHO.has(words[i]) || OF.has(words[i]) || FAMILY.has(words[i]) || /^\p{L}+'s$/u.test(words[i]) || /^(?:\p{Lu}|(?:19|20)\d\d$)/u.test(given[i]);
  if (counts || ['what', 'which', 'whose'].includes(words[0])) for (let i = 0; i < 3 && at < words.length && !starts(at) && !NOT_A_THING.has(words[at]); i++) at++;
  if (at >= words.length || !starts(at)) return plain ? rest : upper(rest);
  const pronoun = WHO.has(words[at]);
  for (let verb = at + 1; verb < Math.min(words.length, at + (pronoun ? 3 : 7)); verb++) {
    if (pronoun && verb > at + 1 && !ALSO.has(words[verb - 1])) break;
    const found = helped(words[verb], words[verb + 1] ?? '', ['i', 'we', 'you', 'they'].includes(words[at]));
    if (!found) continue;
    const [help, base] = found;
    const end = /[^\p{L}\p{N}]*$/u.exec(given[verb])![0];
    const about = given.slice(at, verb);
    const after = given.slice(verb + 1);
    // "when Anna's birthday is?": the mark goes to the last word
    const told = [...(plain ? [] : given.slice(0, at)), help, ...about, ...(base ? [base] : []), ...after].join(' ');
    return upper(after.length || !end ? told : `${told}${end}`);
  }
  return plain ? rest : upper(rest);
}
