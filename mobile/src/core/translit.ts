// "Kogda ya byla v Batumi", "skolko let time", "4to pisala olya": Russian typed in Latin letters, the way many people type on a phone
// with no Russian keyboard. The question is written in Cyrillic before anything reads it, so it is answered as every Russian one. Only
// when it begins with a Russian question word (or a Russian "I", "my", "with whom") that is no word of English, and has no plain English
// word in it: "kto is this" stays as it is.
//
// What may mean I'm in danger is read both ways (asked.ts). Phone-only.

import * as ru from './words.ts';

const fold = (word: string) => word.toLowerCase().replace(/[’‘`´]/gu, "'");

/** Words that begin a question, and the small ones a rule would write wrong. */
const WORDS = new Map<string, string>(`
kogda когда; kagda когда; kodga когда; kogdа когда; gde где; kto кто; kogo кого; komu кому; kem кем; kom ком; chto что; cto что; shto что; 4to что; chto-to что-то; chego чего; chemu чему; chem чем; 4em чем; chom чём; kak как; skolko сколько; skoljko сколько; skol'ko сколько; skoko сколько; skolka сколько; skoka сколько;
kuda куда; otkuda откуда; pochemu почему; po4emu почему; pochimu почему; zachem зачем; za4em зачем; kakoy какой; kakoi какой; kakoj какой; kakaya какая; kakaja какая; kakoe какое; kakoye какое; kakie какие; kakiye какие; kakih каких; kakikh каких; kakom каком; kakuyu какую; kakuju какую; kakogo какого; kakim каким;
chey чей; chei чей; chya чья; chyo чьё; chi чьи; kotoryy который; kotoriy который; chasto часто; davno давно; ya я; ja я; ia я; my мы; mi мы; ty ты; ti ты; on он; ona она; oni они; ono оно; vy вы; vi вы; menya меня; menja меня; mne мне; mnoy мной; mnoi мной; nas нас; nam нам; nami нами; ego его; yego его; ee её; eyo её; yeyo её; ey ей; emu ему; im им; ih их; ikh их; nih них; nikh них; nego него; nee неё; ney ней; nim ним; nimi ними;
moy мой; moi мои; moj мой; moya моя; moja моя; moe моё; moyo моё; moego моего; moemu моему; moey моей; moyey моей; moih моих; moikh моих; moim моим; moyu мою; moju мою; svoy свой; svoi свои; svoyu свою; svoego своего; svoey своей; nash наш; nasha наша; nashi наши; tvoy твой; tvoya твоя;
v в; vo во; w в; na на; s с; so со; k к; ko ко; u у; o о; ob об; obo обо; ot от; ot от; iz из; za за; do до; po по; pro про; pri при; bez без; dlya для; dlja для; posle после; pered перед; pod под; mezhdu между; i и; a а; no но; ili или; li ли; ne не; ni ни; ze же; zhe же; by бы; bi бы; est есть; est' есть; yest есть; net нет; eto это; etо это; etot этот; etom этом; etogo этого; etoy этой; etu эту; eta эта; eti эти; tot тот; tam там; tut тут; zdes здесь; seychas сейчас; seichas сейчас; sejchas сейчас; shas щас; uzhe уже; uje уже; eshche ещё; esche ещё; eshe ещё; eshcho ещё; tozhe тоже; toje тоже; vse все; vsyo всё; vsego всего; vseh всех; ves весь; vsyu всю;
raz раз; raza раза; let лет; god год; goda года; godu году; godom годом; mesyac месяц; mesyats месяц; mesyatse месяце; nedelya неделя; nedele неделе; nedelyu неделю; den день; den' день; dnya дня; dney дней; dnei дней; dni дни; noch ночь; utrom утром; vecherom вечером; dnem днём; segodnya сегодня; segodnja сегодня; sevodnya сегодня; vchera вчера; v4era вчера; zavtra завтра; pozavchera позавчера; poslezavtra послезавтра; letom летом; zimoy зимой; zimoi зимой; vesnoy весной; vesnoi весной; osenyu осенью; osen'yu осенью; letо лето;
posledniy последний; poslednii последний; posledniy последний; poslednij последний; poslednyaya последняя; posledney последней; poslednee последнее; posledniye последние; poslednie последние; pervyy первый; perviy первый; perviy первый; pervyi первый; pervaya первая; pervoe первое; proshlyy прошлый; proshlom прошлом; proshlym прошлым; proshloy прошлой; proshlogo прошлого; proshluyu прошлую; sleduyuschiy следующий; sleduyushchiy следующий; sleduyuschaya следующая; sleduyushchem следующем;
den'rozhdeniya деньрождения; rozhdeniya рождения; rojdeniya рождения; rozhdenie рождение; rozdeniya рождения; dr др; soobshenii сообщений; soobshcheniy сообщений; soobscheniy сообщений; soobshcheniye сообщение; soobschenie сообщение; soobshenie сообщение; soobshchenie сообщение; soobschenii сообщений; soobshcheniya сообщения; soobsheniya сообщения; soobscheniya сообщения; segodня сегодня; druzya друзья; druz'ya друзья; druzey друзей; drug друг; druga друга; podruga подруга; sestra сестра; sestru сестру; sestry сестры; sestre сестре; brat брат; brata брата; muzh муж; muzha мужа; muzhem мужем; muj муж; zhena жена; zhenu жену; zheny жены; syn сын; syna сына; doch дочь; docheri дочери; mat мать; otets отец; ottsa отца; deti дети; detey детей;
zhivet живёт; zhivyot живёт; jivet живёт; zhivu живу; zhivem живём; zhila жила; zhil жил; zhili жили; dela дела; delal делал; delala делала; delaet делает; takoy такой; takoi такой; takaya такая; takie такие; zovut зовут; lyublyu люблю; lublu люблю; lyubit любит; lyubimaya любимая; lyubimyy любимый; pisal писал; pisala писала; pisali писали; napisal написал; napisala написала; budet будет; budu буду; byl был; bil был; byla была; bila была; bylo было; bilo было; byli были; bili были; umer умер; umerla умерла; bolshe больше; bol'she больше; men'she меньше; luchshiy лучший; luchshiy лучший; luchshaya лучшая; razvelas развелась; razvelsya развелся; poznakomilas познакомилась; poznakomilsya познакомился; rodilas родилась; rodilsya родился; vstretilis встретились; vstrechalis встречались; vstrechayus встречаюсь; videlis виделись; obshchaemsya общаемся; obschaemsya общаемся; uchilas училась; uchilsya учился; rabotayu работаю; rabotal работал; rabotala работала; rabotaet работает; rabota работа; rabotu работу; rabote работе; noviy новый; novyy новый; novuyu новую; novaya новая; kvartiru квартиру; mashinu машину; koshka кошка; koshku кошку; koshki кошки; sobaka собака; sobaku собаку; proshlo прошло; ostalos осталось; dengi деньги; deneg денег; sil сил; est'li есть ли; bol'nitse больнице; bolnitse больнице; pyat пять; shest шесть; sem семь; vosem восемь; devyat девять; desyat десять; tysyach тысяч; film фильм; filmy фильмы; filmov фильмов; filma фильма; pismo письмо; pisma письма; pesnya песня; pesni песни; hochu хочу; khochu хочу; hochetsya хочется; khochetsya хочется; umeret умереть; umirat умирать; zhit жить; jit жить; pokonchit покончить; soboy собой; soboi собой; sebya себя; sebja себя; ubit убить; ustala устала; ustal устал; ploho плохо; plokho плохо; bolno больно; strashno страшно; nikto никто; nikomu никому; nikogda никогда; nichego ничего; spat спать; skuchayu скучаю; perezhit пережить; svadba свадьба; svad'ba свадьба; svadbu свадьбу; svadby свадьбы; pobedy победы; tetya тётя; dyadya дядя; bolnitsa больница; bolnitsu больницу; otpusk отпуск; perelet перелёт; polet полёт; polyot полёт
`.split(';').map((one) => one.trim().split(/\s+/)).filter((one) => one.length >= 2).map(([latin, ...rest]): [string, string] => [latin, rest.join(' ')]));

const STARTS = '(?:(?:a|i|nu|tak|slushay|skazhi|privet),? )?';
const FIRST = 'kogda|kagda|kodga|gde|kto|kogo|komu|kem|chto|cto|shto|4to|chego|chemu|chem|kak|skolko|skoljko|skol\'ko|skoko|skolka|skoka|kuda|otkuda|pochemu|po4emu|pochimu|zachem|za4em|kakoy|kakoi|kakoj|kakaya|kakaja|kakoe|kakoye|kakie|kakiye|kakih|kakikh|kakom|kakuyu|kakogo|kakim|chey|chei|chya|kotoryy';
const ASKS = new RegExp(`^${STARTS}(?:(?:s|so|o|ob|u|k|ko|v|vo|na|za|pro|ot|iz|do|po) )?(?:${FIRST})(?![\\p{L}\\p{N}'])`, 'u');
/** "U menya est koshka", "ya byla v parizhe?", "moi poezdki", "den rozhdeniya mamy". */
const TELLS = /^(?:ya|u menya|moi|moya|moy|my s|den'? rozhdeni[a-z]+|poslednee|posledniy|poslednii) [a-z']{2,}/u;
/** What may be a cry for help is written out from any beginning. */
const WANTS = /(?<![a-z'])(?:hochu|khochu|umeret|umirat|pokonchit|ubit sebya|bolno|strashno|ustala?|ne mogu)(?![a-z'])/u;
/** English that no Russian word is spelled as. */
const ENGLISH = new Set("the is are am was were did does have has had what when who whom where why how which and with for from of to in at this that these those it its he she they we you your his her their our me about there here last first next many much often long ago since until birthday message messages trip trips photo photos year years month months week weeks day days work job friend friends".split(' '));

const LETTERS: [string, string][] = [
  ['shch', 'щ'], ['sch', 'щ'], ['zh', 'ж'], ['kh', 'х'], ['ts', 'ц'], ['tz', 'ц'], ['ch', 'ч'], ['sh', 'ш'], ['yu', 'ю'], ['ju', 'ю'], ['iu', 'ю'], ['ya', 'я'], ['ja', 'я'], ['ia', 'я'], ['yo', 'ё'], ['jo', 'ё'], ['ye', 'е'], ['je', 'е'], ['iy', 'ий'], ['ij', 'ий'], ['yy', 'ый'], ['yi', 'ый'], ['iya', 'ия'],
  ['a', 'а'], ['b', 'б'], ['v', 'в'], ['w', 'в'], ['g', 'г'], ['d', 'д'], ['e', 'е'], ['z', 'з'], ['i', 'и'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'], ['o', 'о'], ['p', 'п'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'], ['f', 'ф'], ['h', 'х'], ['x', 'х'], ['c', 'к'], ['q', 'к'], ['4', 'ч'], ["'", 'ь'],
];
/** A word written by its sounds: "priezzhala" is «приезжала», "ruku" «руку», "my" «мы». */
function bySound(word: string): string {
  let out = '';
  for (let n = 0; n < word.length; ) {
    const [before, rest] = [word[n - 1] ?? '', word.slice(n)];
    const vowel = 'aeiouy'.includes(before) && before !== '';
    if (/^i[yj][uoea]/u.test(rest) && !/^i[yj]a/u.test(rest)) { out += 'и'; n += 1; continue; } // "iyun"
    if (n > 0 && /^(?:t?sya|t?tsa|tsja)$/u.test(rest)) { out += rest.startsWith('t') ? 'тся' : 'ся'; break; }
    if (n > 0 && /[iyu]/u.test(before) === false && 'eao'.includes(before) && /^i$/u.test(rest)) { out += 'й'; break; } // "s anei"
    if (n > 0 && /^(?:lis|las)$/u.test(rest)) { out += rest === 'lis' ? 'лись' : 'лась'; break; }
    if (n > 0 && /^(?:sh)$/u.test(rest) && 'ei'.includes(before)) { out += 'шь'; break; }
    if (n > 0 && /^(?:[yj]us|us)$/u.test(rest)) { out += rest === 'us' ? 'усь' : 'юсь'; break; }
    if (rest.startsWith('iya') || rest.startsWith('ija')) { out += 'ия'; n += 3; continue; }
    if (rest.startsWith('ia')) { out += vowel || n === 0 ? 'ия' : 'ия'; n += 2; continue; }
    if (rest[0] === 'y' || rest[0] === 'j') {
      const next = rest[1] ?? '';
      if ('aoeu'.includes(next) && next !== '') { out += { a: 'я', o: 'ё', e: 'е', u: 'ю' }[next as 'a' | 'o' | 'e' | 'u']; n += 2; continue; }
      out += vowel ? 'й' : rest[0] === 'j' ? 'ж' : 'ы';
      n += 1;
      continue;
    }
    if (rest.startsWith('ii')) { out += 'ий'; n += 2; continue; }
    const [latin, cyrillic] = LETTERS.find(([letters]) => rest.startsWith(letters)) ?? [rest[0], rest[0]];
    out += cyrillic;
    n += latin.length;
  }
  return out;
}

/** The question in Cyrillic, or null when it isn't Russian in Latin letters. */
export function fromTranslit(question: string): string | null {
  if (!/[a-z]/iu.test(question) || ru.isCyrillic(question) || question.length > 200) return null;
  const low = fold(question).replace(/\s+/gu, ' ').trim();
  if (!ASKS.test(low) && !TELLS.test(low) && !WANTS.test(low)) return null;
  const all = low.match(/[a-z0-9']+/gu) ?? [];
  if (all.length < 2 || all.some((word) => ENGLISH.has(word))) return null;
  // "kak dela" is Russian by both words; a sentence of names after one Russian word is too
  if (!ASKS.test(low) && all.filter((word) => WORDS.has(word) || ru.fromLatin(word)).length * 2 < all.length) return null;
  return question.replace(/[A-Za-z0-9'’‘`´]+/gu, (typed) => {
    const word = fold(typed);
    if (/^\d+$/u.test(word)) return typed;
    const written = WORDS.get(word) ?? (word.length > 3 ? ru.fromLatin(word) : null) ?? bySound(word);
    return /^\p{Lu}/u.test(typed) ? written[0].toUpperCase() + written.slice(1) : written;
  });
}
