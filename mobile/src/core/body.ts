// "What surgeries did I have?", "How tall am I?", "What am I allergic to?", "What medicine do I take?", «Какие лекарства я принимаю?»: my own
// lines that say it of me. Most lines with "surgery" are about somebody else's, and "height" is of a desk.
//
// Asked for by name only, and never brought up. In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf, toldOf } from './nearest.ts';
import * as ru from './words.ts';

const START = '^(?:(?:so|and|а|и|ну) )?';
const rule = (is: string) => new RegExp(`${START}(?:${is})$`, 'iu');
const SURGERY = '(?:surger(?:y|ies)|operations?)';
const ASKS: [what: 'surgery' | 'height' | 'allergy' | 'medicine', is: RegExp][] = [
  ['surgery', rule(`(?:what|which|how many) ${SURGERY} (?:did|have) i (?:have|had|undergo|undergone|get)|(?:did|have) i (?:ever )?(?:have|had|get|undergo) (?:a |an |any )?${SURGERY}|when (?:was|were) my (?:(?:last|first|latest) )?${SURGERY}|when did i (?:last |first )?(?:have|get) (?:a |an |my |any )?(?:last |first )?${SURGERY}|was i ever operated on|my surger(?:y|ies)`)],
  ['surgery', rule('(?:какие|сколько) (?:у меня )?(?:было |были )?операци[ийя](?: у меня)?(?: было| были)?|(?:была|были|делали) ли (?:у меня |мне )?операци[яийю]|(?:у меня|мне) (?:была|были|делали) операци[яийю]|когда (?:у меня )?была (?:последняя |первая )?операция(?: у меня)?|когда мне делали (?:последнюю |первую )?операцию|когда меня оперировали|какие операции (?:мне делали|я перен[её]с(?:ла)?|я делал[аи]?)')],
  ['height', rule("(?:what(?: is|'s) my height|how tall am i|my height|какой у меня рост|какого я роста|(?:сколько|каков) (?:у меня |мой )рост|мой рост|какой мой рост)")],
  ['allergy', rule('what am i allergic to|(?:do i have|have i got|what are my) (?:any |an )?allerg(?:y|ies)(?: to (?<to>.+))?|am i allergic to (?<of>.+)|what allergies do i have|на что у меня (?:есть )?аллергия|(?:есть ли у меня|у меня есть) (?:какая-нибудь )?аллергия(?: на (?<on>.+))?|какая у меня аллергия')],
  ['medicine', rule('(?:what|which) (?:medicines?|medications?|meds|pills?|drugs?|antidepressants?|tablets?) (?:do|did|am|was|have) i (?:(?:currently|now|ever|regularly) )?(?:take|taking|taken|on|using|use|been on|been taking)(?: now| right now| currently| regularly)?|what (?:am|was) i (?:prescribed|medicated with)|what (?:are|were) my (?:meds|medicines?|medications?|pills)|am i (?:on|taking) any (?:meds|medicines?|medications?|pills)')],
  ['medicine', rule('как(?:ие|ое|ой) (?:лекарств[ао]|таблетки|препарат\\p{L}?|антидепрессант\\p{L}?) я (?:сейчас )?(?:пью|принимаю|пил[аи]?|принимал[аи]?)(?: сейчас)?|что я (?:сейчас )?принимаю(?: из лекарств)?|какие (?:у меня|мне прописали) (?:лекарства|таблетки)|(?:принимаю|пью) ли я (?:какие-нибудь |какие-то )?(?:лекарства|таблетки|антидепрессанты)')],
];
/** Done to me: "I had my tonsils out", «мне удалили гланды». */
const CUT = "(?:surger(?:y|ies)|operations?|implants?|graft|transplant|appendix|tonsils|gallbladder|c-section|bypass|stents?|biopsy)";
const OPERATED = new RegExp(`(?<!\\p{L})i(?:'ve| have| had| finally| just)* (?:had|got|get|underwent|undergone|woke up (?:from|after)|recover(?:ed|ing) (?:from|after)|went (?:in )?for|need(?:ed)?) (?!to )(?:[^.!?;:]{0,40} )?${CUT}(?!\\p{L})|(?<!\\p{L})i was operated on|(?<!\\p{L})(?:my|after) (?:\\p{L}+ ){0,3}${CUT} (?:was|were|went|is over|did|hurts?)|(?<!\\p{L})(?:they|the (?:doctors?|surgeons?)) (?:removed|took out|operated on) (?:my|me)(?!\\p{L})|(?<!\\p{L})(?:мне|меня) (?:\\p{L}+ ){0,2}(?:про|с|вы)?(?:оперировал\\p{L}*|(?:делал\\p{L}*|сделал\\p{L}*|назначил\\p{L}*) (?:\\p{L}+ ){0,3}операци\\p{L}+|удалил\\p{L}*|вырезал\\p{L}*|зашил\\p{L}*)|(?<!\\p{L})(?:я )?(?:сделал[аи]?|перен[её]с(?:ла)?|делал[аи]?) (?:\\p{L}+ ){0,4}операци\\p{L}+|(?<!\\p{L})(?:у меня|моя) (?:\\p{L}+ ){0,3}операци\\p{L}+|день после операции`, 'iu');
const THEIRS = /(?<!\p{L})(?:mom|mother|dad|father|sister|brother|husband|wife|son|daughter|his|her|their|cat|dog|кот\p{L}?|собак\p{L}+|мам\p{L}+|пап\p{L}+|сестр\p{L}+|брат\p{L}*|муж\p{L}*|жен\p{L}+|сын\p{L}*|доч\p{L}+|ему|ей|его|е[её]|их|кошк\p{L}+)(?:['’]s)?(?!\p{L})/iu;
const NOT_DONE = /(?<!\p{L})(?:if|would|might|afraid|dream\p{L}*|movie|series|wish|don't|didn't|won't|not|no|если|бы|снил\p{L}*|сон|фильм\p{L}*|сериал\p{L}*|не|без)(?!\p{L})/iu;
const TALL = /(?<!\p{L})(?:i(?:'m| am| was|'ve been)?|my height|я|мой рост|у меня рост|мо\p{L} рост|рост|at|при)(?!\p{L})[^.!?\n]{0,60}?(?<![\d.,])(?:1[4-9]\d|2[01]\d)(?! ?(?:[x×]|kg|кг|lbs|\$|€|₽|k(?!\p{L})|руб|мин|шаг|\p{L}+ ago))(?: ?(?:cm|см|centimet\p{L}+|сантиметр\p{L}*))|(?<!\p{L})(?:i(?:'m| am| was)|my height is) [^.!?\n]{0,20}?(?:[4-6] ?(?:'|′|ft\.?|feet|foot) ?(?:\d{1,2})?|1[.,][4-9]\d ?m(?!\p{L}))|(?<!\p{L})(?:мой )?рост (?:у меня )?(?:- |– )?(?:1[4-9]\d|2[01]\d)(?!\d)/iu;
const ALLERGIC = /(?<!\p{L})i(?:'m| am| was)? (?:(?:really|very|so|also|badly|terribly|a bit|mildly|have|have an|had an|got an) )*allerg(?:ic|y)|(?<!\p{L})my (?:\p{L}+ )?allerg(?:y|ies)|(?<!\p{L})у меня (?:\p{L}+ ){0,3}аллерги\p{L}+|(?<!\p{L})моя аллерги\p{L}+|(?<!\p{L})я аллергик/iu;
/** What medicine is called, in both languages: the kinds of it, and the names people write most. `*`: an antidepressant. */
const MEDICINES = `
*antidepressants|антидепрессант\\p{L}*|антидепрессанты
antibiotics|антибиотик\\p{L}*|антибиотики
painkillers|обезболивающ\\p{L}+|обезболивающее
birth-control pills|противозачаточн\\p{L}+|противозачаточные
sleeping pills|снотворн\\p{L}+|снотворное
muscle relaxants|миорелаксант\\p{L}*|миорелаксанты
insulin|инсулин\\p{L}*|инсулин
*fluoxetine|флуоксетин\\p{L}*|флуоксетин
*Prozac|прозак\\p{L}*|прозак
*sertraline|сертралин\\p{L}*|сертралин
*Zoloft|золофт\\p{L}*|золофт
*escitalopram|эсциталопрам\\p{L}*|эсциталопрам
*Lexapro|ципралекс\\p{L}*|ципралекс
*citalopram|циталопрам\\p{L}*|циталопрам
*paroxetine|пароксетин\\p{L}*|пароксетин
*Wellbutrin|велбутрин\\p{L}*|велбутрин
*bupropion|бупропион\\p{L}*|бупропион
*venlafaxine|венлафаксин\\p{L}*|венлафаксин
*duloxetine|дулоксетин\\p{L}*|дулоксетин
*mirtazapine|миртазапин\\p{L}*|миртазапин
*trazodone|тразодон\\p{L}*|тразодон
*fluvoxamine|феварин\\p{L}*|феварин
quetiapine|кветиапин\\p{L}*|кветиапин
lithium|лити[ийюя]\\p{L}*|литий
lamotrigine|ламотриджин\\p{L}*|ламотриджин
Xanax|ксанакс\\p{L}*|ксанакс
lorazepam|лоразепам\\p{L}*|лоразепам
phenazepam|феназепам\\p{L}*|феназепам
Atarax|атаракс\\p{L}*|атаракс
hydroxyzine|гидроксизин\\p{L}*|гидроксизин
Adderall|аддерал\\p{L}*|аддералл
Ritalin|риталин\\p{L}*|риталин
Concerta|концерт[ау] \\d+|концерта
Vyvanse|вивансе|вивансе
Strattera|страттер\\p{L}*|страттера
metformin|метформин\\p{L}*|метформин
Ozempic|оземпик\\p{L}*|оземпик
Wegovy|вегови|вегови
Mounjaro|мунджаро|мунджаро
atorvastatin|аторвастатин\\p{L}*|аторвастатин
lisinopril|лизиноприл\\p{L}*|лизиноприл
amlodipine|амлодипин\\p{L}*|амлодипин
metoprolol|метопролол\\p{L}*|метопролол
losartan|лозартан\\p{L}*|лозартан
Synthroid|синтроид\\p{L}*|синтроид
levothyroxine|(?:эутирокс|л-тироксин|тироксин)\\p{L}*|тироксин
omeprazole|омепразол\\p{L}*|омепразол
pantoprazole|пантопразол\\p{L}*|пантопразол
pancreatin|(?:панкреатин|креон|мезим)\\p{L}*|панкреатин
ibuprofen|(?:ибупрофен|нурофен)\\p{L}*|ибупрофен
Tylenol|тайленол\\p{L}*|тайленол
paracetamol|парацетамол\\p{L}*|парацетамол
aspirin|аспирин\\p{L}*|аспирин
amoxicillin|амоксициллин\\p{L}*|амоксициллин
prednisone|преднизолон\\p{L}*|преднизолон
melatonin|мелатонин\\p{L}*|мелатонин
Zyrtec|(?:зиртек|зодак)\\p{L}*|зиртек
Claritin|кларитин\\p{L}*|кларитин
gabapentin|габапентин\\p{L}*|габапентин
`.trim().split('\n').map((line) => { const [en, ...others] = line.split('|'); const name = en.replace(/^\*/u, ''); return { name, inRussian: others[others.length - 1], mood: en.startsWith('*'), is: [name.replace(/s$/u, 's?'), ...others.slice(0, -1)].join('|') }; });
const MEDICINE = `(?:${MEDICINES.map(({ is }) => is).join('|')})`;
const TAKES = '(?:tak(?:e|es|ing|en)|took|started|began|starting|on|prescribed|my|pills?|course of|back on|dose of|injected|пью|пила?|выпила?|принима\\p{L}+|принял\\p{L}?|начал\\p{L}?|назначил\\p{L}?|прописал\\p{L}?|вколол\\p{L}?|вкалыва\\p{L}+|колю|после|делаю|доз\\p{L}+|таблетк\\p{L}+|курс|хлопн\\p{L}+|на)';
const TAKEN = new RegExp(`(?<!\\p{L})${TAKES}(?!\\p{L})[^.!?\\n]{0,40}?(?<!\\p{L})(?<what>${MEDICINE})(?!\\p{L})|(?<!\\p{L})(?<what2>${MEDICINE})(?!\\p{L})[^.!?\\n]{0,25}?(?<!\\p{L})(?:себе|работает|helps?|works?|working|помога\\p{L}+|\\d+ ?(?:mg|мг))(?!\\p{L})`, 'iu');
/** The name of a medicine at all: most lines have none, and TAKEN is slow to say so. */
const NAMES_ONE = new RegExp(`(?<!\\p{L})${MEDICINE}(?!\\p{L})`, 'iu');
/** "Allergies: kiwi", "meds: ...": a note kept for it. */
const KEPT = {
  surgery: null, height: /^\P{L}*(?:my )?(?:height|рост|мой рост)(?!\p{L})/iu, allergy: /^\P{L}*(?:my )?(?:allerg(?:y|ies|ic)|(?:\p{L}+ ){0,3}аллерги\p{L}+)(?!\p{L})/iu,
  medicine: /^\P{L}*(?:my )?(?:meds?|pills?|medicines?|medications?|prescriptions?|лекарства|таблетки|мои лекарства)(?!\p{L})/iu,
};
/** Of me: "I", «у меня». "My sister" is no word of it. */
const SAYS_ME = /(?<!\p{L})(?:i|i'm|i've|im|me|we|us|я|мне|меня|мы|нам|нас|мо[йяеи]|мою|себе)(?!\p{L})/iu;
/** "Omar takes aspirin", «сестра принимает инсулин», «рост Омара 185»: a fact of somebody else's health, never told as mine. `fact`: what says it. */
const HE_DOES = /(?<!\p{L})(?:takes|uses|needs|(?:is|was|has been|'s) (?:\p{L}+ )?(?:on|taking)|принимает|принимают|пь[её]т|пьют)(?!\p{L})|(?<!\p{L})(?!(?:Today|Yesterday|Finally|Just|Then|Also|Still|Only|And|But|Never|Once|Again|\p{L}+day)(?!\p{L}))\p{Lu}\p{Ll}+ (?:took|started|used|had)(?!\p{L})/u;
const DONE_TO = /(?<!\p{L})[А-ЯЁ][а-яё]+[уюеи] (?:с?делал|удалил|вырезал|назначил|прописал|зашил)\p{L}*/u;
const ofSomebody = (part: string, fact: RegExp): boolean => {
  if (SAYS_ME.test(part)) return false;
  const said = fact.exec(part);
  const upTo = said ? part.slice(0, said.index + said[0].length) : part;
  return HE_DOES.test(part) || DONE_TO.test(part) || THEIRS.test(upTo) || (upTo.match(/(?<=\p{L} )[А-ЯЁ][а-яё]{2,}/gu) ?? []).some((word) => !NAMES_ONE.test(word));
};
/** Said to somebody about them, or about somebody else. */
const NOT_ME = /(?<!\p{L})(?:you|u|your|ur|he|she|him|her|his|should|if|ты|тебе|тебя|твой|твоя|он|она|ему|ей|если|мам\p{L}+)(?!\p{L})/iu;
const OWN = new Set(['my note', 'Keep note', 'diary', 'Facebook post', 'X post', 'Instagram post', 'Threads post', 'my words', 'my answer']);

export function byBody(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/ё/gu, 'е').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  const [what, is] = ASKS.find((one) => one[1].test(q)) ?? [];
  if (!what || !is) return null;
  const hide = careHidden(marks, question, life.today);
  const says = what === 'surgery' ? OPERATED : what === 'height' ? TALL : what === 'allergy' ? ALLERGIC : TAKEN;
  const found: { entry: Entry; part: string; text: string }[] = [];
  const kept: Entry[] = [];
  for (const entry of life.found) {
    const own = OWN.has(entry.kind);
    // what I wrote to somebody counts too when it is said of me
    const its = own || what === 'surgery' || entry.kind !== 'chat' ? null : toldOf(entry);
    const wrote = its ? its.mine || (its.by === null ? its.words : '') : '';
    const mine = own ? entry.text : NOT_ME.test(wrote) ? null : wrote;
    if (!mine || entry.day > life.today || hide?.(entry)) continue;
    const text = mine.replace(/[’‘]/gu, "'");
    const note = entry.kind === 'my note' || entry.kind === 'Keep note';
    if (note && KEPT[what]?.test(text) && !/(?<!\p{L})(?:у|of|for) (?!меня|нас|me)\p{Lu}/u.test(text.split(/[:\n]/u)[0]) && !ofSomebody(text.split(/[:.\n]/u)[0], says)) { kept.push(entry); continue; }
    if (what === 'medicine' && !NAMES_ONE.test(text)) continue;
    if (!says.test(text) || (!own && says.exec(text)?.groups?.what2)) continue; // a list of what to buy says nothing of who takes it
    const head = note ? headOf(text) : '';
    const parts = [head, ...text.slice(head ? head.length + 2 : 0).split(/(?<=[.!?…;\n])\s+/u)].filter(Boolean);
    const part = parts.find((one) => says.test(one) && !/\?\s*$/u.test(one) && !(what === 'surgery' ? DONE_TO.test(one) && !SAYS_ME.test(one) : ofSomebody(one, says)) && !(what === 'surgery' && (THEIRS.test(one) || THEIRS.test(head) || NOT_DONE.test(one))));
    if (part) found.push({ entry, part, text });
  }
  found.sort((a, b) => (a.entry.day < b.entry.day ? 1 : -1));
  const nothing = (en: string, inRussian: string): Reply => ({ kind: 'unknown', why: russian ? inRussian : en, rest: [], sure: true, settled: true });
  const told = (say: string, lines: Entry[]): Reply => ({ kind: 'answer', from: 'note', say, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true, ruled: true });
  const entries = found.map(({ entry }) => entry);
  const to = (Object.values(is.exec(q)?.groups ?? {}).find(Boolean) ?? '').toLowerCase().replace(/^(?:the|any) |^(?:anything|something|что-нибудь|что-то|что-либо)$/u, '');
  // what I wrote down for it is the answer; asked of one thing, when it has that thing
  const [last] = kept.sort((a, b) => (a.day < b.day ? 1 : -1)).filter(({ text }) => text.toLowerCase().includes(to.slice(0, Math.max(4, to.length - 2))));
  if (last && !/antidepress|антидепресс/iu.test(q)) return told(phrase(last, russian), [last, ...entries]);
  const line = ({ entry, part, text }: (typeof found)[number]) => phrase(entry.kind === 'chat' || text.startsWith(part) ? entry : { ...entry, text: part }, russian);
  if (what === 'height') return found.length ? told(line(found[0]), entries.slice(0, 1)) : nothing('Nothing here says how tall I am.', 'Рост здесь не записан.');
  if (what === 'allergy') {
    const its = found.filter(({ part }) => part.toLowerCase().includes(to.slice(0, Math.max(4, to.length - 2))));
    return its.length ? told(line(its[0]), its.map(({ entry }) => entry)) : nothing('Nothing here says I have an allergy.', 'Об аллергии здесь ничего не сказано.');
  }
  if (!found.length) return what === 'surgery' ? nothing('My own lines tell of no surgery of mine.', 'В моих записях нет моей операции.') : nothing('Nothing here says what medicine I take.', 'Здесь не сказано, какие лекарства я принимаю.');
  if (what === 'medicine') {
    // each by its name, with the last month a line of mine has it; asked of now, those of the last year
    const mood = /antidepress|антидепресс/iu.test(q);
    const now = /(?<!\p{L})(?:do|am|are|currently|now|пью|принимаю|сейчас)(?!\p{L})/iu.test(q);
    const names = new Map<string, Entry>();
    for (const { entry, part } of found) {
      const said = TAKEN.exec(part)?.groups;
      const its = MEDICINES.filter(({ is: one }) => new RegExp(`^(?:${one})$`, 'iu').test(said?.what ?? said?.what2 ?? ''));
      for (const one of its) if ((!mood || (one.mood && one.name !== 'antidepressants')) && !names.has(russian ? one.inRussian : one.name)) names.set(russian ? one.inRussian : one.name, entry);
    }
    const all = [...names];
    const late = all.filter(([, { day }]) => Date.parse(life.today) - Date.parse(day.slice(0, 10).padEnd(10, '-01')) < 366 * 864e5);
    const shown = (now && late.length ? late : all).slice(0, 8);
    if (!shown.length) return mood ? null : told(line(found[0]), entries);
    if (shown.length === 1) return told(line(found.find(({ entry }) => entry === shown[0][1]) ?? found[0]), [shown[0][1]]);
    return told(`${russian ? 'Из моих записей' : 'From my own lines'}: ${shown.map(([name, { day }]) => `${name} (${dateOf(day.slice(0, 7), russian)})`).join(', ')}.`, shown.map(([, entry]) => entry));
  }
  // days one after the other tell of one surgery
  const days = found.filter(({ entry }, i) => i === found.length - 1 || Math.abs(Date.parse(entry.day.slice(0, 10).padEnd(10, '-01')) - Date.parse(found[i + 1].entry.day.slice(0, 10).padEnd(10, '-01'))) > 21 * 864e5);
  if (/last|latest|послед/iu.test(q) || /^(?:when|когда)/iu.test(q)) { const one = /first|перв/iu.test(q) ? days[days.length - 1] : days[0]; return told(line(one), [one.entry, ...entries.filter((entry) => entry !== one.entry)]); }
  if (days.length === 1) return told(line(days[0]), entries);
  const each = days.slice(0, 4).map(({ entry, part }) => `${russian ? '«' : '“'}${part.replace(/[.:;]+$/u, '').split(' ').slice(0, 14).join(' ')}${russian ? '»' : '”'} (${dateOf(entry.day.slice(0, 7), russian)})`);
  return told(russian ? `Из моих записей: ${each.join('; ')}.` : `From my own lines: ${each.join('; ')}.`, days.map(({ entry }) => entry));
}
