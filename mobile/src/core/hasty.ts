// A question the way people type it on a phone, written out as the rest of Ask reads it: "whens gramps bday" is "when's grandpa's
// birthday", "whats on tmrw" is "what's on tomorrow", "grandpas birthday" has its apostrophe back. Only words that can mean one
// thing are written out ("ill" and "id" stay), and never the name of someone I write with.
//
// It comes after what may mean I'm in danger is read, which is read as typed (asked.ts). Phone-only: what the computer reads
// the same way is in ask.ts (SHORT_FORMS).

const FORMS: Record<string, string> = {
  whats: "what's", whens: "when's", wheres: "where's", hows: "how's", whos: "who's", whys: "why's", thats: "that's", theres: "there's",
  ive: "i've", dont: "don't", didnt: "didn't", doesnt: "doesn't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't",
  cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", couldnt: "couldn't", shouldnt: "shouldn't", wouldnt: "wouldn't",
  tmrw: 'tomorrow', tmr: 'tomorrow', tmrrw: 'tomorrow', tomorow: 'tomorrow', tommorow: 'tomorrow', tommorrow: 'tomorrow', tonite: 'tonight', yday: 'yesterday', yesturday: 'yesterday',
  bday: 'birthday', bdays: 'birthdays', birtday: 'birthday', birthdy: 'birthday', brithday: 'birthday', bithday: 'birthday', birhday: 'birthday',
  aniversary: 'anniversary', anniversery: 'anniversary', aniversery: 'anniversary', anniversay: 'anniversary',
  til: 'until', till: 'until', comin: 'coming', goin: 'going', doin: 'doing', gonna: 'going to', wanna: 'want to',
  wher: 'where', u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', abt: 'about', w: 'with',
  gramps: 'grandpa',
};
const WORD = /(?<![\p{L}\p{N}_'’&-])[\p{L}]+(?![\p{L}\p{N}_'’&-])/gu;
/** "grandpas birthday", "annas party": what my family or someone in my chats has, with no apostrophe. */
const FAMILY = new Set('mom mum mother dad father grandpa grandma granny grandfather grandmother sister brother husband wife boyfriend girlfriend partner son daughter uncle aunt cousin nephew niece friend boss cat dog'.split(' '));
const OWNERS = /(?<![\p{L}\p{N}_'’])(\p{L}{2,})(?=\s+(?:birthday|birthdays|party|wedding|funeral|name|age|number|address)(?![\p{L}\p{N}_]))/gu;
function owned(word: string, names: Set<string>): string {
  const low = word.toLowerCase();
  if (!low.endsWith('s')) return word;
  if (names.has(low)) return `${word}'s`;
  return names.has(low.slice(0, -1)) || FAMILY.has(low.slice(0, -1)) ? `${word.slice(0, -1)}'s` : word;
}
/** "gramps birthday", "leo birthday" is asked as it is typed: only the family word gets its ending. */
const KIN_BIRTHDAY = /(?<![\p{L}\p{N}_'’])(mom|mum|dad|grandpa|grandma|granny)(?=\s+birthday(?![\p{L}\p{N}_]))/giu;
const NEW_YEARS = /(?<![\p{L}\p{N}_])new years(?=\s+(?:eve|day)(?![\p{L}\p{N}_]))/giu;
/** "Mom's birthday" asks when it is, and "Birthdays this month" whose they are. Mine is a day of my own life. */
const BARE = /^\s*(?:(my|our)\s+)?([\p{L}-]+)(?:\s+([\p{L}-]+))?['’]s\s+birthday\W*$/iu;
const MONTHS_BIRTHDAYS = /^\s*(?:(?:are there |do i have |is there )?any |whats? )?birthdays?(?: are| is| do i have)?(?: coming up)? ((?:this|next) month)\W*$/iu;
/** "Remind me about Grandpa's birthday" asks when it is. */
const REMIND = /^\s*(?:(?:can|could) you )?(?:please )?remind me (?:about|of) (?=(?:my |our )?[\p{L}'’ ]*\b(?:birthday|anniversary)\W*$)/iu;

/** `people` are the names in my chats: someone called Til or Wen stays who they are. */
export function typedOut(question: string, people: { name: string }[]): string {
  if (!/[a-z]/iu.test(question)) return question;
  const names = new Set(people.flatMap(({ name }) => name.toLowerCase().split(/[^\p{L}\p{N}]+/u)));
  const known = (word: string) => names.has(word.toLowerCase()) || FAMILY.has(word.toLowerCase());
  const written = question.replace(WORD, (word) => {
    const low = word.toLowerCase();
    const long = Object.hasOwn(FORMS, low) && !names.has(low) && !(word.length <= 3 && word === word.toUpperCase()) ? FORMS[low] : null;
    return long === null ? word : word[0] !== low[0] ? long[0].toUpperCase() + long.slice(1) : long;
  });
  return written.replace(NEW_YEARS, "new year's").replace(OWNERS, (word) => owned(word, names)).replace(KIN_BIRTHDAY, "$1's").replace(REMIND, 'When is ')
    .replace(BARE, (all, _mine, first, last) => (known(first) && (!last || known(last)) ? `When is ${all.trim().replace(/\W+$/u, '')}?` : all)).replace(MONTHS_BIRTHDAYS, 'Whose birthday is $1?');
}
