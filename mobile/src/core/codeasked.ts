// "Wifi password", "the code for the gate", «код от домофона»: told by the newest line that has the code itself. A password is changed and the
// old line stays, so of two the later one is right; and whoever changed it wrote "changed the wifi, now it's plumtree88", with no word
// "password" in it. A line that only asks for the code is no answer to it, though it has every word of the question.
//
// Asked for the old one, or for what no line has a code of, the other rules go on as before. In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { ASKS_CODE, A_CODE, askedIn, isIn, OF_A_CODE } from './holds.ts';
import { fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { words as stemsOf } from './ask.ts';
import { nearest, toldOf } from './nearest.ts';
import { namesThem } from './relatives.ts';
import { tellsSecret } from './secret.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

/** Of all codes only these are changed and asked for again: not the one of a parcel, a color, an area or an error. */
const NOT_THIS = /(?<!\p{L})(?:old|previous|used to|before|first|original|was|were|zip|area|country|promo|discount|error|source|dress|morse|color|bar|qr|cheat|старый|старого|прежн\p{L}+|раньше|был|перв\p{L}+|почтов\p{L}+|промо\p{L}*|штрих\p{L}*|ошибк\p{L}+|исходн\p{L}+)(?!\p{L})/u;
const NOT_THE_OLD = /(?<!\p{L})(?:not the old(?: one)?|не (?:тот )?стар\p{L}+)(?!\p{L})/giu;
/** Which of them is asked for, and a line needn't say so: "the newest pin for the garage". */
const WHICH_ONE = new Set('current new newest latest right correct actual home work our number актуальный новый последний свежий правильный домашний домашнего нынешний точный наш номер действующий'.split(' ').flatMap((one) => stemsOf(one)));
const ITS_WORD = /(?<!\p{L})(?:pass(?:word|code)?s?|pw|codes?|pin|combo|combination|парол\p{L}*|код\p{L}{0,2}|пин\p{L}*)(?!\p{L})/iu;
/** A number alone may be a price or a room: it is a code where the line says so, or says what it is now. */
const SAID_AS_ONE = /(?<!\p{L})(?:is|its|it's|now|then|это|теперь|будет|стал|новый)[\s:=]{1,3}[#*]?\d{4,8}(?!\d)|\d{4,8}[#*]?[\s,]{1,2}(?:now|then|and (?:hash|star|pound)|теперь|и (?:решетк|решётк|звезд|звёзд)\p{L}+)(?!\p{L})/iu;
/** Of a sum, a phone or a code that lets somebody in once. */
const NO_CODE = /(?<!\p{L})(?:verification|log-?in code|one-time|(?:код|кода) (?:подтвержд\p{L}+|для входа|из смс)|одноразов\p{L}+)(?!\p{L})/iu;

/** Whether a text has the code itself in it. `asked`: the message it answers asks for one. */
function hasTheCode(text: string, asked: boolean): boolean {
  if (NO_CODE.test(text)) return false;
  if (tellsSecret(text) || (/(?<![\p{L}\d])(?=\p{L}*\d)(?=\d*\p{L})[\p{L}\d_!-]{6,}/u.test(text) && A_CODE.test(text))) return true;
  return A_CODE.test(text) && (asked || ITS_WORD.test(text) || SAID_AS_ONE.test(text));
}

/** "Let yourself in, it's 7315": of the door to the house, by whatever it's called. A gate has a code of its own. */
const A_DOOR = /(?<!\p{L})(?:doors?|building|entrance|entry|front|buzzer|downstairs|lobby|intercom|house|двер\p{L}+|подъезд\p{L}*|домофон\p{L}*|вход\p{L}*|внизу?|дом[аеу]?)(?!\p{L})/iu;
const AT_A_DOOR = /(?<!\p{L})(?:doors?|building|entrance|buzzer|downstairs|lobby|intercom|(?:come|go|get) (?:on )?(?:up|in|inside)|let yourself in|двер\p{L}+|подъезд\p{L}*|домофон\p{L}*|вход\p{L}*|внизу|зах(?:од|ож)\p{L}*|зайди\p{L}*|поднима\p{L}+)(?!\p{L})/iu;
/** The same words as they are looked for, without their endings. */
const OF_A_DOOR = /^(?:door|build|entranc|entr[iy]|front|buzz|downstair|lobb|intercom|hous|двер|подъезд|домофон|вход|вниз|дом$|дома$|enter|insid|заход|захож|зайд|поднима)/u;
const PRESSED = /^(?:type|press|enter|dial|punch|need|наб[ие]р|набр|нажа|нажим|ввод|ввест|нуж[ен])/u;

/** The part of a long text that has the code, for a quote shows only the first words of it. */
function partOf(text: string): string {
  const code = A_CODE.exec(text)?.[0];
  const words = text.trim().split(/\s+/u);
  const at = code ? words.findIndex((word) => word.includes(code.split(' ')[0])) : -1;
  return at < 9 ? text : `…${words.slice(at - 6, at + 3).join(' ')}${at + 3 < words.length ? '…' : ''}`;
}

/** The newest line that has the code a question asks for; null when it asks for none, or no line has it. */
export function codeAsked(question: string, life: LeadLife, marks: Marks): Reply | null {
  const whole = question.replace(NOT_THE_OLD, ' ');
  const q = plainly(whole);
  if (!ASKS_CODE.test(q) || NOT_THIS.test(q)) return null;
  const { things, others } = askedIn(whole, life, marks);
  const of = things.filter(({ stem }) => !OF_A_CODE.test(stem) && !WHICH_ONE.has(stem) && !/^(?:number|old$|номер|стар)/u.test(stem));
  const ofADoor = A_DOOR.test(q) && of.every(({ stem }) => PRESSED.test(stem) || OF_A_DOOR.test(stem));
  // "the code": of what, nobody knows, so a line has to call it a code itself
  const its: Entry[] = [];
  const doors: Entry[] = [];
  for (const { entry } of nearest(whole, life, marks, 25)) {
    if (entry.day > life.today || entry.kind === 'searches') continue;
    const told = toldOf(entry);
    const [theirs, mine] = told ? [told.words, told.mine] : ['', entry.text];
    const text = `${theirs} ${mine}`;
    if (!hasTheCode(mine, !!theirs && ITS_WORD.test(theirs)) && !hasTheCode(theirs, false)) continue;
    const stems = stemsOf(text);
    if (others.length && !others.every((who) => namesThem(who, text) || (!!who.name && (told?.by === who.name || (!told?.group && told?.to === who.name))))) continue;
    if (of.length ? of.every((thing) => isIn(thing, text, stems)) : ITS_WORD.test(text)) its.push(entry);
    else if (ofADoor && ITS_WORD.test(text) && AT_A_DOOR.test(text)) doors.push(entry);
  }
  // of two doors nobody knows which one is asked for
  if (!its.length && new Set(doors.map(({ text }) => A_CODE.exec(text)?.[0])).size === 1) its.push(...doors);
  if (!its.length) return null;
  its.sort((a, b) => (a.day < b.day ? 1 : -1));
  const [last, ...more] = its;
  const told = toldOf(last);
  const text = [told?.words, told?.mine, told ? '' : last.text].reduce((all: string, one) => (one ? all.replace(one, () => partOf(one)) : all), last.text);
  return { kind: 'answer', from: fromOf(last), say: phrase({ ...last, text }, ru.isCyrillic(question)), lines: more.slice(0, 3), rest: [], sure: true, byRule: true };
}

/** "Which pin is it again?" and "no idea, ask Hugo": a line that asks for the code, told with no code in it, says nothing. */
export function onlyAsksCode(question: string, reply: Reply): boolean {
  if (reply.kind !== 'answer' || reply.ruled || !ASKS_CODE.test(plainly(question)) || !/^(?:chats|note|mine|post|diary)$/u.test(reply.from)) return false;
  return !A_CODE.test(reply.say.replace(/^[^“«:]*/u, '')) && /\?|(?<!\p{L})(?:what'?s|what is|какой|какая|забыл\p{L}*|forgot|remind)(?!\p{L})/iu.test(reply.say);
}
