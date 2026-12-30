// What people ask every day and no single line answers: "What does Mom like?", "Who lives in Lisbon?", "What concerts did I go to?", "When did I last
// swim?", "What was the last thing I bought?", "What did I want to be when I was a kid?", "What was my job at Lumen?", "What does my name mean?".
// Each is told by the lines that say it, or by the plain word that none does.
//
// In English and Russian. Phone-only.

import { placeAsked } from './again.ts';
import { careHidden, stem, type Entry, type Marks } from './ask.ts';
import { asWords, isNamed, timeOf, whomIn } from './closest.ts';
import { isKept } from './companions.ts';
import { hurts } from './gentle.ts';
import { asSaid, INTIMATE, OWN, partsOf, saying, toldOfAll } from './iwrote.ts';
import { dateOf, fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf, toldOf } from './nearest.ts';
import { firstOf } from './names.ts';
import { HEAVY } from './thisday.ts';
import { everyJob } from './workedat.ts';
import { aSecret } from './nohint.ts';
import * as ru from './words.ts';

const nothing = (why: string): Reply => ({ kind: 'unknown', why, rest: [], sure: true, settled: true });
const newestFirst = (a: Entry, b: Entry) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
const joined = (each: string[], russian: boolean) => (each.length > 1 ? `${each.slice(0, -1).join(', ')} ${russian ? 'и' : 'and'} ${each[each.length - 1]}` : each[0]);
const calm = (text: string) => !INTIMATE.test(text) && !hurts(text) && !HEAVY.test(text);
/** What I said in a line: all of my own, and my side of a chat. */
const mineIn = (entry: Entry): string => {
  if (OWN.has(entry.kind)) return entry.text;
  const told = entry.kind === 'chat' ? toldOf(entry) : null;
  return told ? told.mine || (told.by === null ? told.words : '') : '';
};

// ---------- what they like ----------

const LIKES = /^what (?:does|did|do) (?<who>.+?) (?:really |usually |also )?(?<how>like|love|enjoy|adore|hate|dislike)(?: (?:most|the most|best|to do|doing|in general))?$|^what (?:doesn't|does) (?<who2>.+?) (?<not>not like|like not)$|^что (?:(?:очень |больше всего )?(?<ruHow>любит|обожает|ненавидит|не любит) (?<ruWho>.+)|(?<ruWho2>.+?) (?:очень |больше всего )?(?<ruHow2>любит|обожает|ненавидит|не любит)(?: делать)?|(?:больше всего )?нравится (?<ruWho3>.+))$/iu;
const NO_OBJECT = '(?!(?:to )?(?:yo+u+y*|u|ya|it|its|that|this|these|those|them|him|her|he|she|us|both|all|how|when|what|why|where|if|your|ur|the (?:way|idea|one|fact)|being|having (?:you|u)|seeing you|me|my (?:love|baby)|so much|too|more|better|not)(?!\\p{L}))';
const LOVE = new RegExp(`(?<!\\p{L})(?:i|we) (?:(?:really|just|also|so|always|absolutely|do|still|kinda) )*(?:love|like|adore|enjoy|prefer)(?!\\p{L}) (${NO_OBJECT}\\p{L}[^.!?\\n…;:]*)|(?<!\\p{L})my fav(?:ou?rite|e)? (\\p{L}[^.!?\\n…;:]* (?:is|are) [^.!?\\n…;:]+)`, 'iu');
const HATE = new RegExp(`(?<!\\p{L})(?:i|we) (?:(?:really|just|also|so|absolutely) )*(?:hate|can't stand|don't like|dislike)(?!\\p{L}) (${NO_OBJECT}\\p{L}[^.!?\\n…;:]*)`, 'iu');
const NO_OBJECT_RU = '(?!(?:тебя|тебе|вас|ее|его|их|это|этого|что|когда|как|все|всех|меня|нас|вам|если|там|тут|так|и|но|а|очень|больше)(?!\\p{L}))';
const LOVE_RU = new RegExp(`(?<!\\p{L})(?<!не )(?:люблю|обожаю|мне (?:очень |так )?нрав(?:ит|ят)ся) (${NO_OBJECT_RU}\\p{L}[^.!?\\n…;:]*)`, 'iu');
const HATE_RU = new RegExp(`(?<!\\p{L})(?:не люблю|ненавижу|терпеть не могу|мне не нрав(?:ит|ят)ся) (${NO_OBJECT_RU}\\p{L}[^.!?\\n…;:]*)`, 'iu');
/** In a chat a new thought often begins with no period before it: "I like green Something is wrong". */
/** "I love itt", "I love uuuu", «люблю бесконечно»: said to me, and no thing. */
const NO_THING = /(?<!\p{L})(?:i+t+s*|y+o+u+r*s*|u+|y+a+|y[ouiy]{1,3}s*)(?!\p{L})|(\p{L})\1\1|(?<!\p{L})(?:my (?:stranger|human|person|man|woman|girl|boy|wife|husband)|бесконечно|безумно|сильно|всем сердцем|больше всех|больше всего|крепко|целую|скучаю)(?!\p{L})/iu;
const NEXT_THOUGHT = / (?=(?:I|I'm|But|And|So|We|You|It|It's|What|Do|Can|No|Yes|Ok|Oki|Okay|Why|The|This|That|He|She|They|How|When|If|Just|My|А|И|Но|Я|Мы|Ты|Да|Нет|Ну|Это|Что|Как|Он|Она|Там|Вот|Мне|Если|У|В|На|С) )|\p{Extended_Pictographic}|\)/u;
const OF_US = /(?<!\p{L})(?:you|u|ur|your|baby|babe|our (?:love|sex)|тебя|тебе|тобой|твой|твоя|твои|твою)(?!\p{L})/iu;

export function whatTheyLike(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const asked = LIKES.exec(q)?.groups;
  const who = asked?.who ?? asked?.who2 ?? asked?.ruWho ?? asked?.ruWho2 ?? asked?.ruWho3;
  if (!asked || !who || /^(?:i|we|you|they|people|me|я|мы|мне|нам|ты|тебе|людям|люди)$/iu.test(who)) return null;
  const words = asWords(who).split(' ');
  const them = words.length < 4 ? whomIn(words, life, marks).filter(isNamed) : [];
  const typed = words.length === 1 ? ru.typedName(words[0]) : null;
  const alike = them.length || !typed ? [] : life.people.filter(({ name: one, group }) => !group && ru.nameHasTyped(firstOf(one), typed));
  const name = them.length === 1 ? them[0].name : alike.length === 1 ? alike[0].name : null;
  if (!name || isKept(name, marks, true)) return null;
  const russian = ru.isCyrillic(q);
  const bad = /hate|dislike|not|ненавид|не люб/iu.test(asked.how ?? asked.not ?? asked.ruHow ?? asked.ruHow2 ?? '');
  const hide = careHidden(marks, question, life.today);
  const by = new Map<string, { said: string; entry: Entry; strong: boolean }>();
  for (const entry of life.found) {
    if (entry.kind !== 'chat' || entry.day > life.today || hide?.(entry)) continue;
    const told = toldOf(entry);
    if (!told || told.group || told.by !== name) continue;
    for (const part of partsOf(told.words)) {
      const its = (ru.isCyrillic(part) ? (bad ? HATE_RU : LOVE_RU) : bad ? HATE : LOVE).exec(part);
      if (!its || /\?\s*$/u.test(part)) continue;
      const said = part.slice(its.index).split(NEXT_THOUGHT)[0].replace(/[\s,–-]+$/u, '');
      const many = said.split(' ').length;
      if (many < (ru.isCyrillic(part) ? 2 : 3) || many > 14 || OF_US.test(said) || NO_THING.test(said) || (bad ? INTIMATE.test(part) || HEAVY.test(part) || /(?<!\p{L})(?:myself|life|living|себя|жизнь)(?!\p{L})/iu.test(said) : !calm(part) || aSecret(part))) continue;
      const key = said.toLowerCase();
      if (!by.has(key) || (by.get(key) as { entry: Entry }).entry.day < entry.day) by.set(key, { said, entry, strong: /love|adore|fav|enjoy|hate|люблю|обожаю|ненавижу/iu.test(said) });
    }
  }
  const all = [...by.values()].sort((a, b) => Number(b.strong) - Number(a.strong) || newestFirst(a.entry, b.entry));
  if (!all.length) return bad ? nothing(russian ? 'В сообщениях мне этого нет.' : `Nothing ${firstOf(name)} wrote to me says so.`) : null;
  const each = all.slice(0, 3).map(({ said, entry }) => `${russian ? `«${said}»` : `“${said}”`} (${dateOf(entry.day.slice(0, 7), russian)})`);
  const lines = all.map(({ entry }) => entry);
  return { kind: 'answer', from: 'chats', say: russian ? `${ru.personRu(firstOf(name)).replace(/^\p{L}/u, (one) => one.toUpperCase())}, из сообщений мне: ${joined(each, true)}.` : `${firstOf(name)} wrote to me: ${joined(each, false)}.`, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true, ruled: true };
}

// ---------- who lives there ----------

const LIVES_THERE = /^(?:who(?: (?:of|among) my friends| else)? (?:lives|is living|lived)|(?:which|what) (?:of my )?(?:friends|people)(?: (?:do i know |of mine )?(?:who |that )?)?(?:live|are living)|who do i know(?: who lives| living)?|do i (?:know|have) (?:anyone|anybody|someone|somebody|friends|any friends)(?: who lives| living)?) in (?<at>\p{L}.*)$|^(?:кто(?: из (?:моих )?(?:друзей|знакомых|подруг|близких))? (?:сейчас |еще )?(?:живет|жил)|кого я знаю|кто у меня (?:есть|живет)|у меня есть (?:друзья|знакомые|кто-нибудь)|есть ли у меня (?:друзья|знакомые|кто-нибудь)) (?:в|во|на) (?<at2>\p{L}.*)$/iu;
const LIVE = /(?<!\p{L})(?:i|we)(?:'m| am| are|'re|'ve| have)? (?:(?:now|already|still|just|currently|also|both) )*(?:live|living|moved|based|moving|relocated)(?!\p{L})(?: (?:now|back|here|with \p{L}+|alone))* (?:in|to|at) (?<at>(?:the )?\p{L}+(?: \p{L}+)?)|(?<!\p{L})(?<!не )(?<!хочу )(?:живу|живем|переехал[аи]?|переехали|переезжаю) (?:(?:сейчас|уже|теперь|все еще|пока|давно|жить) )*(?:в|во|на) (?<at2>\p{L}+(?:[ -]\p{L}+)?)/iu;
/** "Hugo lives in Lisbon", «Глеб переехал в Лиссабон», in a line of mine. */
const THEY_LIVE = '(?: (?:(?:now|already|still|just|currently|also) )*(?:lives?|is living|moved|has moved|relocated|is based)(?: (?:now|back))? (?:in|to) (?<at>(?:the )?\\p{L}+(?: \\p{L}+)?)| (?:(?:сейчас|уже|теперь|тоже) )*(?:живет|переехал[аи]?|жив[ае]т) (?:(?:сейчас|уже|теперь|жить) )*(?:в|во|на) (?<at2>\\p{L}+(?:[ -]\\p{L}+)?))';
const SOMEBODY_LIVES = new RegExp(THEY_LIVE, 'iu');
/** Letters whose small and big forms are plain, in a name and in the lines alike. */
const PLAIN = /^[a-zа-яё\d]+$/iu;
const folded = (text: string) => text.toUpperCase().toLowerCase();
const capital = (text: string) => text.replace(/(?<!\p{L})\p{L}/gu, (one) => one.toUpperCase());

export function whoLivesThere(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const typed = (LIVES_THERE.exec(q)?.groups?.at ?? LIVES_THERE.exec(q)?.groups?.at2)?.replace(/ (?:now|today|currently|сейчас)$/iu, '');
  if (!typed) return null;
  const known = (text: string) => placeAsked(capital(text)).known;
  const there = known(typed);
  if (!there.length) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  // where each said last that they live
  const last = new Map<string, { entry: Entry; at: string[] }>();
  const keep = (name: string, entry: Entry, at: string[]) => { const had = last.get(name); if (at.length && /\p{L}{2}/u.test(name) && !isKept(name, marks, false) && (!had || had.entry.day < entry.day)) last.set(name, { entry, at }); };
  const names = [...new Set(life.people.filter(({ group }) => !group).map(({ name }) => name))].filter((name) => firstOf(name).length > 2 && /\p{L}{2}/u.test(firstOf(name)));
  // a pattern for each of a thousand names is made and tried only when a line has that name in it at all
  const theirs = names.map((name) => ({ name, start: /^[\p{L}\p{N}]+/u.exec(firstOf(name))?.[0] ?? '', says: null as RegExp | null })).map((one) => ({ ...one, start: PLAIN.test(one.start) ? folded(one.start) : '' }));
  const LIVING = /(?<!\p{L})(?:lives?|living|moved|relocated|based|жив[её]т|переехал\p{L}?)(?!\p{L})/iu;
  for (const entry of life.found) {
    if (entry.day > life.today || hide?.(entry)) continue;
    if (entry.kind === 'chat') {
      const told = toldOf(entry);
      if (!told?.by || told.group) continue;
      const its = LIVE.exec(told.words.replace(/ё/gu, 'е'))?.groups;
      if (its) keep(told.by, entry, known(its.at ?? its.at2 ?? ''));
    } else if (OWN.has(entry.kind) && LIVING.test(entry.text)) {
      const text = entry.text.replace(/ё/gu, 'е');
      if (!SOMEBODY_LIVES.test(text)) continue;
      const small = folded(text);
      for (const one of theirs) {
        if (!small.includes(one.start)) continue;
        one.says ??= new RegExp(`(?<!\\p{L})${firstOf(one.name).replace(/[^\p{L}\p{N}]/gu, '.')}${THEY_LIVE}`, 'iu');
        const its = one.says.exec(text)?.groups;
        if (its) keep(one.name, entry, known(its.at ?? its.at2 ?? ''));
      }
    }
  }
  const its = [...last].filter(([, { at }]) => at.some((one) => there.includes(one))).sort((a, b) => newestFirst(a[1].entry, b[1].entry));
  if (!its.length) return nothing(russian ? 'Здесь не сказано, кто там живёт.' : `Nothing here says who lives in ${capital(typed)}.`);
  const each = its.slice(0, 6).map(([name, { entry }]) => `${firstOf(name)} (${dateOf(entry.day.slice(0, 7), russian)})`);
  const lines = its.map(([, { entry }]) => entry);
  return { kind: 'answer', from: fromOf(lines[0]), say: russian ? `Судя по сообщениям и записям: ${joined(each, true)}.` : `By what was written then: ${joined(each, false)}.`, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true, ruled: true };
}

// ---------- the concerts I went to ----------

/** Where one goes: how the question calls it, and how a line does. */
const KINDS: { asks: RegExp; is: RegExp; en: string; inRussian: string }[] = `
concerts?|gigs?|live shows?;концерт\\p{L}*;concerts;концертах
museums?;музе\\p{L}+;museums;музеях
exhibitions?|exhibits?|art shows?;выстав\\p{L}+;exhibitions;выставках
theat(?:er|re)s?|plays;театр(?!альн)\\p{L}*|спектакл\\p{L}+;the theater;театре
operas?;опер(?:а|у|ы|е|ой|ах);the opera;опере
ballets?;балет\\p{L}*;the ballet;балете
restaurants?|cafes?|coffee shops?;ресторан\\p{L}*|кафе|кофейн\\p{L}+;restaurants and cafes;ресторанах и кафе
bars?|pubs?|clubs?;(?<!за)бар(?:е|ы|ах|у)?|паб\\p{L}{0,2};bars;барах
festivals?;фестивал\\p{L}+;festivals;фестивалях
beach(?:es)?;пляж\\p{L}*;beaches;пляжах
castles?|fortress(?:es)?;замок|замк\\p{L}+|крепост\\p{L}+;castles;замках
churches|church|cathedrals?|monaster(?:y|ies);церк\\p{L}+|собор(?:е|ы|у|ах|а)?|монастыр\\p{L}+;churches;церквях
zoos?|aquariums?;зоопарк\\p{L}*|океанариум\\p{L}*|аквариум\\p{L}*;zoos and aquariums;зоопарках
galler(?:y|ies);галере\\p{L}+;galleries;галереях
weddings?(?! (?:ring|dress|anniversar|photo|gift|planner|cake));свадьб\\p{L}+;weddings;свадьбах
part(?:y|ies);вечеринк\\p{L}+|тусовк\\p{L}+;parties;вечеринках
conferences?;конференци\\p{L}+;conferences;конференциях
lectures?;лекци\\p{L}+;lectures;лекциях
`.trim().split('\n').map((line) => { const [en, inRu, called, calledRu] = line.split(';'); const all = `(?:${en}|${inRu})`; return { asks: new RegExp(`^${all}$`, 'iu'), is: new RegExp(`(?<!\\p{L})${all}(?!\\p{L})`, 'iu'), en: called, inRussian: calledRu }; });
const WHICH_KIND = /^(?:(?:what|which)|(?:show me |list )?(?:all )?(?:the |my )?) ?(?<kind>\p{L}+(?: shops?)?) (?:(?:did|have|had) i |(?:that )?i(?:'ve| have)? )(?:ever |already )?(?:go(?:ne)?|went|be(?:en)?|visit(?:ed)?|see|seen|saw|attend(?:ed)?|eat(?:en)?|was)(?: (?:to|at|in))?$|^(?:(?:на|в) каких (?<ru>\p{L}+) я (?:уже |когда-нибудь )?(?:был|бывал|побывал|ходил|ел)\p{L}?|какие (?<ru2>\p{L}+) я (?:уже )?(?:посе[тщ]\p{L}+|видел\p{L}?|смотрел\p{L}?))$/iu;
const TIME = / (?:in|during|в|за) (?:19|20)\d\d(?: году?)?$| (?:last|this) year$| в (?:этом|прошлом) году$/iu;
const WAS_THERE = /(?<!\p{L})(?:went|was|were|been|visited|saw|seen|attended|took me|spent|came back|watched|ate|had (?:dinner|lunch|breakfast|brunch|coffee|drinks)|(?:с|по)?ходил[аи]?|был[аи]?|побывал[аи]?|посетил[аи]?|(?:по|у)?видел[аи]?|(?:по)?смотрел[аи]?|(?:по)?слушал[аи]?|съездил[аи]?|ездил[аи]?|попал[аи]?|(?:по)?ели|(?:по)?ела?|(?:по)?обедал[аи]?|(?:по)?ужинал[аи]?|(?:по)?завтракал[аи]?|посидел[аи]?|сидел[аи]?|зашл[аи]|забрел[аи]?|вернулись|вернулась|вернулся)(?!\p{L})/iu;
const NOT_THERE = /(?<!\p{L})(?:want(?:ed)?|would|should|could|will|gonna|going to|tomorrow|next (?:week|month|year)|didn't|don't|never|cancel\p{L}*|if|miss(?:ed)?|sell|work(?:ed|s)? (?:at|in)|хочу|хотел\p{L}*|пойд\p{L}+|завтра|если|бы|отмен\p{L}+|не|будет|будем|надо|можно|работал\p{L}* в)(?!\p{L})|\?\s*$/iu;

/** "We went to a concert", and not "I dressed as if for a wedding". */
function wasAtSuch(is: RegExp, part: string): boolean {
  const [went, there] = [WAS_THERE.exec(part), is.exec(part)];
  if (!went || !there || NOT_THERE.test(part)) return false;
  const between = part.slice(Math.min(went.index, there.index), Math.max(went.index, there.index));
  return between.length <= 70 && !/(?<!\p{L})(?:like|as if|as for|about|как|будто|словно|про)(?!\p{L})/iu.test(between);
}

export function wentToSuch(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const asked = WHICH_KIND.exec(q.replace(TIME, ''))?.groups;
  const said = asked?.kind ?? asked?.ru ?? asked?.ru2;
  const kind = said ? KINDS.find(({ asks }) => asks.test(said)) : undefined;
  if (!kind) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const inTime = TIME.test(q) ? timeOf(q.toLowerCase(), life.today) : null;
  const says = (part: string) => wasAtSuch(kind.is, part);
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && (!inTime || inTime(entry.day)) && partsOf(entry.text).some(says)).sort(newestFirst);
  if (!its.length) return null;
  return toldOfAll(its.map((entry) => ({ entry })), says, russian, life, russian ? `${/^[аоуэи]/u.test(kind.inRussian) ? 'об' : 'о'} ${kind.inRussian}` : kind.en);
}

// ---------- the last time I did it ----------

/** What one does: how the question says it, and how I say that I did. */
const ACTIONS: { asks: RegExp; did: RegExp }[] = `
swim|swam|go swimming|went swimming|плавал|купал(?:ся|ась);swam|went swimming|was swimming|went for a swim|(?:по|на|с)?плавал[аи]?|(?:ис|на)?купал(?:ся|ась|ись)
(?:go|went) to the gym|was (?:i )?at the gym|work(?:ed)? out|(?:был|ходил)[аи]? в (?:спорт)?зал\\p{L}*|тренировал(?:ся|ась);(?:went|was|been|got|back) (?:to|at|from) the gym|(?:i|we) worked out|(?:с|по)?ходил[аи]? в (?:спорт|тренаж[её]рный )?зал|был[аи]? в (?:спорт|тренаж[её]рном )?зал[еу]|(?:по)?тренировал(?:ся|ась)
run|ran|go running|went running|go for a run|jog|бегал;went for a run|went running|went jogging|jogged|ran \\d+|(?:по)?бегал[аи]?|пробежал[аи]?
(?:ride|rode)(?: a| my)? horse|go horseback riding|(?:катал|ездил)\\p{L}* (?:на лошади|верхом);rode (?:a |my )?horses?|went horseback riding|horse riding|(?:по)?катал(?:ся|ась|ись) на лошад\\p{L}+|(?:по)?ездил[аи]? верхом
(?:ride|rode)(?: a| my)? bi(?:ke|cycle)|go cycling|(?:катал|ездил)\\p{L}* на вел\\p{L}+;rode (?:a |my |our )?bi(?:ke|cycle)s?|went cycling|biked|(?:по)?катал(?:ся|ась|ись) на вел\\p{L}+|(?:по|с)?ездил[аи]? на вел\\p{L}+
(?:go |went )?ski(?:ed|ing)?|катал\\p{L}* на лыжах;went skiing|skied|(?:по)?катал(?:ся|ась|ись) на лыжах
(?:go |went )?(?:ice )?skat(?:e|ed|ing)|катал\\p{L}* на коньках;went (?:ice )?skating|skated|(?:по)?катал(?:ся|ась|ись) на коньках
danced?|go dancing|went dancing|танцевал;danced|went dancing|(?:по)?танцевал[аи]?
(?:go |went )?hik(?:e|ed|ing)|(?:был|ходил)[аи]? в (?:поход\\p{L}*|горы|горах);went hiking|hiked|(?:с)?ходил[аи]? в (?:поход|горы)|был[аи]? в (?:походе|горах)
(?:do|did) yoga|занимал\\p{L}* йогой;did yoga|went to yoga|yoga class|(?:по)?занимал(?:ся|ась) йогой|(?:с)?ходил[аи]? на йогу
(?:get|got|have|had) a massage|(?:был|ходил)[аи]? на массаж\\p{L}*;(?:got|had|went for) (?:a |an |my )?(?:\\p{L}+ )?massage|(?:с)?ходил[аи]? на массаж|был[аи]? на массаже
(?:get|got|have|had) (?:a |my )?hair ?cut|(?:cut|dyed?|color(?:ed)?) my hair|(?:под|по)?стриг\\p{L}+;(?:got|had) (?:a |my )?(?:hair ?cut|hair cut|hair done)|cut my hair|(?:под|по|о)стриг(?:ся|лась|ла)|красил\\p{L}* волосы
(?:play|played) (?:the )?violin|играл[аи]? на скрипке;played (?:the |my )?violin|(?:по)?играл[аи]? на скрипке
(?:play|played) (?:the )?guitar|играл[аи]? на гитаре;played (?:the |my )?guitar|(?:по)?играл[аи]? на гитаре
(?:play|played) (?:the )?piano|играл[аи]? на (?:пианино|фортепиано);played (?:the |my )?piano|(?:по)?играл[аи]? на (?:пианино|фортепиано)
(?:go |went )?(?:to )?(?:the )?(?:movies|cinema|movie theater)|(?:был|ходил)[аи]? в кино;went to (?:the |a )?(?:movies?|cinema)|saw a movie|(?:с)?ходил[аи]? в кино|был[аи]? в кино
(?:draw|drew|paint(?:ed)?)|рисовал;drew|painted|(?:по|на)?рисовал[аи]?
bak(?:e|ed)|пекл?а?;baked|(?:ис|на)пекл?а?
moved?|переезжал;moved (?:to|into)|переехал[аи]?
`.trim().split('\n').map((line) => { const [asks, did] = line.split(';'); return { asks: new RegExp(`^(?:${asks})[аи]?$`, 'iu'), did: new RegExp(`(?<!\\p{L})(?:${did})(?!\\p{L})`, 'iu') }; });
const LAST_DID = /^(?:when did i last (?<a>.+)|when was the last time (?:that )?i (?<b>.+)|(?:when did i )(?<c>.+) (?:last|the last time)|когда я (?:в )?последний раз (?<d>.+)|когда (?:в )?последний раз я (?<e>.+))$/iu;
/** "What was the last thing I bought?", "What did I buy in December?" */
const THINGS_DONE: { asks: RegExp; did: RegExp }[] = [
  { asks: /^(?:buy|bought|купил[аи]?|покупал[аи]?)$/iu, did: /(?<!\p{L})(?:(?:i|we) (?:\p{L}+ )?(?:bought|purchased|ordered)|bought|купил[аи]?|заказал[аи]?|прикупил[аи]?)(?!\p{L})(?! (?:по|с) \p{L}+ (?:хлеб|молок))/iu },
  { asks: /^(?:cook|cooked|приготовил[аи]?|готовил[аи]?|сварил[аи]?)$/iu, did: /(?<!\p{L})(?:cooked|made (?:dinner|lunch|breakfast|soup|pasta|a pie|a cake)|(?:при|на)?готовил[аи]?|сварил[аи]?|пожарил[аи]?|испекл?а?)(?!\p{L})/iu },
  { asks: /^(?:lose|lost|потерял[аи]?)$/iu, did: /(?<!\p{L})(?:i (?:\p{L}+ )?lost (?:my|the|a)|потерял[аи]?)(?!\p{L})(?! (?:interest|weight|hope|patience|mind|temper|control|sleep|faith|time|way|job|voice|appetite|интерес|сознани|вес|надежд|терпени|контроль|время|голос|аппетит|работу|всякий))/iu },
  { asks: /^(?:break|broke|сломал[аи]?|разбил[аи]?)$/iu, did: /(?<!\p{L})(?:i (?:\p{L}+ )?broke (?:my|the|a)|(?:с|по)ломал[аи]?|разбил[аи]?)(?!\p{L})/iu },
];
const LAST_THING = /^(?:what(?: was|'s| is) the last thing (?:that )?i (?<a>\p{L}+)|what did i (?<b>\p{L}+) last|что я (?:в )?последн(?:ий раз|ее|им) (?<c>\p{L}+)|что (?:было )?последнее(?:,)? (?:что )?я (?<d>\p{L}+))$/iu;
const THING_THEN = /^(?:what did i (?<a>buy|cook|lose|break)|что я (?<b>\p{L}+)) (?<time>(?:in|on|last|this|yesterday|today|в|во|на|прошл\p{L}+|вчера|сегодня|летом|зимой|весной|осенью)(?: .+)?)$/iu;
const NOT_DONE = /(?<!\p{L})(?:want(?:ed)?|would|should|could|will|gonna|going to|tomorrow|didn't|don't|never|if|almost|nearly|haven't|hasn't|хочу|хотел\p{L}*|завтра|если|бы|не|чуть|почти|надо|давно)(?!\p{L})|\?\s*$/iu;
/** Somebody else did: "Leo swam", «мама купалась», "you bought". */
const OTHERS = /(?<!\p{L})(?:he|she|they|you|who|mom|dad|mother|father|brother|sister|husband|wife|friend|он|она|они|ты|вы|кто|мам\p{L}|пап\p{L}|муж|сын|дочь|дочк\p{L}|кот|кошк\p{L}|собак\p{L}|сестр\p{L}|брат|подруг\p{L}|друг)(?!\p{L})/iu;

/** Of a long sentence, from the part of it that says so: "…and got a haircut on the way". */
export function fromThere(entry: Entry, says: (part: string) => boolean, is: RegExp, russian: boolean): string {
  const part = (partsOf(entry.text).find(says) ?? entry.text).replace(/[;:,]+$/u, '');
  const said = is.exec(part);
  const at = said?.index ?? 0;
  if (!says(partsOf(entry.text)[0]) && entry.text.length <= 160 && said) return phrase({ ...entry, text: part }, russian);
  // eighteen words of a line are told
  if (part.slice(0, at + (said?.[0].length ?? 0)).split(/\s+/u).length < 17) return saying(entry, says, russian);
  const from = Math.max(...[', ', ' and ', ' but ', ' и ', ' а ', ' но '].map((one) => part.lastIndexOf(one, at)), part.lastIndexOf(' ', at - 40));
  return phrase({ ...entry, text: `…${part.slice(from).replace(/^[\s,]+/u, '')}` }, russian);
}

export function lastDone(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const one = LAST_DID.exec(q)?.groups;
  const thing = LAST_THING.exec(q)?.groups;
  const then = thing ? undefined : THING_THEN.exec(q)?.groups;
  const words = one ? one.a ?? one.b ?? one.c ?? one.d ?? one.e : thing ? thing.a ?? thing.b ?? thing.c ?? thing.d : then ? then.a ?? then.b : null;
  if (!words) return null;
  const kind = one ? KINDS.find(({ asks }) => asks.test(words.replace(/^(?:go|went|been|was|ate|eat|(?:с|по)?ходил\p{L}?|был\p{L}?) (?:to|at|in|в|на) (?:a |an |the )?/iu, ''))) : undefined;
  const act = one ? ACTIONS.find(({ asks }) => asks.test(words)) : THINGS_DONE.find(({ asks }) => asks.test(words));
  if (!act && !kind) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const inTime = then ? timeOf(q.toLowerCase(), life.today) : null;
  if (then && !inTime) return null;
  const names = new Set(life.people.filter(({ group }) => !group).map(({ name }) => firstOf(name).toLowerCase()).filter((name) => name.length > 2));
  const says = (part: string): boolean => {
    if (kind) return wasAtSuch(kind.is, part);
    const did = (act as { did: RegExp }).did.exec(part);
    if (!did || NOT_DONE.test(part)) return false;
    if (!one && !calm(part)) return false; // "I lost my dad" is no thing I lost
    // the line has to name the thing
    if (!one && !/(?<!\p{L})(?!(?:it|its|them|that|this|and|for|the|some|items|things|stuff|something|его|её|ее|их|это|все|всё|для)(?!\p{L}))\p{L}{3,}/iu.test(part.slice(did.index + did[0].length))) return false;
    const before = part.slice(0, did.index);
    // a Russian verb in the plural is what others did, unless it says «мы»
    if (/ли$/iu.test(did[0]) && !/(?<!\p{L})мы(?!\p{L})/iu.test(part)) return false;
    return !OTHERS.test(before) && !/(?<=\p{L} )\p{Lu}\p{L}+ $/u.test(before) && !(before.toLowerCase().match(/\p{L}+/gu) ?? []).some((word) => names.has(word));
  };
  const its = life.found.filter((entry) => entry.day.length === 10 && entry.day <= life.today && !hide?.(entry) && (!inTime || inTime(entry.day)) && partsOf(mineIn(entry)).some(says)).sort(newestFirst);
  if (!its.length) return one ? nothing(russian ? 'Здесь не сказано, когда это было в последний раз.' : 'Nothing here says when that was last.') : null;
  const [newest] = its;
  return { kind: 'answer', from: fromOf(newest), say: newest.kind === 'chat' ? phrase(newest, russian) : fromThere(newest, says, act?.did ?? (kind as { is: RegExp }).is, russian), lines: its.slice(0, 3), rest: its.slice(3, 8), sure: true };
}

// ---------- what I wanted to be ----------

const TO_BE = /^(?:what did i (?:want|dream|hope|use to want)(?: to (?:be|become)| of (?:being|becoming))(?<kid>.*)|who did i want to be(?<kid2>.*)|what was my (?:childhood )?dream job(?<kid3>.*)|кем я (?:хотел|мечтал)[аи]? (?:стать|быть)(?<kid4>.*)|кем я (?:в детстве|маленьк\p{L}+) (?:хотел|мечтал)[аи]? (?:стать|быть)(?<kid5>.*))$/iu;
const WANTED = /(?<!\p{L})(?:(?:wanted|dreamed|dreamt|hoped|planned|going) (?:to be(?:come)?|of being|of becoming) (?:a|an|the|just like)|(?:хотел|мечтал)[аи]? (?:\p{L}+ )?(?:стать|быть) \p{L}+)(?!\p{L})/iu;
const AS_A_KID = /(?<!\p{L})(?:as a (?:kid|child|girl|boy|teen\p{L}*)|when i was (?:a |an )?(?:kid|child|girl|boy|little|small|\d{1,2}|in school|at school)|childhood|at (?:the age of )?(?:[4-9]|1[0-7])|in (?:kindergarten|(?:\p{L}+ )?(?:grade|school))|в детстве|с детства|в школе|маленьк\p{L}+|мне было (?:[4-9]|1[0-7])|в (?:\p{L}+|\d{1,2}(?:-м)?) классе|ребенк\p{L}+|ребёнк\p{L}+)(?!\p{L})/iu;

export function wantedToBe(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  if (!TO_BE.test(q)) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const born = Number((life as { me?: { born?: string | null } }).me?.born?.slice(0, 4) ?? 0);
  const asKid = AS_A_KID.test(q) || /childhood|grow|детств/iu.test(q);
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && partsOf(entry.text).some((part) => WANTED.test(part)) && (!asKid || AS_A_KID.test(entry.text) || (born > 0 && Number(entry.day.slice(0, 4)) < born + 18))).sort(newestFirst);
  const says = (part: string) => WANTED.test(part);
  if (!its.length) return nothing(russian ? `Здесь не сказано, кем мне хотелось стать${asKid ? ' в детстве' : ''}.` : `Nothing here says what I wanted to be${asKid ? ' as a kid' : ''}.`);
  const best = its.find((entry) => entry.kind === 'my note' && says(partsOf(entry.text)[0])) ?? its[0];
  return { kind: 'answer', from: fromOf(best), say: saying(best, says, russian), lines: its.filter((entry) => entry !== best).slice(0, 3), rest: its.slice(4, 8), sure: true, ruled: true };
}

// ---------- what a name means ----------

const NAME_MEANS = /^(?:what (?:does|do) (?<a>.+?)(?:'s)? (?:first |last |middle )?names? (?:mean|stand for)|what(?:'s| is) the meaning of (?<b>.+?)(?:'s)? (?:first |last )?name|что (?:значит|означает) (?:имя (?<c>.+)|(?<d>мое|ее|его) имя)|как переводится (?:имя (?<e>.+)|(?<f>мое|ее|его) имя))$/iu;
const MEANS = /(?<!\p{L})(?:name|имя|имени|фамили\p{L}+)(?!\p{L}).{0,80}(?<!\p{L})(?:means?|meaning|stands for|значит|означа\p{L}+|переводится)(?!\p{L})|(?<!\p{L})(?:means?|meaning|значит|означа\p{L}+|переводится)(?!\p{L}).{0,50}(?<!\p{L})(?:name|имя|имени)(?!\p{L})/iu;

export function nameMeans(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const asked = NAME_MEANS.exec(q)?.groups;
  const who = asked && Object.values(asked).find(Boolean);
  if (!who) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const me = /^(?:my|мое)$/iu.test(who);
  const words = asWords(who.replace(/'s$/u, '')).split(' ');
  const them = me ? [] : whomIn(words, life, marks).filter(isNamed);
  const forms = me ? null : new RegExp(`(?<!\\p{L})(?:${[...words.filter((one) => one.length > 2 && !/^(?:my|the)$/u.test(one)), ...them.flatMap(({ name }) => (name ? [firstOf(name)] : []))].map((one) => one.replace(/[^\p{L}\p{N}]/gu, '.')).join('|') || 'x^'})`, 'iu');
  const mine = /(?<!\p{L})(?:my|мо\p{L}+|меня)(?!\p{L})/iu;
  const says = (part: string) => MEANS.test(part) && (forms ? forms.test(part) : mine.test(part));
  const its = life.found.filter((entry) => entry.day <= life.today && !hide?.(entry) && (OWN.has(entry.kind) || entry.kind === 'chat') && partsOf(entry.text).some(says)).sort(newestFirst);
  if (!its.length) return nothing(russian ? 'Здесь не сказано, что значит это имя.' : 'Nothing here says what the name means.');
  return { kind: 'answer', from: fromOf(its[0]), say: its[0].kind === 'chat' ? phrase(its[0], russian) : saying(its[0], says, russian), lines: its.slice(0, 3), rest: [], sure: true, ruled: true };
}

// ---------- who my therapist is ----------

/** Somebody saved in my phone as "Manual therapist in Leeds" works on backs. */
const MY_THERAPIST = /^(?:who(?:'s| is| was) my (?:therapist|psychologist|psychotherapist|shrink)|what(?:'s| is| was) my (?:therapist|psychologist)(?:'s)? name|(?:кто|как зовут) мо(?:й|я|его|ю|ей) (?:психолог|психотерапевт|терапевт|психологин|терапевтк)\p{L}*)$/iu;
const OF_THE_MIND = /(?<!\p{L})(?:therapist|psychologist|psychotherapist|психолог\p{L}*|психотерапевт\p{L}*|терапевт\p{L}*)(?!\p{L})/iu;
const OF_THE_BODY = /(?<!\p{L})(?:manual|massage|physical|physio|speech|occupational|beauty|мануальн\p{L}+|массаж\p{L}*)(?!\p{L})/iu;
const CALLED_SO = /(?<!\p{L})(?:my (?:new |old |first )?(?:therapist|psychologist|psychotherapist)(?:'s name is|,? is called| is|,| named)? (?=\p{L})|(?:therapist|psychologist) (?:named|called) |мо(?:й|я|его|ю|ей) (?:нов\p{L}+ )?(?:психолог|психотерапевт|терапевт|терапевтк|психологин)\p{L}*,? (?:зовут )?)/iu;

export function myTherapist(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  if (!MY_THERAPIST.test(q)) return null;
  // whom I called my therapist on their page is told by that page
  if (Object.entries(life.mine).some(([key, words]) => /^person:.+:is$/u.test(key) && typeof words === 'string' && OF_THE_MIND.test(words))) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  // a name after it, and not "my therapist said"
  const says = (part: string) => { const at = CALLED_SO.exec(part); return !!at && /^\p{Lu}\p{Ll}+/u.test(part.slice(at.index + at[0].length)); };
  const its = life.found.filter((entry) => OWN.has(entry.kind) && entry.day <= life.today && !hide?.(entry) && partsOf(entry.text).some(says)).sort(newestFirst);
  if (its.length) return { kind: 'answer', from: fromOf(its[0]), say: saying(its[0], says, russian), lines: its.slice(0, 3), rest: [], sure: true, ruled: true };
  const saved = life.people.filter(({ name, group }) => !group && OF_THE_MIND.test(name) && !isKept(name, marks, true));
  const theirs = saved.filter(({ name }) => !OF_THE_BODY.test(name)).map(({ name }) => name.replace(/^(?:Instagram|Facebook|Telegram|WhatsApp) · /u, ''));
  if (theirs.length) return { kind: 'answer', from: 'chats', say: russian ? `Судя по имени в моих чатах: ${joined(theirs.slice(0, 3), true)}.` : `By the name in my chats: ${joined(theirs.slice(0, 3), false)}.`, lines: [], rest: [], sure: true, ruled: true };
  return nothing(russian ? 'Здесь не сказано, как зовут моего терапевта.' : 'Nothing here says who my therapist is.');
}

// ---------- my job there ----------

const JOB_AT = /^(?:what (?:was|is) my (?:job|role|position|title|work)(?: title)? (?:at|with|in)|what did i do(?: for work)? at|what did i work as at|who was i at|what (?:job|position|role) did i have at) (?<at>\p{L}[\p{L}\p{N}&'. -]*)$|^(?:кем я (?:был|работал)[аи]?|какая (?:у меня )?была (?:моя )?(?:должность|работа)|какой была моя (?:должность|работа)|что я делал[аи]?) (?:в|на) (?<at2>\p{L}[\p{L}\p{N}&'. -]*)$/iu;
/** "Clerk at Harbor Lights": a note named after a job, and not "I arrived at the station". */
const ROLE_AT = /^(?!(?:I|We|My|Our|A|An|The|He|She|They|You)(?!\p{L}))(?<role>\p{Lu}[^:]{2,70}?) (?:at|@) (?<at>\p{Lu}[^:]{1,50})$/u;
const OF_ROLE = /(?<!\p{L})(?:engineer|market\p{L}*|manager|director|head|chief|lead|owner|founder|partner|clerk|assistant|intern|analyst|scientist|developer|programmer|designer|teacher|tutor|professor|researcher|nurse|doctor|editor|writer|journalist|consultant|specialist|accountant|lawyer|cashier|waiter|waitress|barista|cook|chef|driver|sales\p{L}*|secretary|administrator|coordinator|producer|operator|librarian|translator|student|volunteer|worker|employee|copywriter|photographer|musician|agent|officer|president|ceo|cto|cfo)(?!\p{L})/iu;

/** «в Стройдворе» and a firm written "Stroidvor". */
function isFirm(typed: string): (firm: string) => boolean {
  const names = typed.split(' ').filter((word) => word.length > 1).map((word) => ru.typedName(word.replace(/(?<=[бвгджзклмнпрстфхцчшщ])[еу]$/u, '')));
  return (firm) => names.length > 0 && names.every((one) => ru.nameHasTyped(firm, one));
}

export function jobThere(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const asked = JOB_AT.exec(q)?.groups;
  const typed = asked?.at ?? asked?.at2;
  if (!typed) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const same = isFirm(typed);
  const its: { entry: Entry; role: string | null; at: string }[] = [];
  for (const entry of life.found) {
    if (entry.kind !== 'my note' || entry.day > life.today || hide?.(entry)) continue;
    const head = ROLE_AT.exec(headOf(entry.text))?.groups;
    if (head && OF_ROLE.test(head.role) && same(head.at)) its.push({ entry, role: head.role, at: head.at });
  }
  const jobs = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today && !hide?.(entry))).filter((job) => job.as && same(job.at));
  if (its.length) return { kind: 'answer', from: 'note', say: phrase(its[0].entry, russian), lines: its.slice(1, 4).map(({ entry }) => entry), rest: jobs.slice(0, 3).map(({ line }) => line), sure: true, ruled: true };
  if (!jobs.length) return null;
  const each = jobs.map((job) => `${job.as} (${russian ? `с ${ru.OF_MONTHS[job.from % 12]} ${Math.floor(job.from / 12)}` : `since ${dateOf(`${Math.floor(job.from / 12)}-${String((job.from % 12) + 1).padStart(2, '0')}`, false)}`})`);
  return { kind: 'answer', from: 'work', say: russian ? `${jobs[0].at}: ${joined(each, true)}.` : `At ${jobs[0].at} I was ${joined(each, false)}.`, lines: jobs.map(({ line }) => line).slice(0, 3), rest: [], sure: true, ruled: true };
}

// ---------- a note called what is asked ----------

const WHEN_DID_I = /^when did (?<who>i|we) (?<did>\p{L}+(?: [\p{L}\p{N}'-]+){1,7})$/iu;
const LITTLE = new Set(['my', 'the', 'a', 'an', 'our', 'to', 'for', 'of', 'in', 'on', 'at', 'finally', 'first', 'again']);
const stemsOf = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}' -]/gu, ' ').split(/[\s-]+/u).filter((word) => word && !LITTLE.has(word)).map(stem);
/** "When did I dye my hair green?" and a note called "I dyed my hair green". `had`: the answer that was found, which stays when it says so itself. */
export function whenItsNote(question: string, life: LeadLife, marks: Marks, had = ''): Reply | null {
  const did = WHEN_DID_I.exec(asSaid(question))?.groups?.did;
  if (!did || /(?<!\p{L})(?:last|first|with|ever|start|stop|it|him|her|them|that|this|there)(?!\p{L})/iu.test(did)) return null;
  const asked = stemsOf(did);
  const says = new Set(stemsOf(had));
  if (asked.length < 2 || asked.every((one) => says.has(one))) return null;
  const hide = careHidden(marks, question, life.today);
  const its = life.found.filter((entry) => {
    if (entry.kind !== 'my note' || entry.day > life.today) return false;
    const head = /^(?:i|we) (.+)$/iu.exec(headOf(entry.text))?.[1];
    if (!head || head.length > 90) return false;
    const said = stemsOf(head);
    // the same words in the same order, and hardly anything after them
    return said.length <= asked.length + 1 && asked.every((one, i) => said[i] === one) && !hide?.(entry);
  });
  if (!its.length) return null;
  const newest = [...its].sort(newestFirst);
  return { kind: 'answer', from: 'note', say: phrase(newest[0], false), lines: newest.slice(1, 4), rest: [], sure: true, ruled: true };
}

// ---------- what they paid me there, what the first place cost ----------

const PAID_AT = /^(?:how much (?:money )?(?:do|did|am|was|were) i (?:make|making|earn|earning|get|getting|paid|get paid|getting paid|being paid) (?:at|from|in)|(?:what|how much) (?:is|was) my (?:salary|pay|wage) (?:at|in)|how much (?:did|does|do) (?:they )?pay me at) (?<at>\p{L}[\p{L}\p{N}&'. -]*)$|^(?:сколько (?:я )?(?:получал|зарабатывал|получаю|зарабатываю)[аи]?|сколько мне платили|какая (?:у меня )?(?:была )?зарплата(?: была)?) (?:в|на) (?<at2>\p{L}[\p{L}\p{N}&'. -]*)$/iu;
const FLAT_COST = /^(?:how much (?:was|were|is|did) (?:the|our|my) (?<which>first|last|old)? ?(?:place|apartment|flat|room|house|studio)(?: (?:that )?(?:we|i) (?:rent|rented|lived in|had))?(?: cost)?|сколько (?:стоила|стоило|мы платили за|я платила? за) (?:наш(?!л|[её]л)\p{L}+ |мо\p{L}+ )?(?<which2>перв\p{L}+)? ?(?:квартир|жиль|комнат)\p{L}*(?:,? (?:которую|где) (?:мы|я) \p{L}+)?) (?:in|в) (?<at>\p{L}[\p{L} -]*)$/iu;
const MONEY = /[$€£₽]\s?\d|(?<!\d)\d[\d,.\s]*(?:k|thousand|rubles|dollars|euros|lira|руб\p{L}*|тыс\p{L}*|₽|€|лир\p{L}*)(?!\p{L})/iu;
const A_MONTH = /(?<!\p{L})(?:an?|per|each) (?:month|year|hour|week|day)|(?<!\p{L})(?:paid|pays?|salary|monthly|hourly|gross|net|в (?:месяц|год|час|неделю)|платили|зарплат\p{L}*|оклад)(?!\p{L})/iu;
const RENTED = /(?<!\p{L})(?:rent(?:ed|ing)?|снял[аи]?|сняли|снимал[аи]?|аренд\p{L}+)(?!\p{L})/iu;

/** Asked when no rule of pay or rent found a sum said of it. */
export function sumOfIt(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asSaid(question);
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const pay = PAID_AT.exec(q)?.groups;
  const flat = pay ? undefined : FLAT_COST.exec(q)?.groups;
  if (!pay && !flat) return null;
  const says = (part: string) => MONEY.test(part) && A_MONTH.test(part);
  const notes = life.found.filter((entry) => entry.kind === 'my note' && entry.day <= life.today && !hide?.(entry) && partsOf(entry.text).some(says));
  let its: Entry[];
  if (pay) {
    const same = isFirm(pay.at ?? pay.at2 ?? '');
    its = notes.filter((entry) => { const head = headOf(entry.text); return /(?<!\p{L})(?:at|for|в|joined|@)(?!\p{L})/iu.test(head) && same(head); }).sort(newestFirst);
  } else {
    const there = placeAsked(capital(flat?.at ?? '')).known;
    if (!there.length) return null;
    its = notes.filter((entry) => RENTED.test(headOf(entry.text)) && placeAsked(entry.text).known.some((one) => there.includes(one))).sort(newestFirst);
    if (flat?.which === 'first' || flat?.which2) its.reverse();
  }
  if (!its.length) return null;
  return { kind: 'answer', from: 'note', say: fromThere(its[0], says, MONEY, russian), lines: its.slice(0, 3), rest: [], sure: true };
}

/** All that is asked before the other rules. */
export function everydayList(question: string, life: LeadLife, marks: Marks): Reply | null {
  // «плавала» is by sea too, but only on a boat
  const swam = /^когда я (?:в )?последний раз (?:плавал|купал)\p{L}*[?.!\s]*$/iu.test(question) ? lastDone(question, life, marks) : null;
  if (swam?.kind === 'answer') return swam;
  return whatTheyLike(question, life, marks) ?? whoLivesThere(question, life, marks) ?? wentToSuch(question, life, marks) ?? wantedToBe(question, life, marks) ?? nameMeans(question, life, marks) ?? myTherapist(question, life, marks) ?? jobThere(question, life, marks);
}
