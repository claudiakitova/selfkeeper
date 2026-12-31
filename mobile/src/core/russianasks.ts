// The ways a question is asked in Russian that the rules don't know: slang, short forms, another order of the words, small words around
// it. «Слушай а в горы я када ездила» is «когда я ездила в горы». `straight` says a question the way it is written in a letter, before
// any rule reads it (shorthand.ts); `otherRussian` gives it back in other words, and it is asked again when nothing sure was found.
//
// Nothing here answers: only the question is said another way, and the answer stays with the rule that gives it. What may mean I'm in
// danger is read as it was typed, and stays as it is. Phone-only.

import { inRussian, linesWith, words as stemsOf, type Marks } from './ask.ts';
import { bothWays } from './bothways.ts';
import { asWords, EMPTY, isNamed, linesOfThings, thingsIn } from './closest.ts';
import { danger } from './danger.ts';
import { typedOut } from './hasty.ts';
import type { LeadLife } from './lead.ts';
import { timeAskedOf } from './nearest.ts';
import { whosIn } from './relatives.ts';
import { firstOf } from './names.ts';
import { cases } from './pets.ts';
import * as ru from './words.ts';

const low = (text: string) => text.toLowerCase();
const fold = (text: string) => low(text).replace(/ё/gu, 'е');
const list = (words: string) => new Set(words.trim().split(/\s+/u));

// ---------- short forms ----------

/** Typed as it is said: only what can mean one thing. */
const SHORT = new Map(`скок сколько|скоко сколько|скока сколько|скоки сколько|сколька сколько|сколка сколько|сколко сколько|стока столько|када когда|када когда|кагда когда|кгда когда|кода когда|че что|чо что|шо что|што что|чего-то что-то|чет что-то|чето что-то|че-то что-то|чот что-то|чота что-то|чтото что-то|че-нибудь что-нибудь|че-нить что-нибудь|что-нить что-нибудь|ченибудь что-нибудь|ченить что-нибудь|чтонибудь что-нибудь|когданибудь когда-нибудь|ктото кто-то|поч почему|пач почему|пачиму почему|пчму почему|зач зачем|скем с кем|скем-то с кем-то
щас сейчас|ща сейчас|щаз сейчас|счас сейчас|сичас сейчас|сейчс сейчас|седня сегодня|седни сегодня|сеня сегодня|сегодны сегодня|сення сегодня|сегдня сегодня|завтро завтра|вчерась вчера|ваще вообще|вапще вообще|вобще вообще|воопще вообще|вообщем в общем|канеш конечно|конеш конечно|тож тоже|нада надо|мож может|мб может быть|тока только|ток только|прост просто|оч очень|чел человек|чела человека|ктож кто|чтож что|где-то где-то
последн последний|послед последний|паследний последний|пслд последний|дне дне|др др|сообщ сообщение|смска сообщение|смску сообщение|смски сообщения|смсок сообщений|эсэмэска сообщение|эсэмэски сообщения`.split(/[|\n]/u).map((pair) => { const [short, ...long] = pair.trim().split(' '); return [short, long.join(' ')] as [string, string]; }).filter(([short, long]) => short !== long));
/** A thing by its short name. The lines may have either word, so these are tried only when nothing was found. */
const SLANG = new Map(`мч парень|бф парень|мчшник парень|гф девушка|универ университет|универе университете|универа университета|универу университету|зп зарплата|зепка зарплата|зепку зарплату|собес собеседование|собеса собеседования|собесе собеседовании|собесы собеседования|препод преподаватель|препода преподавателя|училка учительница|училку учительницу|училки учительницы|училкой учительницей|преподы преподаватели|больничка больница|больничку больницу|больничке больнице|тачка машина|тачку машину|тачке машине|тачки машины|хата квартира|хату квартиру|хате квартире|хаты квартиры|комп компьютер|компе компьютере|компа компьютера|ноут ноутбук|ноута ноутбука|ноуте ноутбуке|велик велосипед|велика велосипеда|велике велосипеде|телек телевизор|телик телевизор|мобильник телефон|мобила телефон|мобилу телефон|бабки деньги|бабло деньги|бабла денег|лаве деньги|загран загранпаспорт|загранник загранпаспорт|днюха день рождения|днюху день рождения|днюхе дне рождения|днюхи дня рождения|зубник стоматолог|зубнику стоматологу|зубника стоматолога|зубному стоматологу|зубной стоматолог|видос видео|видосы видео|видосик видео|доки документы|доков документов|шмотки одежда|мелкий сын|мелкого сына|мелкому сыну|мелким сыном|мелкая дочь|мелкую дочь|мелкой дочери|благоверный муж|супруг муж|супруга жена|супругу мужу|супругой женой|супругом мужем|отец папа|отца папу|отцу папе|отцом папой|отце папе|мать мама|матери маме|матерью мамой|батя папа|бати папы|бате папе|батю папу|батей папой|сеструха сестра|сеструхе сестре|сеструхи сестры|сеструху сестру|братан брат|братана брата|братану брату|братишка брат|братишке брату|братишки брата|бро брат|бабка бабушка|бабке бабушке|бабки бабушки|бабку бабушку|бабулька бабушка|дедуля дедушка|дед дедушка|деду дедушке|деда дедушки|дедом дедушкой|родаки родители|родаков родителей|родакам родителям|предки родители|предков родителей|кошак кот|котэ кот|котик кот|котейка кот|псина собака|псину собаку|собакен собака`.split('|').map((pair) => { const [short, ...long] = pair.split(' '); return [short, long.join(' ')] as [string, string]; }));

// ---------- what stands around a question ----------

const NAMED = '(?:пожалуйста|пожалста|пжлст|пжл|пж|плиз|плз|плис|случайно|кстати|мне|мож|может|быть)';
/** What is said before a question and asks nothing: «блин», «слушай», «не подскажешь». */
const LEAD = new RegExp(`^(?:а|и|ну|так|вот|блин|блэт|бля|блять|черт|е мое|ой|эх|ох|эм+|хм+|мм+|э+|слушай|слушайте|слуш|слышь|послушай|смотри|короче|кароч|кароче|крч|кстати|кст|привет|приветик|хай|эй|алло|окей|ок|ладно|лан|интересно|пожалуйста|пожалста|пжлст|пжл|пж|плиз|плз|плис|прикинь|вопрос|такой вопрос|есть вопрос|вопросик|вообще|вообще-то|просто|вдруг|в общем|короче говоря|честно|(?:можешь|можете|мог бы|могла бы|сможешь|можно)(?: ты)?(?: ${NAMED})*(?: (?:сказать|подсказать|напомнить|найти|глянуть|посмотреть|узнать|вспомнить))(?: мне)?|(?:не )?(?:подскажешь|подскажете|напомнишь|скажешь)(?: ${NAMED})*|(?:ты )?(?:не )?(?:помнишь|знаешь|в курсе)(?: ${NAMED})*|подскажи|подскажите|напомни|напомните|скажи|скажите|ответь|глянь|посмотри|проверь|помоги(?: мне)? вспомнить|дай вспомнить|помоги)(?=$|[\\s,.:!…)-]+)[\\s,.:!…)-]*(?:${NAMED}(?=\\s)[\\s,]*)*`, 'iu');
/** «Забыла когда», «хочу вспомнить где», «мне для анкеты надо»: only before a question word, for «я забыла маму поздравить» tells. */
const FORGOT = /^(?:(?:я|мы|уже|что-то|чего-то|что то|совсем|вообще|опять|снова|все время|вечно|никак|все|мне|тут|сейчас|срочно) )*(?:забыла?|подзабыла?|запамятовала?|не помню|не вспомню|не могу (?:вспомнить|найти|понять)|(?:хочу|хотела?|пытаюсь|пробую|надо|нужно|хотелось бы) (?:вспомнить|понять|узнать|знать|найти|уточнить|посмотреть)|вспоминаю|запутал(?:ась|ся)|(?:надо|нужно|нужна|нужен)(?: (?:знать|вспомнить|узнать|найти|понять))?)(?: (?:для|в|на|к) \p{L}+)?(?: (?:точную|примерную|точно|примерно|дату|дата|день|число|год))*[\s,.:!…-]+/iu;
const FOR_WHAT = /^(?:мне|нам) (?:для|в|на) (?:\p{L}+ ){1,2}(?:надо|нужн[оаы]?|нужен)(?: (?:знать|вспомнить|узнать|найти|понять|указать|написать|вписать))?(?: (?:точную|примерную|дату|дата|день|число|год))*[\s,.:!…-]+/iu;
/** «Не помню когда я последний раз смеялась» is no search, and neither is «я забыла, как звучит её голос»: only a name is looked for so. */
const OF_JOY = /^как (?!зовут|звали|звать|называ|добра|доех|готов)|голос|запах|лицо|звуч|счастлив|смея|радова|улыба|жить(?!\p{L})|жила(?!\p{L}) нормально|хорошо|нормально|отдыха|выспа|спокойн|живой|обнима/iu;
/** The same at the end: «... не помнишь?», «... забыла», «... плиз». */
const TAIL = /[\s,.:!…(-]+(?:блин|бля|слушай|короче|(?:(?:ты|я|уже|что-то|совсем|вообще|случайно|точно) )*(?:не помню|не помнишь|не знаешь|не подскажешь|не напомнишь|подзабыла?|забыла?)(?: уже| совсем| случайно)?|подскажи|напомни|скажи|плиз|плз|плис|пж|пжл|пжлст|пожалуйста|интересно|кстати|вообще|случайно|и вс[её]|спасибо|спс|заранее спасибо|а|ну)[\s.!…)]*$/iu;
/** Said anywhere, for nothing. */
const AMID = /(?<=^|\s)(?:блин|бля|блять|блядь|короче|кстати|пожалуйста|плиз|плз|пж|случайно|вообще|типа|собственно|прям|прямо|чисто|как бы|вроде|вроде бы|кажется|наверное|все-таки|все таки|всё-таки|всё таки)(?=\s|$),? ?/giu;

// ---------- which word asks ----------

const ASKERS = list('почем когда где куда откуда почему зачем отчего сколько как насколько какой какая какое какие какого какую каком какому каким какими каких кто кого кому кем ком что чего чему чем чем чей чья чье чьи');
const BEFORE_IT = list('в во на с со у к ко о об обо от до из за под перед для про по без ради после из-за насчет через около накануне');
/** «Что-то», «кто нибудь», «как будто», «как раз». */
const NO_ASKER = list('то нибудь либо нить угодно будто раз только бы минимум максимум попало');
const PRONOUNS = list('я мы ты вы он она оно они мне нам меня нас мной нами тебе тебя его ее ему ей их им нами ним ней');
const SUBJECTS = list('я мы ты вы он она они');
/** After these a question word only joins two halves: «день когда», «так как», «знаю что», «рада что». */
const JOINS = list(`день дня дни ночь время времени момент год лето пора период случай тот та то те тем том так такой такая такое такие потом тогда там туда все всё потому оттого затем перед после до не ни знаю знаем думаю думала думал понимаю понимала понимал помню помнит вижу видела чувствую люблю любила скучаю жду ждала
боюсь надеюсь верю считаю хочу хотела хотел хорошо плохо грустно страшно рада рад жаль жалко обидно стыдно больно важно ясно понятно кажется бывает больше меньше лучше хуже раньше позже чаще реже старше младше дороже дешевле скорее чем настолько столько настроение ощущение чувство мысль мысли`);
/** «Мне нравится когда тихо»: what is told of now, and the word after it joins. */
const TELLS = /(?:[аяеи]тся|[аяу]юсь|[аяе]ет)$/u;
/** Nouns that end as a verb of the past does. */
const NOUNS = list('школа дела числа футбола волейбола баскетбола вокзала зала стола пола села тела мыла пила скала шкала начала журнала материала финала скандала персонала канала сигнала капитала похвала хвала смола игла метла пчела зола смысла масла кресла чехла отдела предела раздела узла угла котла посла ангела павла данила мила лейла стелла николь деталь апреля неделя неделю недели недель каникулы каникул стул стол пол мел бал балл дали жила осла вышла-замуж мало было-дело али алла белла гала дела изабелла камила людмила');
const PRESENT = /^(?:жив(?:у|ем|ет|ут|ешь)|работа(?:ю|ет|ем|ют)|езжу|ездит|ездим|хожу|ходит|ходим|учусь|учится|учимся|учу|учит|плачу|платим|пью|пьет|пьем|ем|ест|едим|болею|болеет|болит|вешу|весит|играет|играю|занимается|занимаюсь|зарабатываю|получаю|встречаемся|встречаюсь|дружим|дружу|знаю|знаем|боится|боюсь|снимаем|снимаю|будет|будем|буду|приедет|прилетит|уезжает|летит|летим|лечу|едет|едем|еду|зовут|звать|называется|стоит|стоят|лежит|лежат)$/u;
export const isVerb = (word: string): boolean => { const w = fold(word); return PRESENT.test(w) || (w.length > 3 && ru.looksLikePast(w) && !NOUNS.has(w)) || /^(?:был[аои]?|шел|шла|шли|дал[аи]?|ел[аи]?|пил[аи]?|мог|могла|могли|умер|рос|вырос|принес|привез|увез|спас|помог|легл?[аи]?|(?:при|у|по|за|вы|до|пере|со|раз|от|на|в)о?шел|(?:при|у|по|за|вы|до|пере|со|разо|ото|на|во)шл[аи])$/u.test(w); };

type Asks = { from: number; to: number };
/** Where the words are that ask: «в каком году», «сколько раз», «с кем». */
function askerIn(words: string[]): Asks | null {
  for (let i = 0; i < words.length; i++) {
    const word = fold(words[i]);
    if (!ASKERS.has(word) || NO_ASKER.has(fold(words[i + 1] ?? '')) || /-(?:то|нибудь|либо|нить)$/u.test(word)) continue;
    let from = i;
    if (i > 0 && BEFORE_IT.has(fold(words[i - 1]))) from = i > 1 && fold(words[i - 1]) === 'за' && fold(words[i - 2]) === 'из' ? i - 2 : i - 1;
    if (from > 0 && (JOINS.has(fold(words[from - 1])) || (i + 1 < words.length && TELLS.test(fold(words[from - 1]))))) return null;
    let to = i;
    // «какого числа», «сколько лет», «в каком классе»: the noun belongs to it
    const next = fold(words[i + 1] ?? '');
    if (/^(?:сколько|как(?:ой|ая|ое|ие|ого|ую|ом|ому|им|ими|их)|че[йя]|чье|чьи)$/u.test(word) && next && !PRONOUNS.has(next) && !BEFORE_IT.has(next) && !isVerb(next) && !ASKERS.has(next)) to = i + 1;
    return { from, to };
  }
  return null;
}
/** The words before the one that asks, in pieces: «без оли», «в горы», «машину», «последний раз». */
function piecesOf(words: string[]): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < words.length; i++) {
    const word = fold(words[i]);
    const piece = [words[i]];
    if (BEFORE_IT.has(word) || DESCRIBES.test(word)) { while (i + 1 < words.length) { i += 1; piece.push(words[i]); if (!BEFORE_IT.has(fold(words[i])) && !DESCRIBES.test(fold(words[i]))) break; } }
    else if (/^(?:последний|первый|прошлый|крайний)$/u.test(word) && fold(words[i + 1] ?? '') === 'раз') { i += 1; piece.push(words[i]); }
    // «муж сестры», «день рождения бабушки», «брат лео»: whose it is goes with it
    while (i + 1 < words.length && OWNED.test(fold(piece[piece.length - 1])) && /^рождения$|(?:[ыи]|ея|[бвгдзклмнпрстфхц]а)$/u.test(fold(words[i + 1])) && !PRONOUNS.has(fold(words[i + 1])) && !BEFORE_IT.has(fold(words[i + 1]))) { i += 1; piece.push(words[i]); }
    out.push(piece);
  }
  return out;
}
/** «Мой», «последний», «мамина»: goes with the next word. */
const DESCRIBES = /^(?:(?:мо|тво|сво)(?:й|я|е|и|его|ей|ем|ему|им|их|ю|ими)|(?:наш|ваш)\p{L}{0,3}|\p{L}{2,}(?:ый|ий|ая|яя|ое|ую|юю|ого|ому|ыми|ых)|(?:мам|пап|бабушк|сестр|дядь|тет|ан|ол|тан|кат|маш|саш|жен|лен|ир|юл|нин)ин(?:а|у|о|ы|ой|ого|ому|ым|ых)?)$/u;
const OWNED = /^(?:муж|жен|сын|доч|дет|брат|сестр|мам|пап|отц|отец|мат|бабушк|дедушк|дед|друг|подруг|парен|девушк|внук|внучк|дяд|тет|племянни|день|дня|дню|рождени|свадьб|имя|возраст|адрес|номер|фамили|профессия|кличка)\p{L}{0,4}$/u;
const RAZ = /^(?:в )?(?:последний|первый|прошлый|крайний) раз$|^(?:впервые|недавно|уже)$/u;
/** Whether a word may be who does it: «муж», «сестра», and not «машину», «леве», «мужем». */
const mayDo = (piece: string[]): boolean => {
  const head = fold(piece.find((word) => !DESCRIBES.test(fold(word))) ?? '');
  return !!head && !BEFORE_IT.has(fold(piece[0])) && !PRONOUNS.has(head) && !/(?:ой|ую|ого|ому|ым|ых)$/u.test(fold(piece[0])) && /(?:[бвгджзклмнпрстфхцчшщйь]|[ая])$/u.test(head) && !/(?:ой|ей|ом|ем|ам|ям|ах|ях|ов|ев)$/u.test(head);
};

/** The question with the words that ask it first: «в горы я когда ездила» is «когда я ездила в горы». Null when it already is so, or when
 * the word only joins two halves of something told. */
function askedFirst(words: string[]): string[] | null {
  const asks = askerIn(words);
  if (!asks || asks.from === 0 || asks.from > 7) return null;
  // a hello is told as it goes on, «привет передает», and «кто передавал» at the start looks for one in the past
  if (fold(words[asks.from]) === 'кто' && words.slice(0, asks.from).some((word) => fold(word) === 'привет')) return null;
  const [before, its, after] = [words.slice(0, asks.from), words.slice(asks.from, asks.to + 1), words.slice(asks.to + 1)];
  const [done, does] = [before.some(isVerb), after.some(isVerb)];
  // «я уехала когда началась война» tells; «мы с Леной мирились когда» asks
  if (done && (does || after.some((word) => !PRONOUNS.has(fold(word))))) return null;
  if (done) return [...its, ...before, ...after];
  const pieces = piecesOf(before);
  const [who, when, rest]: string[][][] = [[], [], []];
  pieces.forEach((piece, i) => {
    const said = fold(piece.join(' '));
    if (PRONOUNS.has(said) || /^у (?:меня|нас|него|нее|них|тебя)$/u.test(said)) who.push(piece);
    // «мы с Леной»: together
    else if (/^со? /u.test(said) && /^(?:я|мы)$/u.test(fold(pieces[i - 1]?.join(' ') ?? ''))) who.push(piece);
    else if (RAZ.test(said)) when.push(piece);
    else rest.push(piece);
  });
  const has = [...before, ...after].some((word) => SUBJECTS.has(fold(word)));
  const doer = !has && does && !after.some((word) => /^(?:зовут|звали|звать|назвали)$/u.test(fold(word))) ? rest.findIndex(mayDo) : -1;
  if (doer >= 0) who.push(...rest.splice(doer, 1));
  return [...its, ...who.flat(), ...when.flat(), ...after, ...rest.flat()];
}

const words = (text: string) => text.split(/\s+/u).filter(Boolean);
const bare = (text: string) => text.replace(/[«»"“”()]+/gu, ' ').replace(/(?<=\p{L})[,;:]+(?=\s|$)/gu, '').replace(/\s+[-–]\s+/gu, ' ').replace(/[\s?.!…,)]+$/u, '').replace(/\s+/gu, ' ').trim();

/** The short forms written out: «скока», «када», «щас». */
const writtenOut = (text: string, more = false): string => text.replace(/(?<![\p{L}\p{N}-])[\p{L}]+(?:-[\p{L}]+)?(?![\p{L}\p{N}])/gu, (word) => {
  const long = SHORT.get(fold(word)) ?? (more ? SLANG.get(fold(word)) : undefined);
  return long === undefined ? word : word[0] !== word[0].toLowerCase() ? long[0].toUpperCase() + long.slice(1) : long;
}).replace(/(?<!\p{L})(что|кто|где|куда|когда|как|почему|как(?:ой|ая|ое|ие|ого|ую)) (то|нибудь)(?!\p{L}| же(?!\p{L}))/giu, '$1-$2');

/** What stands around the question taken off, from both ends. */
function without(text: string): string {
  let said = text;
  for (let n = 0; n < 6; n++) {
    const was = said;
    const less = said.replace(LEAD, '');
    if (words(less).length > 1) said = less;
    for (const lead of [FORGOT, FOR_WHAT]) {
      const its = lead.exec(said)?.[0];
      const rest = its ? said.slice(its.length) : '';
      if (its && !OF_JOY.test(rest) && askerIn(words(rest))) said = rest;
    }
    const cut = said.replace(TAIL, '');
    if (words(cut).length > 1 && !/(?<!\p{L})(?:как|что|чем|кто|где)$/iu.test(cut)) said = cut;
    if (said === was) break;
  }
  return said;
}

// ---------- how I feel, said in slang ----------

const VERY = '(?:(?:сегодня|сейчас|опять|снова|что-то|как-то|какое-то|какая-то|какой-то|у меня|мне|меня|с утра|с вечера|весь день|весь вечер|целый день|всю неделю|второй день|третий день|уже|прям|совсем|вообще|просто|очень|так|реально|ужасно|дико|жутко|полный|полное|полная|и|все) )*';
const LATER = '(?: (?:сегодня|сейчас|опять|снова|что-то|как-то|какое-то|какая-то|какой-то|у меня|мне|меня|с утра|с самого утра|с вечера|весь день|весь вечер|целый день|всю неделю|второй день|третий день|уже|совсем|вообще|просто|прям|накрыла|накатила|накрывает|долбит|мучает|на душе|внутри))*';
/** «Настроение дно», «тревога какая-то с утра»: the plain words the rule for feelings knows (lead.ts). Said as a whole message, or not at all. */
const FEELS: [RegExp, string][] = [
  [new RegExp(`^${VERY}(?:настроение ${VERY}(?:дно|днище|на дне|ниже плинтуса|на нуле|ноль|нулевое|говно|гавно|дерьмо|паршивое|хреновое|херовое|хуевое|фиговое|отстой|поганое|отвратное|отвратительное|мерзкое|жуткое|ужасное|никакое|никакущее|в минусе|жопа|упало|убитое|подавленное|плохое|дрянь|дрянное|так себе|грустное|тоскливое|пропало)|(?:дно|днище|жопа|пиздец|капец) (?:с настроением|а не настроение)|(?:плохое|паршивое|хреновое|фиговое|отвратительное|ужасное|мерзкое|поганое) настроение|настроения (?:совсем |вообще )?(?:нет|никакого)|нет настроения)${LATER}$`, 'u'), 'мне плохо'],
  [new RegExp(`^${VERY}(?:тревога|тревожность|паника|паничка|панические атаки|панички|паническая атака|трясет|колотит|потряхивает|накрывает|накрыло|тревожно|тревожусь|паникую|беспокойно|нервяк|на нервах|вся на нервах|весь на нервах|не нахожу себе места|места себе не нахожу)${LATER}$`, 'u'), 'у меня паника'],
  [new RegExp(`^${VERY}(?:хреново|херово|хуево|фигово|паршиво|погано|дерьмово|плохо|ужасно|отвратительно|стремно|тошно|муторно|тоскливо|тоска|грустно|грусть|печально|печалька|грустняк|хандра|хандрю|кисло|гадко|мерзко|тяжко|тяжело|одиноко|пусто|дно|днище|на дне)${LATER}$`, 'u'), 'мне плохо'],
  [new RegExp(`^${VERY}(?:чувствую себя ${VERY}(?:как )?(?:говно|говном|дерьмо|дерьмом|тряпкой|тряпка|никчемно|разбитой|разбитым|хреново|херово|хуево|фигово|паршиво|погано|никак|ужасно)|(?:все|всё) (?:хреново|херово|хуево|фигово|плохо|ужасно|паршиво|через жопу|идет не так|валится из рук|достало|задолбало|заебало|надоело|бесит)|(?:задолбало|заебало|достало|надоело|бесит) (?:все|всё)|расклеилась|расклеился|расклеиваюсь|разваливаюсь|кукуха (?:едет|поехала|улетела)|кроет|плющит|колбасит|депра|депрессняк|депрессуха|в депре)${LATER}$`, 'u'), 'мне плохо'],
];
/** What it says of how I feel now, in plain words, or null. */
export function feltRu(typed: string): string | null {
  if (!ru.isCyrillic(typed) || /\?\s*$/u.test(typed)) return null;
  const said = fold(bare(writtenOut(fold(typed)))).replace(/[^\p{L}\p{N}\s-]+/gu, ' ').replace(/\s+/gu, ' ').trim().replace(LEAD, '');
  if (!said || said.split(' ').length > 9) return null;
  const found = FEELS.find(([is]) => is.test(said));
  return found && !danger(typed) ? found[1] : null;
}

// ---------- the question as it is written in a letter ----------

/** «Почем был билет», «во сколько мне обошлась машина»: what it cost. */
const PRICED: [RegExp, string][] = [
  // «раз» stands in many a line of a diary, and what is asked is the day of the last message
  [/^когда (?:(?:я|мы) )?(?:в )?последний раз (?:(?:я|мы) )?(?:по)?(?:общал|переписывал|списывал|разговаривал|болтал)\p{L}* (?=со? (?!(?:ним|ней|ними|кем|мной|собой|тобой|вами|нами)(?!\p{L}))\p{L}+(?: \p{L}+)?$)/iu, 'когда было последнее сообщение '],
  [/(?<!\p{L})(?:съехались|съезжались)(?!\p{L})/iu, 'стали жить вместе'],
  [/^(?:а )?почем (?:был[аои]? |брал[аи]? |купил[аи]? |покупал[аи]? |взял[аи]? |отдавал[аи]? )(?:я |мы )?/iu, 'сколько стоил '], [/^(?:а )?почем (?:сейчас |теперь )?(?=\p{L})/iu, 'сколько стоит '],
  [/^(?:а )?(?:во сколько|в какую сумму|в сколько) (?:мне |нам )?(?:встал|обош|вышл|вылез|влетел)\p{L}* (?:мне |нам )?/iu, 'сколько стоили '],
];
/** The question said straight: its short forms written out, what stands around it taken off, and the word that asks it first. The same text
 * when there is nothing to change. Every rule reads it so. */
export function straight(question: string): string {
  if (!ru.isCyrillic(question) || question.length > 220) return question;
  const felt = feltRu(question);
  if (felt) return felt;
  const typed = bare(question);
  if (words(typed).length < 2) return question;
  const out = writtenOut(typed);
  const cut = without(out);
  const asks = askerIn(words(cut));
  // «а в 2024?», «а Ане?»: the rest of it is in the question before
  if (!asks && /^\s*[аи]\s/iu.test(question)) return question;
  // a sentence that asks nothing stays whole
  if (!asks && !/\?\s*$/u.test(question)) return out === typed ? question : out;
  const amid = asks || /\?\s*$/u.test(question) ? cut.replace(AMID, '').trim() : cut;
  const said = words(amid).length > 1 ? amid : cut;
  const first = askedFirst(words(said));
  const done = PRICED.reduce((all, [is, to]) => all.replace(is, to), first ? first.join(' ') : said);
  if (fold(done) === fold(typed) || danger(question)) return question;
  return `${done}${/[?]\s*$/u.test(question) || askerIn(words(done)) ? '?' : ''}`;
}

// ---------- the same in other words ----------

type Way = [is: RegExp, said: string];
const way = (is: string, said: string): Way => [new RegExp(is, 'u'), said];
/** What the rules answer when it is asked so, and don't when it is asked as on the left. The likelier first. */
const SAID_AS: Way[] = [
  // when: «в каком месяце», «какого числа», «как давно»
  way('^(?:в каком (?:месяце|году)|какого числа|в какой день|в какую дату|с какого (?:года|месяца|времени|числа)|как давно(?: уже)?) (?!(?:я|мы) роди)(.+)$', 'когда $1'),
  way('^(?:какая )?(?:точная )?дата (?:моего |моей |нашего |нашей |моих )?(\\p{L}+.*)$', 'когда было $1'),
  // «когда был переезд»: told by what was done
  way('^когда (?:у (?:меня|нас) )?(?:был |состоялся |случился |произошел )?(?:наш |мой )?(?:\\p{L}+ )?переезд (?=в |на |из |к |от )(.*)$', 'когда мы переехали $1'),
  way('^когда (?:у (?:меня|нас) )?(?:был |состоялся |случился |произошел )?(?:наш |мой )?развод(?: у (?:меня|нас))?$', 'когда мы развелись'),
  way('^когда (?:у (?:меня|нас) )?(?:было |состоялось )?(?:наше |мое )?(?:примирение|перемирие)(?= |$)(.*)$', 'когда мы помирились$1'),
  way('^когда (?:у (?:меня|нас) )?(?:было |состоялось |случилось |произошло )?(?:наше |мое )?знакомство(?= |$)(.*)$', 'когда мы познакомились$1'),
  way('^когда (?:у (?:меня|нас) )?(?:было |случилось |произошло )?(?:наше )?расставание(?= |$)(.*)$', 'когда мы расстались$1'),
  way('^когда (?:была |состоялась )?(?:наша |моя )?покупка (\\p{L}+.*)$', 'когда мы купили $1'),
  way('^когда (?:был |состоялся )?(?:приезд|прилет) (?!в |из )(\\p{L}+)$', 'когда приезжал $1'),
  // «чего боится»: of what
  way('^чего (.*(?:бои|бое|боя)\\p{L}+.*)$', 'что $1'),
  // «что мне Лев дарил», «какие подарки дарила бабушка»: the day somebody gave it has what it was
  way('^(?!.*(?<!\\p{L})(?:я|мы|на|к|в(?! (?:19|20)\\d\\d))(?!\\p{L}))(?:что|чего|какие подарки|какой подарок)((?: (?!мне |нам |на )\\p{L}+)?)(?: (?:мне|нам))?((?: (?!мне |нам |на |по|дари)\\p{L}+)?) (?:по)?дарил([аи]?)(?: (?:мне|нам))?((?: .+)?)$', 'когда$1$2$4 подарил$3'),
  // the heart: «папе стало плохо с сердцем»
  way('^когда у (.+?) (?:было|стало|были|начались|случились) (?:плохо|проблемы|нехорошо) с сердцем$', 'когда у $1 был инфаркт'),
  way('^когда (.+?) (?:было|стало) (?:плохо|нехорошо) с сердцем$', 'когда $1 инфаркт'),
  way('^что за (\\p{L}+[ыи]) (.+)$', 'какие $1 $2'),
  // «последнее смс от Веры»
  way('^(?:от (\\p{L}+(?: \\p{L}+)?) )(?:самое )?(?:последн|крайн)\\p{L}+ (?:смс|сообщени\\p{L}+|письмо|весточка)$', 'последнее сообщение от $1'),
  way('^когда (?:я|мы) (?:в )?последний раз ((?:по|с)?(?:общал|переписыв|списыв|говорил|разговарив|созванив|болтал)\\p{L}*) (.+)$', 'когда последний раз $1 $2'),
  way('^(?:самое )?(?:последн|крайн)\\p{L}+ (?:смс|письмо|весточка) от (.+)$', 'последнее сообщение от $1'),
  way('^кого (?:я|мы) (?:впервые )?встретил\\p{L}*(?: впервые)? (.+)$', 'с кем я познакомилась $1'),
  way('^как (?:зовут|звать|назвали|кличут) (.+)$', 'имя $1'),
  // «когда последний раз писала Лео», without «я»
  way('^когда (?:в )?последний раз ((?:на)?писал\\p{L}*|отвечал\\p{L}*) (.+)$', 'когда я в последний раз $1 $2'),
  // «есть что-нибудь на 5 мая»
  way('^(?:у меня )?(?:есть|стоит|намечено|запланировано|намечается)(?: (?:ли|у меня|что-нибудь|что-то|планы|дела|какие-нибудь|какие-то))* (?:на )?(\\d{1,2} \\p{L}+|завтра|послезавтра|сегодня|выходные|\\p{L}+(?:у|ок|ник|рг))$', 'что у меня $1'),
  // «и дату когда», a second question after the first
  way('^((?:.{3,60} )?(?:когда|где|куда|кто|сколько|почему|во сколько|как\\p{L}{2,3}) .{6,90}?)(?: или только| или уже|,? (?:и|а также|а еще|или)(?: (?:дату|день|год|число|еще))?(?= (?:когда|где|куда|кто|сколько|почему|во сколько))).+$', '$1'),
  // what adds nothing: «ездила одна отдыхать», «окончательно переехали»
  way('^((?:когда|где|куда|кто|с кем|сколько) .*?)(?<!\\p{L})(?:отдыхать|погулять|потусить|официально|насовсем|окончательно|навсегда|наконец|наконец-то|точно|вообще|уже|сюда)(?!\\p{L})(.*)$', '$1$2'),
];
/** «Сколько стоил билет, когда мы летели в Осло»: the clause is only the time, and the line needn't have it. */
const CLAUSE = /^(?!.*(?:сказал|говорил|писал|ответил|думал|чувств|делал|было))((?:(?:в|на|с|за|у|от) )?(?:когда|где|куда|кто|что|чью|чей|сколько|откуда|как\p{L}{2,3}|как (?:называ\p{L}+|зовут|звали)) .{8,60}?\p{L}{4,}(?: (?:19|20)\d\d)?) (?:когда|пока|хотя|где|куда|(?:(?:на|под|в|с|для|о|из|от|у) )?котор\p{L}+|перед тем как|после того как|до того как|в честь|несмотря на|кроме|вместо)(?!\p{L}) .+$/u;
/** «Получил пятерку»: a mark is written as a number. */
const MARKS: [RegExp, string][] = [[/(?<!\p{L})десятк[ауи](?!\p{L})/u, '10'], [/(?<!\p{L})пят[её]рк[ауи](?!\p{L})/u, '5'], [/(?<!\p{L})четв[её]рк[ауи](?!\p{L})/u, '4'], [/(?<!\p{L})тройк[ауи](?!\p{L})/u, '3'], [/(?<!\p{L})двойк[ауи](?!\p{L})/u, '2']];

/** What was done and what there is, in English, for a line of mine written in it: «когда я уволилась» and "I quit". By how the Russian word
 * begins (`$`: the whole word); the everyday nouns are in bothways.ts. */
const IN_ENGLISH: { is: RegExp; en: string[] }[] = `
moved|переехал,переезжал,перебрал,переезд,въехал
moved out|съехал,съезжал
bought|купил,покупал,приобрел,покупк
sold|продал,продавал,продаж
lost|потерял,терял,посеял
found|нашел$,нашла$,нашли$,нашлос,нашелс,нашлас,находил,отыскал
quit,resigned,left|уволил,увольнял,увольнени
started,joined|начал$,начала$,начали$,начинал,устроил
married|замуж,женил,поженил,женат,расписал
divorced|развел$,развели,развелас,развелс,разводил
separated,broke up|расстал,расставал,разошл,разъехал
met|познаком,знакомил,знакомств
reconciled,made up|помирил,мирил
fight,argued|поссорил,ссорил,поругал,ругал,ссоре$
flew,flight|летал,летел,прилетел,прилетал,улетел,улетал,вылетел
came,visited|приехал,приезжал,навещал,навестил
trip,traveled|ездил,съездил,поездк,путешеств
broke,broken|сломал,ломал,перелом
crashed,accident|разбил,врезал,авари
fell|упал,падал
stolen|украл,сперл,угнал
sick,ill|заболел,болел,переболел,болею$,болела
born|родил
studied,studies|учил,училс,училас,учусь$
graduated,finished|закончил,окончил,выпустил
defended,defense|защитил,защищал,защита$,защиту$,защиты$
worked,work|работал,работаю$,работает$
earned,salary|зарабатывал,зарабатываю$,заработал
paid|платил,заплатил,оплатил,плачу$,платим$
rented|снял,снимал,арендовал
signed|подписал,подписывал
applied|подал,подавал
approved|одобрил
rejected,denied|отказал,отклонил,отказ
gave,gift|подарил,дарил
won|выиграл,победил
published|опубликовал,издал,публикаци
performed,performance|выступал,выступил,выступлени
quit|бросил
hired|наняли$,нанял
promoted,promotion|повысил,повышени
offer|оффер
laid off,fired|сократили$,сокращени
proposed,proposal|предложение$,предложени
adopted|завели$,завел$,завела$
returned,came back|вернул,возвращал
left|уехал,уезжал,ушел$,ушла$,ушли$
lived|жил$,жила$,жили$,прожил,живу$,живем$,живет$
stayed|останавливал,ночевал
afraid,fear|боит,боюсь$,боял,страх
dreamed,dream|снил,мечтал
decided|решил,решени
invited|пригласил,приглашал,позвал
launched,released|запустил,запуск,релиз
built|построил,строил
fixed,repaired|починил,чинил
cooked,made|готовил,приготовил
ran|бегал,пробежал
weighed,weight|весил,вешу$,вес$,весу$,веса$
hurts,pain|болит$,боль$,боли$
saved|накопил,копил
spent|потратил,тратил
borrowed,lent|занимал,занял,одолжил
passed|сдал,сдавал
failed|провалил,завалил
accepted,admitted|поступил,поступал,зачислил
played|играл,сыграл
sang|пел$,пела$,пели$,спел
danced|танцевал
drew,painted|рисовал,нарисовал
knitted,knit|связал,вязал,вязать$
baptized|крестил,покрестил,крещени
citizenship|гражданств
residence permit|внж$
green card|гринкарт,грин-карт
postgraduate,PhD|аспирантур
bachelor,university|бакалавр
master|магистратур
motorcycle|мотоцикл
fur coat|шубу$,шуба$,шубе$
blue|голуб,синий$,синяя$,синюю$,синего$,синей$
red|красн
white|белый$,белая$,белую$,белой$,белого$
black|черн
green|зелен
old|старый$,старая$,старую$,старой$,старого$
first|перв
job|профессия$,профессии$
brother|брат$,брата$,брату$,братом$
son|сын$,сына$,сыну$,сыном$
daughter|дочь$,дочка$,дочку$,дочке$,дочери$
sister|сестра$,сестру$,сестре$,сестры$,сестрой$
aunt|тетя$,тетю$,тете$,тети$
uncle|дядя$,дядю$,дяде$,дяди$
cousin|кузен,кузин,двоюродн
grandson,grandchild|внук
granddaughter|внучк
surgery,operation|операци
leg|нога$,ногу$,ноги$,ноге$,ногой$
arm,hand|рука$,руку$,руки$,руке$,рукой$
diagnosed,diagnosis|диагноз
depression|депресси
article,paper|статья$,статью$,статьи$,статей$
book|книг
article|пост$,поста$
plane,aircraft,flight|самолет
talent|талант
team|команд
company|компани
manager,boss|руководител,начальник,начальниц
birthday|др$
name|зовут$,звали$,имя$,назвали$
`.trim().split('\n').map((line) => { const [en, starts] = line.split('|'); return { is: new RegExp(`^(?:${starts.split(',').map((one) => (one.endsWith('$') ? one : `${one}\\p{L}*$`)).join('|')})`, 'u'), en: en.split(',') }; });

let towns: Map<string, string> | null = null;
/** A place by the letters its cases share, and how a line in English calls it: «в Лиссабоне» is Lisbon. */
export function placeEn(said: string[]): string | null {
  towns ??= new Map(ru.PLACES.flatMap(([names, english]) => names.map((name) => [fold(name.replace(/\*$/u, '')).split(/[\s-]+/u).map(ru.stemRu).join(' '), english[0].replace(/\*$/u, '')] as [string, string])));
  return towns.get(said.map((word) => ru.stemRu(fold(word))).join(' ')) ?? null;
}
/** Lines that count or list, and tell nothing. */
const NO_LINE = new Set(['person', 'messages', 'photos', 'searches', 'AI chat', 'steps', 'sleep', 'time', 'mood', 'home', 'period']);
/** How many lines have everything a question asks for, by the words of the index: only then is it worth asking so. `same`: in its own words,
 * and not in another word for them. */
function linesFor(question: string, life: LeadLife, marks: Marks, same = false): { lines: number; asked: number } {
  const q = asWords(question);
  const each = q.split(' ');
  const whos = whosIn(each, life, marks);
  const { things } = thingsIn(q, each, whos);
  if (!things.length) return { lines: 0, asked: 0 };
  const then = timeAskedOf(question, life.today);
  const [fewest, ...rest] = linesOfThings(things, life.found).sort((a, b) => a.size - b.size);
  let lines = 0;
  for (const [entry, how] of fewest) {
    if (NO_LINE.has(entry.kind) || (then && !then(entry.day)) || !rest.every((one) => one.has(entry))) continue;
    const hows = [how, ...rest.map((one) => one.get(entry) ?? 0)];
    if (same ? hows.every((one) => one >= 0.8) : hows.some((one) => one >= 0.8)) lines += 1;
  }
  return { lines, asked: things.length + whos.filter(isNamed).length };
}
const inOneLine = (question: string, life: LeadLife, marks: Marks): boolean => linesFor(question, life, marks).lines > 0;
/** What was done, in a word that says little of it: «притащила пластинку», «встала на лыжи». The line may say it with any other. */
const LIGHT = /^(?:встал|взял|брал|дал|получил|сделал|делал|пошел|пошл|поехал|ездил|съездил|ходил|сходил|притащил|принес|привез|приволок|отправил|отправлял|прислал|выдал|оказал|случил|произош|решил|выбрал|назвал|называ|попробовал|пробовал|завел|нашел|нашл|достал|досталс|приобрел|устроил|вед(?:у|ем|ет)|вел|вела|провел|проводил|увидел|видел|познакомил|остал|поставил|ставил|положил|носил|проносил|хотел)\p{L}*$/u;
/** A company or a thing a line has in Latin letters: «в озоне» and "Ozon". */
function asLatin(word: string, life: LeadLife): string | null {
  for (const one of new Set([ru.latin(word), ru.latin(ru.stemRu(word))])) for (const spelled of new Set([one, one.replace(/ks/gu, 'x'), one.replace(/k/gu, 'c'), one.replace(/v/gu, 'w'), one.replace(/y$/u, '')])) if (spelled.length > 2 && linesWith(life.found, [spelled]).length) return spelled;
  return null;
}
/** Said beside a question and seldom in the line that answers it. */
const IDLE = list('раньше теперь сейчас всего обычно домой дома сама сам вместе одна один вдвоем там тут здесь этот эта это эту тот та ту того свой своя свою весь вся всю все');
/** What a pet name ends with: «Ромчик», «Стасян», «Ленусик». */
const PET = /(?:ушка|юшка|очка|ечка|енька|онька|чонок|чик|ик|уся|юся|уша|юша|уля|юля|ася|яша|ян|ок|ек|ич|ун|уня|юня|ша|ся|ка|ец)$/u;
/** The question with a pet name read as whom I write with most by a name that begins so: «ромчик» is Roman, where no chat is called Ромчик. Null when
 * there is none, or when it might be two people. */
function petIn(q: string, life: LeadLife, marks: Marks): string | null {
  const each = q.split(' ');
  const whos = whosIn(each, life, marks);
  const known = (i: number) => whos.some((one) => (one.me || one.name || one.kin) && i >= one.from && i <= one.to);
  const people = life.people.filter(({ group, messages }) => !group && messages >= 100);
  const inRu = (name: string) => { const first = low(firstOf(name)); return ru.isCyrillic(first) ? fold(first) : ru.cyrillic(first); };
  const most = (its: typeof people) => { const [one, next] = [...its].sort((a, b) => b.messages - a.messages); return one && (!next || next.messages * 10 <= one.messages) ? low(firstOf(one.name)) : null; };
  for (let i = 0; i < each.length; i++) {
    const word = each[i];
    if (known(i) || word.length < 3 || EMPTY.has(word) || !ru.isCyrillic(word)) continue;
    // «с глебом», «у светы», whose chats are in Latin letters: any case of the name, where a name may stand
    let name = /^(?:с|со|у|от|к|ко|про|для|без)$/u.test(each[i - 1] ?? '') ? most(people.filter((one) => cases(inRu(one.name)).some((form) => fold(form) === word))) : null;
    const who = whos.find((one) => one.from === i && one.to === i && !!one.first);
    if (!name && who && !IN_ENGLISH.some(({ is }) => is.test(word))) {
      const stem = [fold(who.first ?? ''), word, word.replace(/(?:ой|ей|ом|ем|ами|[аяыиеуюй])$/u, '')].map((one) => one.replace(PET, '')).find((one) => one.length > 2);
      name = stem ? most(people.filter((one) => one.messages >= 300 && inRu(one.name).startsWith(stem))) : null;
    }
    if (!name || name === word) continue;
    each[i] = name;
    return each.join(' ');
  }
  return null;
}
const IN_TOUCH = /(?<!\p{L})(?:последнее сообщение со? |переписыва|списыва|списал(?:ся|ась|ись)|общал|созванива|созвонил|виделись|виделась|виделся|болтали|разговаривал)/iu;
/** «Когда мы последний раз списывались с Глебом», where the chats have him as Gleb: his name as it is there, in any case of it, for the rule of the
 * last word with someone (when.ts) to find him. Only when one person can be meant. */
function withWhom(question: string, life: LeadLife): string {
  const said = question.replace(/(?<!\p{L})списыва(?=л(?:ся|ась|ись)(?!\p{L}))/iu, 'переписыва').replace(/(?<=(?:^|\s)когда )(?:я|мы) (?=(?:в )?последний раз )/iu, '');
  const people = life.people.filter(({ name, group, messages }) => !group && messages >= 100 && !ru.isCyrillic(name));
  return said.replace(/(?<=(?:^|\s)(?:с|со|у) )[а-яё]{3,}(?!\p{L})/giu, (word) => {
    const its = people.filter(({ name }) => cases(ru.cyrillic(low(firstOf(name)))).some((form) => fold(form) === fold(word))).sort((a, b) => b.messages - a.messages);
    return its.length && (its.length === 1 || its[1].messages * 10 <= its[0].messages) ? firstOf(its[0].name) : word;
  });
}
const WORKED = new WeakMap<LeadLife['found'], string[]>();
/** «В озоне», «из озона», where my list of jobs has "Ozon": the company as it is written there, for the rules look for it by its letters. */
export function asWritten(question: string, life: LeadLife): string {
  if (IN_TOUCH.test(question)) return withWhom(question, life);
  if (!ru.isCyrillic(question) || !/(?<!\p{L})(?:работ|проработ|отработ|устро|уволи|уволь|уш[её]?л|зарабат|зарплат|зп|собес|наня|взяли)/iu.test(question)) return question;
  let names = WORKED.get(life.found);
  if (!names) WORKED.set(life.found, (names = life.found.filter(({ kind }) => kind === 'LinkedIn').flatMap(({ text }) => /^(?:Left|Started(?: as .+?)? at) ([A-Z][\p{L}\p{N}]{2,})(?! \p{Lu}\p{L}+ \p{Lu})/u.exec(text)?.[1] ?? [])));
  if (!names.length) return question;
  return question.replace(/(?<=(?:^|\s)(?:в|из|на|с|от|для) )[а-яё]{3,}(?!\p{L})/giu, (word) => names.find((name) => [fold(word), ru.stemRu(fold(word)), fold(word).replace(/(?:ом|ем|[аяыиеую])$/u, '')].some((one) => ru.latin(one) === low(name) || ru.sameName(one, low(name)))) ?? word);
}
/** The question with what it asks for in English, and the rest as it was, for the lines I wrote in English: «когда я уволилась из озона» is
 * «когда я quit из ozon». Nothing when a word of it can't be said so, for then no line has it all, or when only a place is asked for: where I was
 * is told by my trips and photos. */
function inEnglish(q: string, life: LeadLife, marks: Marks): string[] {
  const each = q.split(' ');
  const named = whosIn(each, life, marks).filter((who) => isNamed(who) && (who.name || who.kin));
  // «когда мы переехали», with nothing else to look for, is told by any line of it; «почему» and «сколько» need more than one word of it
  const enough = /^(?:когда|где|куда) /u.test(q) ? 1 : 2;
  const ways: string[][] = [[], [], []];
  let [said, most] = [0, 1];
  for (let i = 0; i < each.length; i++) {
    const word = each[i];
    const add = (...ones: string[]) => { ways.forEach((way_, n) => way_.push(ones[Math.min(n, ones.length - 1)])); most = Math.max(most, Math.min(ones.length, 3)); };
    if (named.some(({ from, to }) => i >= from && i <= to) || !ru.isCyrillic(word)) { add(word); continue; }
    const long = [3, 2, 1].find((n) => i + n <= each.length && (n > 1 || (word.length > 2 && !EMPTY.has(word))) && placeEn(each.slice(i, i + n)));
    if (long) { add(placeEn(each.slice(i, i + long)) as string); i += long - 1; continue; }
    const known = IN_ENGLISH.find(({ is }) => is.test(word))?.en ?? (EMPTY.has(word) || word.length < 3 ? null : bothWays(word));
    if (known?.length) {
      const has = known.filter((one) => [false, true].some((chats) => linesWith(life.found, stemsOf(one), chats).length));
      if (!has.length) return [];
      add(...has);
      said += 1;
      continue;
    }
    if (EMPTY.has(word) || BEFORE_IT.has(word) || PRONOUNS.has(word) || ASKERS.has(word) || /^(?:раз|раза|лет|год|года|году|уже|впервые|недавно)$/u.test(word)) { add(word); continue; }
    const latin = word.length > 2 ? asLatin(word, life) : null;
    if (!latin) return [];
    add(latin);
    said += 1;
  }
  if (!said) return [];
  // a question with more Latin letters than Russian ones is answered in English, unless a Russian word begins it
  return [...new Set(ways.slice(0, most).map((one) => one.join(' ').replace(/^(?:в|на|из|от|у|за|по|о|об) (?=как)/u, '')))].filter((one) => { if (!inRussian(one)) return false; const { lines, asked } = linesFor(one, life, marks, true); return lines > 0 && asked >= enough; });
}

/** The same question in other words, the best first; none when there is nothing to change. Two are asked at most (asked.ts). */
export function otherRussian(question: string, life: LeadLife, marks: Marks): string[] {
  if (!ru.isCyrillic(question) || question.length > 220 || danger(question)) return [];
  const q = fold(bare(straight(typedOut(question, life.people))));
  if (!q.includes(' ')) return [];
  const out: string[] = [];
  const add = (one: string) => { const said = one.replace(/\s+/gu, ' ').trim(); if (said.includes(' ') && said !== q && !out.includes(`${said}?`)) out.push(`${said}?`); };
  // «почем» is written out for the rules alone, and what is found is held against the question as I typed it: once more in plain words
  if (/^сколько сто(?:ит|ил)/u.test(q) && !/сто(?:ит|ил)/u.test(fold(question))) add(q);
  for (const [is, said] of SAID_AS) { const its = q.replace(is, said); if (its !== q) { add(its); break; } }
  // the slang words said plainly, and a mark as its number, where a line has them so
  for (const one of [fold(writtenOut(q, true)), MARKS.reduce((all, [is, to]) => all.replace(is, to), q)]) if (one !== q && inOneLine(one, life, marks)) add(one);
  // a reason is seldom in the line that tells what was done, so «почему» is asked as it was typed
  const why = /^(?:почему|зачем|отчего|за что|как(?! зовут| звали| назвал) )/u.test(q);
  // a person or a company as the chats and my jobs spell them
  add(fold(asWritten(q, life)));
  const pet = petIn(q, life, marks);
  if (pet && inOneLine(pet, life, marks)) add(pet);
  // what was given on a holiday has a rule of its own, which knows the day
  const gift = /дар(?:ил|ок)/u.test(q) && /(?<!\p{L})на /u.test(q);
  // when two people met has a rule of its own, which tells the first message where no line says it: any line with "meet" would stand before it
  const met = /^когда .*познаком/u.test(q);
  // «последний ужин с Лео» asks nothing by itself: a line that has "dinner" and Leo is not the last one
  const asksSo = !!askerIn(words(q));
  if (asksSo && !why && !gift && !met && out.length < 2) for (const one of inEnglish(pet ?? q, life, marks)) add(one);
  // what is left without the clause that only says the time, and without the verb that says little, when one or two lines have all of it in its
  // own words; who did it, to whom and what it was is in the verb, so «кто» and «что» keep it
  if (!why && !/^(?:кто|кому|от кого|с кем|кого|что|чем|чего) /u.test(q)) for (const [part, own] of [[CLAUSE.exec(q)?.[1], false], [q, true]] as const) {
    if (!part || out.length > 1) continue;
    const less = part.replace(/(?<!\p{L})(?:в |на )?перв\p{L}+ раз(?!\p{L})/u, 'впервые').split(' ').filter((word) => !LIGHT.test(word) && !IDLE.has(word)).join(' ');
    const { lines, asked } = less === q || !less.includes(' ') ? { lines: 0, asked: 0 } : linesFor(less, life, marks, own);
    if (asked > 1 && lines > 0 && lines <= 3) add(less);
  }
  return out.slice(0, 2);
}
