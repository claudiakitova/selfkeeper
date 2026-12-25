// The same question in other words: "What can I look forward to in 2027?" is "What's coming in 2027?", "Who did I drift from?"
// is "Who did I stop talking to?", "Show me old messages from Mom" asks what Mom wrote first. Only the question is said another
// way here; the answer, and whom it leaves out, stay with the rule that answers it.
//
// Phone-only.

import * as ru from './words.ts';

const LEAD = '^\\s*(?:(?:so|and|but|well|ok|okay|hey|please|can\\s+you)\\s+)*';
const LEAD_RU = '^\\s*(?:(?:а|и|ну|пожалуйста)\\s+)*';
const re = (text: string) => new RegExp(`${text}[\\s?.!]*$`, 'iu');

/** Asked about what is still to come, and only then: "important dates 2021" are of a year that is over. */
const TO_COME = [
  re(`${LEAD}what(?:['’]?s|\\s+is)\\s+(?:coming(?:\\s+up)?|next|ahead)\\s+(?:with|for)\\s+(?:me|us)(?:\\s+(?<when>.+?))?`),
  re(`${LEAD}(?:is\\s+there\\s+)?(?:what|anything|something)(?:\\s+else)?(?:\\s+(?:can|could|should|do|may|might)\\s+(?:i|we))?(?:\\s+have)?\\s+(?:(?:to|there\\s+to|there\\s+is\\s+to)\\s+)?look(?:ing)?\\s+forward\\s+to(?:\\s+(?<when>.+?))?`),
  re(`(?!\\s*what\\s+are\\s+the\\s+important\\s+dates)${LEAD}(?:(?:what\\s+(?:are|r)|what['’]?re|show\\s+me|tell\\s+me|give\\s+me|list|any|are\\s+there\\s+any|do\\s+i\\s+have\\s+any)\\s+)?(?:(?:the|my|our|all|most|some)\\s+)*(?:important|key|big|upcoming|coming|next|special|main|significant)\\s+(?:dates|days|events)(?:\\s+(?:coming(?:\\s+up)?|ahead|that\\s+are\\s+coming))?(?:\\s+(?<when>(?:(?:in|for|of|on|from|this|next|the\\s+rest)\\s+.+?|\\d{4})))?`),
];
const TO_COME_RU = [
  re(`${LEAD_RU}(?:чего|что)\\s+(?:хорошего\\s+)?(?:мне\\s+|нам\\s+)?(?:(?:стоит|можно|мне)\\s+)*ждать(?:\\s+(?:от|с)?\\s*(?<when>.+?))?`),
  re(`${LEAD_RU}(?:(?:какие|покажи|назови|есть(?:\\s+ли)?)\\s+)?(?:(?:у\\s+меня|мои|все|самые)\\s+)*(?:важные|главные|ближайшие|предстоящие|следующие)\\s+(?:даты|события|дни)(?:\\s+(?:впереди|меня\\s+ждут|скоро))?(?:\\s+(?<when>(?:в|на|этого|следующего|за)\\s+.+?|\\d{4}(?:\\s+года?)?))?`),
  re(`${LEAD_RU}что\\s+(?:у\\s+меня\\s+|там\\s+)?(?:скоро|в\\s+ближайшее\\s+время|вскоре)(?:\\s+(?:будет|намечается|предстоит|случится|произойд[её]т|у\\s+меня))*`),
];

const MONTH = /(?<!\p{L})(?:january|february|march|april|may|june|july|august|september|october|november|december)(?!\p{L})/giu;
/** A time, and nothing else after "in": "important dates in my relationship" is another question. */
const A_TIME = new RegExp(`^(?:(?:in|for|of|on|from|the|rest|this|next|coming|в|на|за|этого|этом|этой|следующ\\p{L}+|начале|конце)\\s+)*(?:(?:19|20)\\d\\d(?:\\s+года?)?|week|month|year|weekend|spring|summer|fall|autumn|winter|${MONTH.source}(?:\\s+\\d{4})?|году?|года|месяце?|неделе|выходных|лето|зиму|(?:январ|феврал|март|апрел|ма[ейя]|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}*(?:\\s+\\d{4})?)$`, 'iu');

/** One question for another, whatever the day. */
const AS: [RegExp, string][] = [
  // together, as a couple
  [re(`${LEAD}how\\s+long\\s+(?:have|has|were|did)\\s+(?<we>we|(?:me|i)\\s+and\\s+[^?.!]+?|[^?.!]+?\\s+and\\s+(?:i|me))\\s+(?:been\\s+)?(?:dating|going\\s+out|seeing\\s+each\\s+other|a\\s+couple|in\\s+a\\s+relationship|an\\s+item)(?:\\s+(?:now|for))?`), 'How long have $<we> been together?'],
  // who drifted away
  [re(`${LEAD}(?:who|whom|which\\s+(?:friends?|people))\\s+(?:did|have|had)\\s+(?:i|we)\\s+(?:(?:kind\\s+of|slowly|recently|since)\\s+)*(?:drift(?:ed)?(?:\\s+(?:apart|away))?|gr[eo]wn?\\s+(?:apart|away|distant)|lose|lost\\s+contact|lose\\s+contact|lost)(?:\\s+(?:from|with|touch\\s+with|contact\\s+with))+(?:\\s+(?:over\\s+the\\s+years|over\\s+time|lately|recently))?`), 'Who did I stop talking to?'],
  [re(`${LEAD}(?:who|which\\s+(?:friends?|people))\\s+(?:(?:has|have)\\s+)?drifted\\s+(?:away|apart|off)(?:\\s+from\\s+me)?`), 'Who did I stop talking to?'],
  [re(`${LEAD_RU}(?:от\\s+кого|с\\s+кем)\\s+(?:я|мы)\\s+(?:отдалил|отошл|отош[её]л|разош)\\p{L}*`), 'С кем я перестала общаться?'],
  [re(`${LEAD}who\\s+(?:(?:do|did)n['’]?t\\s+i|do\\s+i\\s+(?:not|no\\s+longer)|am\\s+i\\s+(?:not|no\\s+longer))\\s+(?:talk(?:ing)?|speak(?:ing)?|writ(?:e|ing)|text(?:ing)?)(?:\\s+(?:to|with))?(?:\\s+(?:any\\s?more|now|these\\s+days))?`), 'Who did I stop talking to?'],
  [re(`${LEAD_RU}(?:с\\s+кем|кому)\\s+(?:я|мы)\\s+(?:(?:больше|уже|давно)\\s+)+не\\s+(?:общ|переписыва|разговарива|пиш|дружу|дружим)\\p{L}*`), 'С кем я перестала общаться?'],
  // where I began to live with somebody
  [re(`${LEAD}when\\s+did\\s+(?:(?:i|we)\\s+)?(?:first\\s+)?(?:start|begin)\\s+(?:living|to\\s+live)\\s+with\\s+(?<who>[^?.!]+?)`), 'When did I move in with $<who>?'],
  // what was first written
  [re(`${LEAD}(?:(?:show|give|read)\\s+me\\s+|find\\s+|show\\s+)?(?:(?:the|my|our|some|very)\\s+)*(?:old(?:est)?|earliest)\\s+(?:messages?|texts?|chats?|conversations?)\\s+from\\s+(?<who>[^?.!]+?)`), 'What did $<who> write first?'],
  [re(`${LEAD}(?:(?:show|give|read)\\s+me\\s+|find\\s+|show\\s+)?(?:(?:the|my|our|some|very)\\s+)*(?:old(?:est)?|earliest)\\s+(?:messages?|texts?|chats?|conversations?)\\s+(?:with|between\\s+me\\s+and)\\s+(?<who>[^?.!]+?)`), 'What was our first message with $<who>?'],
  [re(`${LEAD_RU}(?:(?:покажи|найди)\\s+(?:мне\\s+)?)?(?:(?:мои|наши|самые)\\s+)*(?:стар|давни)\\p{L}*\\s+(?:сообщения|переписк[уаи]|письма)\\s+(?:от|с|со)\\s+(?<who>[^?.!]+?)`), 'первое сообщение от $<who>'],
  // a chat, by whose it is
  [re(`${LEAD}(?:show\\s+me|show|find|open|give\\s+me)\\s+(?:(?:the|my|our|all|last|latest)\\s+)*(?:chats?|messages?|texts?|conversations?)\\s+(?:with|between\\s+me\\s+and)\\s+(?:my\\s+)?(?<who>[^?.!]+?)`), 'messages from $<who>'],
  // when we saw each other
  [re(`${LEAD}when\\s+(?:did|have)\\s+(?:(?:we|(?:me|i)\\s+and\\s+(?<a>[^?.!]+?)|(?<b>[^?.!]+?)\\s+and\\s+(?:i|me))\\s+)last\\s+(?:see(?:n)?\\s+each\\s+other|meet|met|hang\\s+out|get\\s+together)(?:\\s*,?\\s+(?:with|me\\s+and)\\s+(?<c>[^?.!]+?))?(?:\\s+in\\s+person)?`), 'When did I last see $<a>$<b>$<c>?'],
];
const SEEN_RU = [
  re(`${LEAD_RU}когда\\s+мы\\s+(?:(?:со?\\s+(?<a>[^?.!]+?)\\s+)?(?:в\\s+)?последний\\s+раз|последний\\s+раз)\\s+(?:со?\\s+(?<b>[^?.!]+?)\\s+)?(?:виделись|встречались|встретились|общались\\s+вживую)(?:\\s+со?\\s+(?<c>[^?.!]+?))?`),
  re(`${LEAD_RU}когда\\s+(?:мы\\s+(?:со?\\s+(?<a>[^?.!]+?)\\s+)?(?:виделись|встречались|встретились)(?:\\s+со?\\s+(?<b>[^?.!]+?))?|я\\s+(?:видел[аи]?|встречал[аи]?)\\s+(?<c>[^?.!]+?))\\s+(?:в\\s+)?последний\\s+раз`),
  re(`${LEAD_RU}когда\\s+(?:в\\s+)?последний\\s+раз\\s+мы\\s+(?:со?\\s+(?<a>[^?.!]+?)\\s+)?(?:виделись|встречались)(?:\\s+со?\\s+(?<b>[^?.!]+?))?(?<c>)`),
];
/** "What changed last month?": a month or a week is too short to be set against another, so it is told as what was in it. */
const CHANGED = re(`${LEAD}what(?:['’]?s|\\s+has|\\s+is)?\\s+(?:changed|been\\s+(?:new|different)|new|different)(?:\\s+(?:for\\s+me|with\\s+me|in\\s+my\\s+life))?\\s+(?:in\\s+|during\\s+|over\\s+|since\\s+)?(?:the\\s+)?(?<when>(?:last|this|past)\\s+(?:month|week))`);
const CHANGED_RU = re(`${LEAD_RU}что\\s+(?:(?:у\\s+меня|в\\s+моей\\s+жизни|нового)\\s+)*(?:изменилось|поменялось|нового|было\\s+нового)(?:\\s+(?:у\\s+меня|в\\s+моей\\s+жизни))?\\s+(?<when>(?:в|на)\\s+(?:прошл|эт)\\p{L}+\\s+(?:месяце|неделе))`);

/** The question as another rule answers it, or as it was typed. `whom` puts a name typed in Russian into «кого»: «с Лео» → «Лео». */
export function sameWords(question: string, today: string, whom: (typed: string) => string | null): string {
  const russian = ru.isCyrillic(question);
  for (const one of russian ? TO_COME_RU : TO_COME) {
    const said = one.exec(question);
    if (!said) continue;
    const when = said.groups?.when?.trim();
    if (!when) return russian ? 'Что впереди?' : "What's coming up?";
    const year = /(?<!\d)(?:19|20)\d\d(?!\d)/u.exec(when)?.[0];
    if ((year && year < today.slice(0, 4)) || /(?<!\p{L})(?:last|past|прошл\p{L}*)(?!\p{L})/iu.test(when) || !A_TIME.test(when)) return question;
    if (/this\s+year|этого\s+года|этом\s+году/iu.test(when)) return russian ? `Что меня ждёт в ${today.slice(0, 4)}?` : `What's coming in ${today.slice(0, 4)}?`;
    // the names of months as they are written: "in march" may be a verb
    const then = russian ? when : when.replace(MONTH, (name) => name[0].toUpperCase() + name.slice(1));
    if (/^\d/u.test(when)) return russian ? `Что меня ждёт в ${when.slice(0, 4)}?` : `What's coming in ${when}?`;
    return russian ? `Что меня ждёт ${then}?` : `What's coming ${/^(?:for|of|from)\s/iu.test(then) ? then.replace(/^\S+/u, 'in') : then}?`;
  }
  const changed = (russian ? CHANGED_RU : CHANGED).exec(question)?.groups?.when;
  if (changed) return russian ? `Что было ${changed}?` : `What did I do ${changed}?`;
  if (russian) {
    for (const one of SEEN_RU) {
      const said = one.exec(question)?.groups;
      if (!said) continue;
      const who = said.a ?? said.b ?? said.c;
      const them = who ? whom(who) : null;
      return them ? `Когда я последний раз видела ${them}?` : question;
    }
  }
  for (const [asked, same] of AS) {
    const said = asked.exec(question);
    if (!said) continue;
    const { a, b, c, who, we } = said.groups ?? {};
    if (/\$<who>/u.test(same) && !(who && whom(who))) return question;
    if (/\$<a>/u.test(same) && !(a ?? b ?? c)) return question; // nobody is named: whom I mean is asked
    return same.replace('$<who>', who ?? '').replace('$<we>', we ?? '').replace('$<a>$<b>$<c>', a ?? b ?? c ?? '');
  }
  return question;
}
