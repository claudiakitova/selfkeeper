// Words that keep a line out of what comes up by itself: a line with one of them isn't something good, and isn't what
// matters to me, whatever else it says ("I want to disappear", "Love you, I'm so sorry about the funeral"). Leaving out
// a line too many costs nothing; showing one of these on a bad day can hurt. In English and Russian, matched from the
// start of a word. This list doesn't recognize someone who needs help: Ask does that by its own rules.

const L = '\\p{L}';
const HURTS = [
  // English
  'die\\b', 'died', 'dies\\b', 'dying', 'dead', 'death', 'kill', 'suicid', 'funeral', 'grief', 'griev', 'disappear', 'cry\\b', 'cried', 'crying', 'tears\\b', 'sad\\b', 'sadder',
  'sadness', 'lonely', 'alone', 'hopeless', 'depress', 'anxi', 'panic', 'afraid', 'scared', 'hospital', 'surgery', 'cancer', 'sick\\b', 'pain', 'hurt', 'worst', 'hate',
  'awful', 'terribl', 'horribl', 'sorry', 'divorc', 'broke up', 'break up', 'breakup', 'fired\\b', 'laid off', 'gave up', 'give up', 'giving up', "can't go on", 'rip\\b', 'rest in peace', 'condolence',
  // Russian
  'умер', 'умир', 'смерт', 'похорон', 'мертв', 'мёртв', 'убит', 'убить', 'исчезн', 'плач', 'плак', 'груст', 'печал', 'одинок', 'тоск', 'страшн', 'боюсь', 'больниц', 'операци',
  'болит', 'больно', 'боль\\b', 'болею', 'ненави', 'ужас', 'прости', 'извини', 'развод', 'развел', 'развёл', 'уволили', 'не хочу жить', 'соболезн',
];
// \b knows only Latin letters, so the end of a word is spelled out
const HURTS_RE = new RegExp(`(?<!${L})(?:${HURTS.map((word) => word.replace('\\b', `(?!${L})`)).join('|')})`, 'iu');

/** Whether a line speaks of something hard. */
export const hurts = (text: string): boolean => HURTS_RE.test(text.replace(/’/g, "'"));
