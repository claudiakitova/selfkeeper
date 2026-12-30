// "Who is my lawyer?", "What's my dentist's name?", «Кто мой адвокат?»: a line that only has the word in it is no answer. "The lawyer called",
// "my sons teacher Omar", "I fired my boss" and "Wine is my therapist" were all told as a fact, and nothing checks that after it.
//
// Nothing here tells who it is. The other rules that know (what I typed on somebody's page, kin.ts, whois.ts, workhome.ts) still do. A line
// that was only found by the word is shown as the nearest one, under "Nothing here says so outright" (asked.ts: onlyWho). A rule that read the
// name out of a line was tried and left out: on lines it had not seen it was wrong too often, in both languages.

import type { Entry } from './ask.ts';
import { isCloseWord, kinOf } from './kin.ts';
import { CHAT, OWN } from './lead.ts';
import { readSaid } from './said.ts';
import * as ru from './words.ts';

/** One role a line: English words, then the starts of the Russian ones. */
const SAME_ROLE: [en: string, ru: string][] = [
  ['lawyer|attorney|solicitor', 'адвокат|юрист'], ['doctor|physician|gp', 'врач|доктор'], ['dentist|orthodontist', 'стоматолог|дантист|ортодонт'],
  ['therapist|psychologist|psychotherapist|counselor|shrink', 'психолог|психотерапевт|терапевт'], ['psychiatrist', 'психиатр'], ['gynecologist|gyno|obgyn', 'гинеколог'],
  ['dermatologist', 'дерматолог'], ['surgeon', 'хирург'], ['nutritionist|dietitian', 'диетолог|нутрициолог'], ['vet|veterinarian', 'ветеринар'], ['nurse', 'медсестр'],
  ['boss|manager|supervisor', 'начальник|начальниц|босс|руководител|шеф'], ['colleague|coworker', 'коллег'], ['assistant', 'ассистент|помощник|помощниц'],
  ['landlord|landlady', 'арендодател|квартирн\\p{L}+ хозя'], ['realtor|agent|broker', 'риелтор|риэлтор|агент|маклер'], ['roommate|flatmate|housemate', 'сосед\\p{L}* по (?:комнате|квартире)'], ['neighbor|neighbour', 'сосед'],
  ['(?:phd |thesis |academic |scientific )?(?:advisor|adviser)|(?:phd|thesis|academic|scientific) supervisor|mentor', 'научн\\p{L}+ руководител|научрук|наставни|ментор'],
  ['teacher|tutor|professor|instructor', 'классн\\p{L}+ руководител|учител|преподавател|репетитор|профессор|инструктор'],
  ['coach|trainer', 'тренер|коуч'], ['accountant|bookkeeper', 'бухгалтер'], ['hairdresser|stylist|barber', 'парикмахер|стилист|барбер'], ['babysitter|nanny|sitter', 'няня|няни|няню|бебиситтер'],
  ['cleaner', 'уборщи|домработни'], ['editor', 'редактор'], ['producer', 'продюсер'], ['designer', 'дизайнер'], ['mechanic', 'механик'], ['plumber', 'сантехник'], ['electrician', 'электрик'],
  ['driver', 'водител'], ['translator|interpreter', 'переводчи'], ['notary', 'нотариус'], ['consultant', 'консультант'], ['classmate', 'однокласс|однокурс'], ['midwife', 'акушер'],
];

const E = '(?!\\p{L})';
const S = '(?<!\\p{L})';
const re = (source: string, flags = 'iu') => new RegExp(source, flags);
const plain = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’`]/gu, "'");

const PEOPLE = /^(?:son|daughter|kid|child|children|baby|babie|boy|girl|husband|hubby|wife|wive|partner|boyfriend|girlfriend|bf|gf|fianc[eé]e?|friend|buddy|bestie|mate|parent|mom|mum|mama|mommy|dad|daddy|papa|mother|father|brother|bro|sister|sis|aunt|auntie|uncle|cousin|nephew|niece|grand\p{L}+|granny|twin|guest|client|inlaw|in-law|boss|neighbou?r|roommate|flatmate|colleague|co-?worker|teacher|doctor|lawyer|landlord|classmate|student|ex-?(?:husband|wife|boyfriend|girlfriend))$/u;
const PEOPLE_RU = /^(?:мам|пап(?!ин\p{L}* час)|матер|мать|отц|отец|родител|муж(?!ск)|жен(?!ск)|сын|доч|брат|сестр|бабу|бабк|дед|подруг|друг(?:а|у|ом|е)?$|друз|парн|парен|девуш|ребен|детей|детям|дете|дети|малыш|внук|внуч|тет[яиеюк]|дяд|племян|свек|тещ|зят|невест|кузен|кузин|сосед|коллег|начальни|партн)/u;
/** Whether the words between "my" and the role leave it mine: "my tax accountant", not "my brother's lawyer". */
const stillMine = (said: string) => said.trim().split(/\s+/u).filter(Boolean).every((word) => {
  const low = plain(word).replace(/-$/u, '');
  const one = low.replace(/'?s'?$/u, '');
  return !(/'/u.test(low) || PEOPLE.test(low) || PEOPLE.test(one) || PEOPLE_RU.test(low) || (kinOf(low) ?? kinOf(one)) !== null || isCloseWord(low) || isCloseWord(one) || /^(?:and|or|the|a|an|is|was|to|of|for|with|и|или|а|но|не|not|never)$/u.test(low));
});

const ASKED = [
  /^(?:(?:so|and|but|hey|ok|please) )*who(?:'s|s| is| was| are| were) (?:my|our) ([\p{L} '-]+?)(?: is| was)?(?: (?:at|from|in) ([\p{L}\p{N} '-]+?))?(?: (?:now|again|called|these days|right now))?$/u,
  /^(?:(?:so|and|but|hey|ok|please) )*(?:do you know|remind me|tell me) who (?:my|our) ([\p{L} '-]+?) (?:is|was)(?: (?:at|from|in) ([\p{L}\p{N} '-]+?))?(?: (?:now|again|these days))?$/u,
  /^(?:(?:so|and|but|hey|ok|please) )*(?:what(?:'s|s| is| was)|do you know) (?:my|our) ([\p{L} '-]+?)'?s? name(?: again)?$/u,
  /^(?:(?:so|and|but|hey|ok|please) )*(?:what(?:'s|s| is| was)|do you know) the name of (?:my|our) ([\p{L} '-]+?)(?: again)?$/u,
];
const ASKED_RU = [
  /^(?:(?:а|и|ну) )*кто (?:(?:сейчас|теперь|был|была|такой|такая|это) )*(?:мо[йяеи]|наш[аи]?) ([\p{L} -]+?)(?: (?:сейчас|теперь))?(?: (?:в|во|на|из) ([\p{L}\p{N} '-]+))?$/u,
  /^(?:(?:а|и|ну) )*кто у (?:меня|нас) (?:(?:сейчас|теперь|был|была) )*([\p{L} -]+?)(?: (?:сейчас|теперь))?$/u,
  /^(?:(?:а|и|ну) )*кто (?:был|была) (?:мо(?:им|ей)|наш(?:им|ей)) ([\p{L} -]+?)(?: (?:в|во|на|из) ([\p{L}\p{N} '-]+))?$/u,
  /^(?:(?:а|и|ну) )*как (?:зовут|звали) (?:мо(?:его|ю)|наш(?:его|у)) ([\p{L} -]+?)(?: (?:сейчас|теперь))?(?: (?:в|во|на|из) ([\p{L}\p{N} '-]+))?$/u,
];
const NO_ROLE = /(?<!\p{L})(?:favou?rite|любим\p{L}*|type|hero|idol|enemy|crush|друг|друзья|подруг\p{L}*|friends?|name|password|address|имя|адрес)(?!\p{L})/u;

/** A word for what somebody does for a living, that no line above has: "cardiologist", «массажист». A dog or a first love is no role. */
const A_JOB = /(?:er|or|ist|ian|ant|wife|physio)s?$/u;
const A_JOB_RU = /(?:лог|ист|[еёо]р|тел[ья]|ник|ниц|ач|ар[ья]|атр|шер)(?:а|у|ом|ем|ой|ша|шу|ка|ку|ей|ю|я|ь)?$/u;

/** The role a question of mine asks for: its words, English and the starts of the Russian ones. Null for family, love and friends (whokin.ts,
 * whois.ts), for pets, for a favorite, and for somebody else's. */
export function roleAsked(question: string): { en: string; inRu: string } | null {
  const q = plain(question).replace(/[\s?!.,]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const said = (russian ? ASKED_RU : ASKED).map((one) => one.exec(q)).find(Boolean)?.[1].trim();
  if (!said || NO_ROLE.test(said) || said.split(' ').length > 4) return null;
  const rows = SAME_ROLE.flatMap(([en, inRu]) => {
    const here = re(russian ? `${S}(?:${inRu})\\p{L}*$` : `${S}(?:${en})s?$`, 'u').exec(said);
    return here ? [{ en, inRu, at: here.index }] : [];
  });
  // the row that has the most of the phrase: "научный руководитель" is no boss
  const its = rows.filter(({ at }) => at === Math.min(...rows.map((row) => row.at)));
  const last = said.slice(said.lastIndexOf(' ') + 1);
  if (!its.length && (last.length < 4 || !(russian ? A_JOB_RU : A_JOB).test(last) || kinOf(last) !== null || isCloseWord(last) || PEOPLE.test(last) || PEOPLE_RU.test(last))) return null;
  if (!stillMine(its.length ? said.slice(0, its[0].at) : said.slice(0, said.length - last.length))) return null;
  if (its.length) return { en: its.map(({ en }) => en).join('|'), inRu: its.map(({ inRu }) => inRu).join('|') };
  return russian ? { en: '', inRu: last.length > 5 ? last.replace(/(?:ого|ому|ом|ем|а|у|ю|я|ь|й)$/u, '') : last } : { en: last.replace(/(?<=\p{L}{3}[^s])s$/u, ''), inRu: '' };
}

const sentences = (text: string): string[] => text.replace(/[’`]/gu, "'").match(/[^.!?…;\n\u2002]+[.!?…;]*/gu) ?? [];

const bare = (text: string) => plain(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** A line of mine that has this very question and what I wrote down under it: "Who is my dentist: Vera Lind". */
const answered = (question: string, { kind, text }: Entry): boolean =>
  kind !== 'chat' && [...text.matchAll(/: (?=.*\p{L})/gu)].some(({ index }) => ` ${bare(text.slice(0, index))}`.endsWith(` ${bare(question)}`));

/** A name as it is written: "Dr Holm", "Olga Holm", and not "New York" or "Red". */
const WRITTEN = String.raw`(?!(?:New|North|South|East|West|Not|The|Too|So|Very)(?!\p{L}))(?:(?:Dr|Mr|Mrs|Ms|Prof) \p{Lu}[\p{L}-]+|\p{Lu}\p{Ll}[\p{L}-]* \p{Lu}[\p{L}-]*(?:['’](?!s(?!\p{L}))\p{L}+)?)(?!\p{L}|['’-])`;
/** "My lawyer is Olga Holm", «Мой адвокат Ольга Крылова»: my own sentence begins with it and has the whole name. One word with a capital
 * after the role may be anything ("My teacher is Norwegian", "My landlord Airbnb account"), so that is still no answer. */
function named(role: { en: string; inRu: string }, text: string): boolean {
  const its = [role.en && `(?:${role.en})(?!\\p{L})`, role.inRu && `(?:${role.inRu})\\p{L}*`].filter(Boolean).join('|');
  const said = re(String.raw`^\s*(?:my|our|мо[йяе]|моего|мою|наш[аеу]?|нашего) ((?:\p{L}+ ){0,2}?)(?:${its})((?:'s name)?(?: now| теперь| сейчас)?(?: is(?: now)?(?: called| named)?| зовут| это| [–-])?[,:]? )(.+)$`, 'isu');
  return sentences(text.replace(/(?<=(?:^|\s)(?:Dr|Mr|Mrs|Ms|Prof))\./gu, '')).some((one) => {
    const [, between = '', , name = ''] = said.exec(one) ?? [];
    return !!name && !/\?\s*$|(?<!\p{L})(?:lol|haha\p{L}*|not|не|ех)(?!\p{L})/iu.test(one) && !FORMER.test(between) && stillMine(between) && new RegExp(`^${WRITTEN}`, 'u').test(name);
  });
}
const FORMER = /(?<!\p{L})(?:old|ex|former|first|last|previous|late|dream|favou?rite|next|best|бывш\p{L}*|прежн\p{L}*|стар\p{L}*|перв\p{L}*|прошл\p{L}*|любим\p{L}*|следующ\p{L}*)(?!\p{L})/iu;
/** What is said to the one who is it, and what they say of themselves; of a neighbor or a classmate both sides say either. */
const TO_THEM = re(`${S}(?:you|you're|ur|happy birthday|congrat\\p{L}*|thanks?|ты|вы|тебя|вас|с днем рождения|поздравля\\p{L}*|спасибо)${E}`);
const OF_THEMSELVES = re(`${S}(?:i am|i'm|this is|your|я ваш\\p{L}*|я твой|я твоя|твой|твоя|ваш|ваша)${E}`);
const BOTH_WAYS = re(`${S}(?:roommates?|flatmates?|housemates?|neighbou?rs?|colleagues?|coworkers?|classmates?|сосед\\p{L}*|коллег\\p{L}*|однокласс\\p{L}*|однокурс\\p{L}*)${E}`);

/** Whether a quoted line may stand as an answer to such a question: what I wrote down under it, my own "My lawyer is Olga Holm", and what I and
 * they write to each other ("happy birthday to the best roommate", "this is your landlord"). Any other line only has the word in it: "thank you
 * coach", written to me, says that I am the coach. */
export function saysWho(question: string, entry: Entry | undefined): boolean {
  const role = roleAsked(question);
  if (!role) return true;
  if (entry && answered(question, entry)) return true;
  if (!entry) return false;
  if (entry.kind !== 'chat') return entry.kind !== 'comment' && OWN.has(entry.kind) && named(role, entry.text);
  const is = re(`${S}(?:${[role.en && `(?:${role.en})${E}`, role.inRu && `(?:${role.inRu})`].filter(Boolean).join('|')})`);
  const both = CHAT.exec(entry.text);
  const alone = both ? null : readSaid(entry.text);
  const sides: [text: string, byMe: boolean][] = both ? [[both[2], false], [both[3], true]] : alone && !alone.group ? [[alone.words, alone.by === null]] : [];
  return sides.some(([text, byMe]) => sentences(text).some((one) => is.test(one) && !/\?\s*$/u.test(one) && ((byMe || BOTH_WAYS.test(one) ? TO_THEM : /^$/u).test(plain(one)) || (!byMe || BOTH_WAYS.test(one) ? OF_THEMSELVES : /^$/u).test(plain(one))) && !re(`${S}(?:my|his|her|their|мой|моя|моего|его|ее|их)${E}`).test(plain(one))));
}
