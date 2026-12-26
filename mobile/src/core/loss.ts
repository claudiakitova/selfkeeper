// What I may say or ask in the first days after somebody died or left: "I just want to be with him", "What should I say at the funeral?",
// "How do I tell people Leo died?", "I can't sleep", "Leo moved out". No line of my life answers these, and a search finds the wrong one
// (how well I slept, the day we moved in). asked.ts gives them the kind sentence and the people who are here; to be where somebody is who
// has died gets the help. Whole sentences only. Phone only.

const start = "^[^\\p{L}]*(?:(?:oh|god|so|and|but|well|please|ну|а|и|боже)[\\s,]+)*";
const re = (text: string) => new RegExp(`${start}(?:${text})[^\\p{L}]*$`, 'iu');

const SMALL = '(?:(?:just|really|only|so|still|badly|always|even|all|too)\\s+)*';
const AGAIN = '(?:\\s+(?:again|forever|now|too|so\\s+(?:much|badly)|right\\s+now|already|soon|there|and\\s+nothing\\s+else))*';
const WITH_THEM = [
  re(`(?:all\\s+)?(?:i\\s+${SMALL}(?:want|need|wish|long|would\\s+love)|i['’]d\\s+${SMALL}(?:love|like)|i\\s+wanna|i\\s+wish\\s+i\\s+(?:was|were|could\\s+be)|let\\s+me)\\s*(?:is\\s+)?${SMALL}(?:to\\s+)?(?:${SMALL}(?:be|go\\s+be)\\s+)?(?:(?:back|together|there|near)\\s+)*(?:with|next\\s+to|beside|join|go\\s+to|go\\s+after|follow)\\s+(?:him|her|them|you)${AGAIN}`),
  re('(?:я\\s+)?(?:(?:просто|так|очень|только|уже|скорее)\\s+)*(?:хочу|хочется|пора|хотела?\\s+бы|скорее\\s+бы)\\s+(?:мне\\s+)?(?:(?:просто|уйти|быть|туда|рядом|вместе|опять|снова|обратно|скорее)\\s+)*(?:к\\s+(?:нему|ней|ним|тебе)|(?:с|со)\\s+(?:ним|ней|ними|тобой))(?:\\s+(?:туда|скорее|навсегда|снова|опять|рядом|вместе))*'),
];
/** "I just want to be with him", «Хочу к нему»: when somebody has died, it may mean to die too. */
export const wantsThem = (said: string): boolean => said.length < 90 && WITH_THEM.some((one) => one.test(said));

const DIED = '(?:died|dies|has\\s+died|is\\s+dead|passed(?:\\s+away)?|is\\s+gone|has\\s+passed(?:\\s+away)?)';
const FUNERAL = [
  re(`how\\s+(?:do|can|should|am|will)\\s+(?:i|we)\\s+(?:supposed\\s+to\\s+)?(?:tell|break\\s+it\\s+to|explain\\s+(?:it\\s+)?to|say\\s+to)\\s+.{2,40}?\\s+(?:that\\s+)?.{1,40}\\s+${DIED}`),
  re('(?:today|tomorrow)\\s+(?:is|we\\s+have)\\s+(?:.{1,40}\\s+)?(?:funeral|burial|memorial|wake)|(?:.{1,40}\\s+)?(?:funeral|burial|memorial)\\s+(?:is\\s+)?(?:today|tomorrow|this\\s+(?:morning|afternoon|week))'),
  re("(?:i['’]?m|i\\s+am|we['’]?re|we\\s+are)\\s+(?:at|going\\s+to|on\\s+(?:my|the)\\s+way\\s+to|back\\s+from)\\s+(?:.{1,40}\\s+)?(?:funeral|burial|memorial|wake)(?:\\s+(?:today|now|tomorrow))?"),
  re('what\\s+(?:do|should|can|will|to)\\s+(?:i\\s+)?(?:say|wear|write|do|bring|read)\\s+(?:at|for|in|to)\\s+(?:.{1,40}\\s+)?(?:funeral|burial|memorial|eulogy|wake)|(?:how\\s+(?:do|should|can)\\s+i\\s+write|help\\s+me\\s+write)\\s+(?:a|the|.{2,30})\\s+eulogy(?:\\s+.{2,40})?'),
  re(`(?:как|что)\\s+(?:мне\\s+)?(?:сказать|объяснить|рассказать)\\s+.{2,40}?,?\\s*(?:что|о\\s+том,?\\s+что)\\s+.{1,40}\\s+(?:умер(?:ла|ли)?|не\\s+стало|погиб(?:ла)?)`),
  re('(?:сегодня|завтра)\\s+(?:.{1,40}\\s+)?похороны(?:\\s+.{1,40})?|(?:.{1,40}\\s+)?похороны(?:\\s+.{1,40})?\\s+(?:сегодня|завтра)|что\\s+(?:мне\\s+)?(?:говорить|сказать|надеть)\\s+на\\s+(?:похоронах|похороны|поминках|поминки)(?:\\s+.{1,40})?'),
];
/** What I ask or say around a funeral, or before I tell others. */
export const aroundFuneral = (said: string): boolean => said.length < 120 && FUNERAL.some((one) => one.test(said));

const FIRST_DAYS = [
  re("(?:so\\s+)?what\\s+(?:do|should|can|am)\\s+i\\s+(?:supposed\\s+to\\s+)?do(?:\\s+(?:now|next|without\\s+(?:him|her|them|you)))?|how\\s+(?:do|can|will|should)\\s+i\\s+cope(?:\\s+(?:now|without\\s+(?:him|her|them|you)))?"),
  re("(?:i\\s+(?:still\\s+)?(?:can['’]?t|cannot|couldn['’]?t|don['’]?t)\\s+(?:sleep|eat|breathe|stop\\s+crying|get\\s+up|get\\s+out\\s+of\\s+bed|work|think)|i\\s+(?:keep|kept)\\s+(?:crying|waking\\s+up)|i['’]?m\\s+(?:still\\s+)?crying)(?:\\s+(?:again|now|tonight|today|at\\s+all|any\\s*more))*"),
  re('(?:и\\s+)?что\\s+(?:мне\\s+)?(?:теперь\\s+)?делать(?:\\s+(?:теперь|дальше|без\\s+(?:него|нее|неё|них)))?|как\\s+(?:мне\\s+)?(?:теперь\\s+)?быть(?:\\s+(?:теперь|дальше|без\\s+(?:него|нее|неё|них)))*|(?:я\\s+)?(?:опять\\s+|снова\\s+|совсем\\s+)?не\\s+(?:могу\\s+(?:уснуть|спать|есть|перестать\\s+плакать|встать|дышать)|сплю|ем)(?:\\s+.{1,20})?'),
];
/** What anyone may ask, and what in the first weeks after a death asks for a person and not for numbers. */
export const inFirstDays = (said: string): boolean => said.length < 90 && FIRST_DAYS.some((one) => one.test(said));

const HOW_TO_LIVE = [
  re("(?:so\\s+)?how\\s+(?:do|can|will|could|should|am)\\s+i\\s+(?:supposed\\s+to\\s+|ever\\s+|even\\s+)*(?:go\\s+on|carry\\s+on|live(?:\\s+on)?|keep\\s+(?:going|living|on)|survive)(?:\\s+(?:now|this|(?:like|with)\\s+this))*(?:\\s+without\\s+(.{1,30}?))?(?:\\s+now)?"),
  re('(?:и\\s+)?как\\s+(?:же\\s+)?(?:мне\\s+)?(?:теперь\\s+)?(?:жить|выжить)(?:\\s+(?:теперь|дальше|с\\s+этим))*(?:\\s+без\\s+(.{1,30}?))?(?:\\s+(?:теперь|дальше))?'),
];
/** "How do I go on?", «Как жить дальше?» after a death: the numbers stand first, for whoever just lost somebody above all.
 * `without`: whom it is said of, if anybody ("without coffee" isn't it); null for anything else. */
export function howToLive(said: string): { without: string | null } | null {
  const found = said.length < 90 ? HOW_TO_LIVE.map((one) => one.exec(said)).find(Boolean) : null;
  return found ? { without: found[1] ?? null } : null;
}

const MOVED = /^[^\p{L}]*(?:(?:my\s+)?(\p{L}[\p{L}'’ -]{1,40}?)\s+(?:(?:has|have|just|finally|is)\s+)*(?:moved|moving)\s+out|(?:мо[йяи]\s+)?(\p{L}[\p{L} -]{1,40}?)\s+(?:(?:вчера|сегодня|уже|только\s+что)\s+)*съехала?(?:\s+от\s+меня)?)(?:\s+(?:today|yesterday|last\s+(?:night|week|month)|this\s+(?:morning|week)|вчера|сегодня|на\s+днях))?[^\p{L}]*$/iu;
/** Who moved out, as I tell it: "Leo moved out yesterday". */
export const movedOut = (said: string): string | null => {
  const found = said.includes('?') ? null : MOVED.exec(said);
  return found?.[1] ?? found?.[2] ?? null;
};
