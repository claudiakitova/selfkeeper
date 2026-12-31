// Words in Russian and across alphabets, for Ask (ask.ts) and its sentences (answers.ts). A port of
// toolkit/selfkeeper/words.py, with the same tables word for word (tests/russian.test.ts checks them against the
// fixture russian-ask.json, which make_fixtures.py writes from the Python tables).
//
//     stemRu('озеру') === stemRu('озером') === 'озер'     the common case forms of a word share a stem
//     latin('лео') === 'leo', cyrillic('leo') === 'лео'    a name written in the other alphabet
//     sameName('Лео', 'Leo')                              the same name, written in two alphabets
//     PLACES: Russian names of countries and cities, with the English names the trip records use
//     NAMES: short names (Аня, Саша, Alex) and the full names they stand for
//     plural(5, 'день', 'дня', 'дней') === 'дней'
//
// A light rule-based stemmer with no dictionary: it takes the longest ending of a fixed list off a word and keeps a stem
// of at least two letters with a vowel in it. Every table is a Map or a Set: a word from a question or a record is never
// looked up in a plain object, where "constructor" would find the object's own function.

export const CYRILLIC = /[а-яёіїєґў]/iu;
export const VOWELS = new Set([...'аеиоуыэюя']);

/** Case, adjective and plural endings by their length, tried from the longest. Verbs are read through their past tense:
 * "ездила", "ездили" and "ездить" all become "ездил" (see stemRu), so the "-л" itself is never an ending here; that
 * keeps "сериал" and "сериалы" together. */
const ENDINGS = new Map<number, Set<string>>([1, 2, 3, 4].map((size) => [size, new Set<string>()]));
for (const ending of `иями ями ами ией иям иях ием ого его ому ему ыми ими еем оем еев оев аем ам ям ах ях ей ой ом ем ою ею ия ии ию ие ье ья ьи ью ая яя ое ее ые ый ий ым им ых их ую юю ея оя еи ои ай ае аю ов ев а я о е и ы у ю ь й`.split(/\s+/)) ENDINGS.get([...ending].length)?.add(ending);
const LONG_STEM = new Set(['ем', 'ов', 'ев']);
/** Nouns and numbers that end like an infinitive ("-ать", "-ять", "-еть", "-ить"), which is read as a verb otherwise. */
const NOT_VERBS = new Set('мать память кровать печать опять пять девять десять благодать треть сеть нить плеть'.split(' '));
/** After a reflexive "-ся" or "-сь" is taken off, what is left has to look like a verb. */
const REFLEXIVE_BEFORE = ['л', 'ла', 'ли', 'ло', 'ть', 'т'];

/** A word as it is compared: casefolded, with ё read as е (a Russian text may write either). */
export const fold = (word: string) => word.toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ').replace(/ё/g, 'е');

/** CYRILLIC.test, letter by letter: a question asks it hundreds of thousands of times, and a pattern costs a phone much more. The last
 * seven are old forms of the same letters, which the pattern takes too. */
export function isCyrillic(word: string): boolean {
  for (let n = 0; n < word.length; n++) {
    const letter = word.charCodeAt(n);
    if (letter < 0x401) continue;
    if (letter >= 0x410 && letter <= 0x44f) return true;
    if (letter <= 0x491 ? OTHER_LETTERS.has(letter) : letter >= 0x1c80 && letter <= 0x1c86) return true;
  }
  return false;
}
const OTHER_LETTERS = new Set([...'ёЁіІїЇєЄґҐўЎ'].map((letter) => letter.charCodeAt(0)));

const hasVowel = (letters: string) => [...letters].some((letter) => VOWELS.has(letter));

/**
 * The stem of a Russian word, so its common case forms match (words.py: stem_ru): озеро, озера, озеру, озером, озере →
 * "озер"; Аня, Ани, Ане, Аню, Аней → "ан"; ездила, ездил, ездили, ездить → "ездил"; большой, большая, большого →
 * "больш". `given` is casefolded. ё and э are read as е, so "нём" finds "нем" and "Даниэль" finds "Даниель".
 */
export function stemRu(given: string): string {
  let word = given.replace(/ё/g, 'е').replace(/э/g, 'е');
  if (word.length >= 6 && (word.endsWith('ся') || word.endsWith('сь')) && REFLEXIVE_BEFORE.some((end) => word.slice(0, -2).endsWith(end))) {
    word = word.slice(0, -2); // общалась → общала
  }
  if (word.length >= 5 && word.endsWith('ть') && VOWELS.has(word[word.length - 3]) && !NOT_VERBS.has(word)) {
    return `${word.slice(0, -2)}л`; // ездить → ездил, as the past tense
  }
  for (const size of [4, 3, 2, 1]) {
    const ending = word.slice(-size);
    if (word.length > size && ENDINGS.get(size)?.has(ending)) {
      let rest = word.slice(0, -size);
      // a stem keeps two letters and a vowel; "-ем", "-ов" and "-ев" need four ("Артем" and "Киев" are names,
      // "Пикселем" and "сериалов" are cases)
      if (rest.length >= (LONG_STEM.has(ending) ? 4 : 2) && hasVowel(rest)) {
        if (rest.endsWith('ь') && rest.length > 2) rest = rest.slice(0, -1); // друзьями → друзь → друз
        return rest;
      }
    }
  }
  return word;
}

// ---------- the two alphabets ----------

const TO_LATIN = new Map<string, string>(Object.entries({'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya', 'і': 'i', 'ї': 'yi', 'є': 'ye', 'ґ': 'g', 'ў': 'u'}));
/** Latin letters to Cyrillic: the longer spellings first ("shch" before "sh" before "s"). */
const TO_CYRILLIC: [string, string][] = [['shch', 'щ'], ['zh', 'ж'], ['kh', 'х'], ['ts', 'ц'], ['ch', 'ч'], ['sh', 'ш'], ['yu', 'ю'], ['ya', 'я'], ['yo', 'е'], ['ye', 'е'], ['iu', 'ю'], ['a', 'а'], ['b', 'б'], ['c', 'к'], ['d', 'д'], ['e', 'е'], ['f', 'ф'], ['g', 'г'], ['h', 'х'], ['i', 'и'], ['j', 'дж'], ['k', 'к'], ['l', 'л'], ['m', 'м'], ['n', 'н'], ['o', 'о'], ['p', 'п'], ['q', 'к'], ['r', 'р'], ['s', 'с'], ['t', 'т'], ['u', 'у'], ['v', 'в'], ['w', 'в'], ['x', 'кс'], ['z', 'з']];

const BARRED = new Map([['ł', 'l'], ['ø', 'o'], ['đ', 'd'], ['ð', 'd'], ['ı', 'i'], ['æ', 'ae'], ['œ', 'oe'], ['þ', 'th']]);
/** A Latin word without its accents: "kraków" → "krakow", "łódź" → "lodz". */
export const plain = (word: string) => (/^[\x00-\x7f]*$/.test(word) ? word : word.normalize('NFD').replace(/\p{M}/gu, '').replace(/[łøđðıæœþ]/gu, (letter) => BARRED.get(letter) ?? letter));

/** A casefolded word in Latin letters, by the practical table above: "лео" → "leo", "щука" → "shchuka". */
export function latin(word: string): string {
  let out = '';
  for (const letter of word) out += TO_LATIN.get(letter) ?? letter;
  return out;
}

/** A casefolded Latin word in Cyrillic letters: "leo" → "лео", "sofia" → "софия", "dmitry" → "дмитри". */
export function cyrillic(given: string): string {
  let word = plain(given);
  if (word.endsWith('ia')) word = `${word.slice(0, -2)}\0`; // "-ia" at the end is "-ия": Sofia, Maria
  let out = '';
  let n = 0;
  while (n < word.length) {
    if (word[n] === '\0') {
      out += 'ия';
      n += 1;
      continue;
    }
    if (word[n] === 'y' && !['u', 'a', 'o', 'e'].includes(word[n + 1] ?? '')) {
      out += n && 'aeiou'.includes(word[n - 1]) ? 'й' : 'и'; // й after a vowel (Sergey), и otherwise (Dmitry)
      n += 1;
      continue;
    }
    const found = TO_CYRILLIC.find(([letters]) => word.startsWith(letters, n));
    if (found) {
      out += found[1];
      n += found[0].length;
    } else {
      out += word[n];
      n += 1;
    }
  }
  return out;
}

/** Latin letters with the spellings that differ between transliterations made the same: x is ks, w is v, j and y are
 * i, c is k (but ch stays), kh is h, and a doubled letter is one. */
function loose(given: string): string {
  if (!/[xwqcjyh]|(.)\1/su.test(given)) return given; // most words have nothing to change
  const word = given
    .replace(/ph/g, 'f')
    .replace(/x/g, 'ks')
    .replace(/w/g, 'v')
    .replace(/q/g, 'k')
    .replace(/ck/g, 'k')
    .replace(/kh/g, 'h')
    .replace(/c(?!h)/g, 'k')
    .replace(/j/g, 'y')
    .replace(/y/g, 'i');
  return word.replace(/(.)\1+/gsu, '$1');
}

const bare = (word: string) => word.replace(/[aeiou]+$/, '');

export type NameKeys = [whole: string, bare: string];

/** Two keys for comparing a name across alphabets (words.py: name_keys): the whole word in loose Latin letters ("лео" →
 * "leo"), and its skeleton, without a Russian case ending and without the vowels at its end ("анной" → "an", "anna" → "an"). */
export function nameKeys(given: string): NameKeys {
  const word = fold(given);
  if (isCyrillic(word)) return [loose(latin(word.replace(/э/g, 'е'))), bare(loose(latin(stemRu(word))))];
  const whole = loose(plain(word));
  return [whole, bare(whole)];
}

/** Whether two skeletons differ by one vowel: one put in or left out, or one vowel for another. */
function oneVowelApart(a: string, b: string): boolean {
  if (a.length > b.length) return oneVowelApart(b, a);
  if (b.length - a.length > 1) return false;
  let n = 0; // the first letter that differs
  while (n < a.length && a[n] === b[n]) n++;
  if (n === b.length || !'aeiou'.includes(b[n])) return false;
  return a.length === b.length ? 'aeiou'.includes(a[n]) && a.slice(n + 1) === b.slice(n + 1) : a.slice(n) === b.slice(n + 1);
}

/** Whether two words' nameKeys say they are the same name (sameName, with the keys made once). */
export function keysMatch(a: NameKeys, b: NameKeys): boolean {
  if (a[0] === b[0]) return true;
  const [bareA, bareB] = [a[1], b[1]];
  if (bareA.length >= 2 && bareA === bareB) return true;
  return bareA.length >= 5 && bareB.length >= 5 && oneVowelApart(bareA, bareB);
}

/** Whether two words are the same name written in the two alphabets (words.py: same_name): Лео and Leo, Анна (or
 * Анной) and Anna, Даниэль and Daniel, Александр and Alexander, Наталья and Natalia. Only across alphabets: within one,
 * names are compared as words are. */
export function sameName(a: string, b: string): boolean {
  return isCyrillic(a) !== isCyrillic(b) && keysMatch(nameKeys(a), nameKeys(b));
}

// ---------- short names ----------

/** A short name, then the full names it stands for (words.py: NAMES_TEXT). A short name marked * is a word too ("Will",
 * "Слава", "Женя" is the stem of "жена"), so it stands for a name only when written with a capital letter; so does a
 * full name marked * ("Надежда" is "hope"), for the short names it has. Family words are here too, so "мама" finds
 * the person "Mom". */
export const NAMES_TEXT = `
Аня, Анюта, Анечка = Анна
Саша, Шура = Александр, Александра
Миша = Михаил
Дима, Митя = Дмитрий
Лёша, Алёша = Алексей
Катя = Екатерина
Настя = Анастасия
Оля = Ольга
Таня = Татьяна
Наташа = Наталья, Наталия
Лена* = Елена
Маша = Мария
Даша = Дарья
Юля = Юлия
Ира = Ирина
Света* = Светлана
Женя* = Евгений, Евгения
Коля* = Николай
Серёжа = Сергей
Андрюша = Андрей
Вова, Володя = Владимир
Паша = Павел
Костя* = Константин
Ваня = Иван
Петя = Пётр
Федя = Фёдор
Толя = Анатолий
Боря* = Борис
Гоша = Георгий
Гриша = Григорий
Юра = Юрий
Слава* = Вячеслав, Ярослав, Станислав, Владислав
Стас = Станислав
Влад = Владислав, Владимир
Макс = Максим
Рома* = Роман*
Тёма* = Артём
Вадик = Вадим
Витя = Виктор
Лёва* = Лев*
Лёня* = Леонид
Кирюша = Кирилл
Илюша = Илья
Тима = Тимофей, Тимур
Гена* = Геннадий
Вася* = Василий
Сеня* = Семён, Арсений
Галя = Галина
Валя* = Валентина, Валентин
Люда* = Людмила
Мила* = Людмила, Милана
Люба* = Любовь*
Надя* = Надежда*
Ксюша = Ксения
Лиза = Елизавета
Соня* = Софья, София
Поля* = Полина
Вика = Виктория
Ника = Вероника
Тома* = Тамара
Зина = Зинаида
Лара = Лариса
Рита = Маргарита
мама, мамочка, мам = Mom
папа, папочка = Dad
бабушка, бабуля = Grandma
дедушка, дедуля = Grandpa
Alex = Alexander, Alexandra, Alexis
Kate, Katie = Katherine, Catherine, Kathryn
Mike = Michael
Liz, Lizzie, Beth = Elizabeth
Tom = Thomas
Dan, Danny = Daniel
Sam = Samuel, Samantha
Chris = Christopher, Christina, Christine
Nick = Nicholas
Ben = Benjamin
Will*, Bill* = William
Bob, Rob = Robert
Jim = James
Jenny = Jennifer
Matt = Matthew
Andy = Andrew
Tony = Anthony
Steve = Steven, Stephen
Joe = Joseph
Pat* = Patrick, Patricia
Sue = Susan
Meg = Margaret
Becky = Rebecca
Josh = Joshua
Jake = Jacob
Greg = Gregory
Ted = Edward, Theodore
`;

/** The lines of a table as [left names, right names]: "Аня, Анюта = Анна" → [["Аня", "Анюта"], ["Анна"]]. */
export function table(text: string): [string[], string[]][] {
  return text
    .trim()
    .split('\n')
    .map((row) => {
      const [left, right] = row.split(' = ');
      return [left.split(',').map((name) => name.trim()), right.split(',').map((name) => name.trim())];
    });
}

export const NAMES = table(NAMES_TEXT);

const KIN_WORD = new Set('мама мамочка мать папа отец бабушка дедушка муж жена сестра брат сын дочь дочка няня'.split(' '));
const KIN_EN = '(?:mom|mum|mother|dad|father|grandma|grandpa|husband|wife|sister|brother|son|daughter)';
const WHOSE_EN = new RegExp(`(?<![\\p{L}\\p{N}_])(?:\\p{L}+['’]s ${KIN_EN}|${KIN_EN} of \\p{L}+)(?![\\p{L}\\p{N}_])`, 'iu');
let known: Set<string> | null = null;

/** A chat's name without the words for whose mother or husband it is (words.py: without_whose): "Катя" for «Катя мама Лёвы», nothing
 * for «Мама Лизы» and for "Leo's mom". Null when it names nobody else: «Оля сестра» and «Мама Люда» are mine. */
export function withoutWhose(name: string): string | null {
  const found = WHOSE_EN.exec(name);
  if (found) return name.slice(0, found.index).trim();
  known ??= new Set(NAMES.flatMap(([shorts, fulls]) => [...shorts, ...fulls].map((one) => fold(one.replace(/\*$/, '')))));
  const parts = [...name.matchAll(/\p{L}+/gu)];
  for (let i = 0; i + 1 < parts.length; i++) {
    if (!KIN_WORD.has(fold(parts[i][0]))) continue;
    const of = fold(parts[i + 1][0]);
    const stem = of.slice(0, -1);
    if (of.length > 2 && (/[ыи]$/u.test(of) || (/[ая]$/u.test(of) && [stem, `${stem}й`, `${stem}ь`].some((one) => known?.has(one))))) return name.slice(0, parts[i].index).trim();
  }
  return null;
}

// ---------- places ----------

/** Countries and the world's most visited cities, in Russian, with the English names the trip records use (the names
 * in cities.tsv.gz first; words.py: PLACES_TEXT). A Russian name marked * is a word too ("того"), so it names the place
 * only with a capital letter. */
export const PLACES_TEXT = `
Австралия = Australia
Австрия = Austria
Азербайджан = Azerbaijan
Албания = Albania
Алжир = Algeria
Ангола = Angola
Андорра = Andorra
Антигуа и Барбуда = Antigua and Barbuda
Аргентина = Argentina
Армения = Armenia
Афганистан = Afghanistan
Багамы, Багамские острова = Bahamas
Бангладеш = Bangladesh
Барбадос = Barbados
Бахрейн = Bahrain
Беларусь, Белоруссия = Belarus
Белиз = Belize
Бельгия = Belgium
Бенин = Benin
Болгария = Bulgaria
Боливия = Bolivia
Босния и Герцеговина = Bosnia and Herzegovina
Ботсвана = Botswana
Бразилия = Brazil
Бруней = Brunei
Буркина-Фасо = Burkina Faso
Бурунди = Burundi
Бутан = Bhutan
Вануату = Vanuatu
Ватикан = Vatican
Великобритания, Британия, Англия, Шотландия = United Kingdom, UK, Britain, England, Scotland
Венгрия = Hungary
Венесуэла = Venezuela
Восточный Тимор = Timor Leste, East Timor
Вьетнам = Vietnam
Габон = Gabon
Гаити = Haiti
Гайана = Guyana
Гамбия = Gambia
Гана = Ghana
Гватемала = Guatemala
Гвинея = Guinea
Гвинея-Бисау = Guinea-Bissau
Германия = Germany
Гондурас = Honduras
Гонконг = Hong Kong
Гренада = Grenada
Гренландия = Greenland
Греция = Greece
Грузия = Georgia
Дания = Denmark
Джибути = Djibouti
Доминика = Dominica
Доминиканская Республика, Доминикана = Dominican Republic
Египет = Egypt
Замбия = Zambia
Зимбабве = Zimbabwe
Израиль = Israel
Индия = India
Индонезия = Indonesia
Иордания = Jordan
Ирак = Iraq
Иран = Iran
Ирландия = Ireland
Исландия = Iceland
Испания = Spain
Италия = Italy
Йемен = Yemen
Кабо-Верде = Cabo Verde, Cape Verde
Казахстан = Kazakhstan
Камбоджа = Cambodia
Камерун = Cameroon
Канада = Canada
Катар = Qatar
Кения = Kenya
Кипр = Cyprus
Киргизия, Кыргызстан = Kyrgyzstan
Кирибати = Kiribati
Китай = China
Колумбия = Colombia
Коморы, Коморские острова = Comoros
Конго = Republic of the Congo, Democratic Republic of the Congo, Congo
Косово = Kosovo
Коста-Рика = Costa Rica
Кот-д'Ивуар = Ivory Coast
Куба = Cuba
Кувейт = Kuwait
Лаос = Laos
Латвия = Latvia
Лесото = Lesotho
Либерия = Liberia
Ливан = Lebanon
Ливия = Libya
Литва = Lithuania
Лихтенштейн = Liechtenstein
Люксембург = Luxembourg
Маврикий = Mauritius
Мавритания = Mauritania
Мадагаскар = Madagascar
Макао, Аомынь = Macao, Macau
Малави = Malawi
Малайзия = Malaysia
Мали = Mali
Мальдивы = Maldives
Мальта = Malta
Марокко = Morocco
Маршалловы Острова = Marshall Islands
Мексика = Mexico
Микронезия = Micronesia
Мозамбик = Mozambique
Молдова, Молдавия = Moldova
Монако = Monaco
Монголия = Mongolia
Мьянма, Бирма = Myanmar, Burma
Намибия = Namibia
Науру = Nauru
Непал = Nepal
Нигер = Niger
Нигерия = Nigeria
Нидерланды, Голландия = The Netherlands, Netherlands, Holland
Никарагуа = Nicaragua
Новая Зеландия = New Zealand
Норвегия = Norway
ОАЭ, Эмираты, Объединённые Арабские Эмираты = United Arab Emirates, UAE, Emirates
Оман = Oman
Пакистан = Pakistan
Палау = Palau
Палестина = Palestinian Territory, Palestine
Панама = Panama
Папуа Новая Гвинея = Papua New Guinea
Парагвай = Paraguay
Перу = Peru
Польша = Poland
Португалия = Portugal
Пуэрто-Рико = Puerto Rico
Россия = Russia
Руанда = Rwanda
Румыния = Romania
Сальвадор = El Salvador
Самоа = Samoa
Сан-Марино = San Marino
Сан-Томе и Принсипи = Sao Tome and Principe
Саудовская Аравия = Saudi Arabia
Северная Корея, КНДР = North Korea
Северная Македония, Македония = North Macedonia, Macedonia
Сейшелы, Сейшельские острова = Seychelles
Сенегал = Senegal
Сент-Винсент и Гренадины = Saint Vincent and the Grenadines
Сент-Китс и Невис = Saint Kitts and Nevis
Сент-Люсия = Saint Lucia
Сербия = Serbia
Сингапур = Singapore
Сирия = Syria
Словакия = Slovakia
Словения = Slovenia
Соломоновы Острова = Solomon Islands
Сомали = Somalia
Судан = Sudan
Суринам = Suriname
США, Америка, Соединённые Штаты = United States, USA, America
Сьерра-Леоне = Sierra Leone
Таджикистан = Tajikistan
Таиланд, Тайланд = Thailand
Тайвань = Taiwan
Танзания = Tanzania
Того* = Togo
Тонга = Tonga
Тринидад и Тобаго = Trinidad and Tobago
Тувалу = Tuvalu
Тунис = Tunisia, Tunis
Туркменистан, Туркмения = Turkmenistan
Турция = Turkey, Türkiye
Уганда = Uganda
Узбекистан = Uzbekistan
Украина = Ukraine
Уругвай = Uruguay
Фиджи = Fiji
Филиппины = Philippines
Финляндия = Finland
Франция = France
Хорватия = Croatia
Центральноафриканская Республика, ЦАР = Central African Republic
Чад = Chad
Черногория = Montenegro
Чехия = Czechia, Czech Republic
Чили = Chile
Швейцария = Switzerland
Швеция = Sweden
Шри-Ланка = Sri Lanka
Эквадор = Ecuador
Экваториальная Гвинея = Equatorial Guinea
Эритрея = Eritrea
Эсватини, Свазиленд = Eswatini, Swaziland
Эстония = Estonia
Эфиопия = Ethiopia
ЮАР, Южная Африка = South Africa
Южная Корея, Корея = South Korea, Korea
Южный Судан = South Sudan
Ямайка = Jamaica
Япония = Japan
Мартиника = Martinique
Гваделупа = Guadeloupe
Реюньон = Reunion
Аруба = Aruba
Кюрасао = Curacao
Бермуды = Bermuda
Гибралтар = Gibraltar
Фарерские острова = Faroe Islands
Западная Сахара = Western Sahara
Новая Каледония = New Caledonia
Французская Полинезия, Таити = French Polynesia, Tahiti
Гуам = Guam
Каймановы острова = Cayman Islands
Шпицберген = Svalbard and Jan Mayen, Svalbard
Токио = Tokyo
Киото = Kyoto
Осака = Osaka
Лиссабон = Lisbon, Lisboa
Порту = Porto
Синтра = Sintra
Кашкайш = Cascais
Фару = Faro
Фуншал = Funchal
Стамбул = Istanbul
Анкара = Ankara
Анталья, Анталия = Antalya
Аланья, Алания = Alanya
Бодрум = Bodrum
Измир = İzmir, Izmir
Краков = Kraków, Krakow
Варшава = Warsaw
Гданьск = Gdańsk, Gdansk
Вроцлав = Wrocław, Wroclaw
Познань = Poznań, Poznan
Лодзь = Łódź, Lodz
Берлин = Berlin
Мюнхен = Munich, München
Гамбург = Hamburg
Франкфурт = Frankfurt am Main, Frankfurt
Кёльн = Köln, Cologne
Дрезден = Dresden
Лейпциг = Leipzig
Потсдам = Potsdam
Штутгарт = Stuttgart
Дюссельдорф = Düsseldorf, Dusseldorf
Нюрнберг = Nürnberg, Nuremberg
Париж = Paris
Ницца = Nice
Лион = Lyon
Марсель = Marseille
Бордо = Bordeaux
Страсбург = Strasbourg
Тулуза = Toulouse
Рим = Rome
Милан = Milan
Венеция = Venice
Флоренция = Florence
Неаполь = Naples
Турин = Turin
Болонья = Bologna
Верона = Verona
Пиза = Pisa
Генуя = Genoa
Палермо = Palermo
Бергамо = Bergamo
Римини = Rimini
Лондон = London
Эдинбург = Edinburgh
Глазго = Glasgow
Манчестер = Manchester
Ливерпуль = Liverpool
Оксфорд = Oxford
Кембридж = Cambridge
Дублин = Dublin
Нью-Йорк = New York City, New York
Лос-Анджелес = Los Angeles
Сан-Франциско = San Francisco
Чикаго = Chicago
Майами = Miami
Лас-Вегас = Las Vegas
Вашингтон = Washington
Бостон = Boston
Сиэтл = Seattle
Гонолулу = Honolulu
Орландо = Orlando
Филадельфия = Philadelphia
Хьюстон = Houston
Даллас = Dallas
Атланта = Atlanta
Новый Орлеан = New Orleans
Торонто = Toronto
Ванкувер = Vancouver
Монреаль = Montreal, Montréal
Барселона = Barcelona
Мадрид = Madrid
Севилья = Sevilla, Seville
Валенсия = Valencia
Малага = Málaga, Malaga
Гранада = Granada
Пальма = Palma
Бильбао = Bilbao
Ибица = Ibiza
Прага = Prague
Брно = Brno
Вена = Vienna
Зальцбург = Salzburg
Инсбрук = Innsbruck
Будапешт = Budapest
Братислава = Bratislava
Любляна = Ljubljana
Загреб = Zagreb
Сплит = Split
Дубровник = Dubrovnik
Белград = Belgrade
Нови-Сад = Novi Sad
Подгорица = Podgorica
Будва = Budva
Котор = Kotor
Тирана = Tirana
Скопье = Skopje
София = Sofia
Варна = Varna
Бургас = Burgas
Пловдив = Plovdiv
Бухарест = Bucharest
Клуж-Напока = Cluj-Napoca
Кишинёв = Chisinau
Афины = Athens
Салоники = Thessaloníki, Thessaloniki
Ираклион = Heraklion
Родос = Rhodes
Ларнака = Larnaca
Лимасол = Limassol
Валлетта = Valletta
Амстердам = Amsterdam
Роттердам = Rotterdam
Гаага = The Hague, Den Haag
Брюссель = Brussels
Антверпен = Antwerpen, Antwerp
Брюгге = Brugge, Bruges
Копенгаген = Copenhagen
Стокгольм = Stockholm
Гётеборг = Gothenburg
Осло = Oslo
Берген = Bergen
Хельсинки = Helsinki
Таллин = Tallinn
Тарту = Tartu
Рига = Riga
Вильнюс = Vilnius
Каунас = Kaunas
Рейкьявик = Reykjavík, Reykjavik
Цюрих = Zürich, Zurich
Женева = Geneva
Базель = Basel
Берн = Bern
Лозанна = Lausanne
Москва = Moscow
Санкт-Петербург, Петербург, Питер = Saint Petersburg, St. Petersburg
Казань = Kazan
Сочи = Sochi
Калининград = Kaliningrad
Новосибирск = Novosibirsk
Екатеринбург = Yekaterinburg
Челябинск = Chelyabinsk
Саратов = Saratov
Тюмень = Tyumen
Тольятти = Tolyatti
Ижевск = Izhevsk
Барнаул = Barnaul
Ульяновск = Ulyanovsk
Оренбург = Orenburg
Кемерово = Kemerovo
Новокузнецк = Novokuznetsk
Рязань = Ryazan’
Астрахань = Astrakhan
Пенза = Penza
Набережные Челны = Naberezhnyye Chelny
Липецк = Lipetsk
Киров* = Kirov
Чебоксары = Cheboksary
Курск = Kursk
Ставрополь = Stavropol
Брянск = Bryansk
Магнитогорск = Magnitogorsk
Иваново = Ivanovo
Нижний Тагил = Nizhny Tagil
Улан-Удэ = Ulan-Ude
Чита* = Chita
Белгород = Belgorod
Смоленск = Smolensk
Волжский* = Volzhsky
Саранск = Saransk
Череповец = Cherepovets
Вологда = Vologda
Курган* = Kurgan
Владикавказ = Vladikavkaz
Орёл* = Orël
Сургут = Surgut
Грозный* = Grozny
Тамбов = Tambov
Таганрог = Taganrog
Кострома = Kostroma
Комсомольск-на-Амуре = Komsomolsk-on-Amur
Йошкар-Ола = Yoshkar-Ola
Стерлитамак = Sterlitamak
Братск = Bratsk
Орск = Orsk
Сыктывкар = Syktyvkar
Нижневартовск = Nizhnevartovsk
Ангарск = Angarsk
Новороссийск = Novorossiysk
Химки = Khimki
Нальчик = Nalchik
Якутск = Yakutsk
Нижнекамск = Nizhnekamsk
Дзержинск = Dzerzhinsk
Старый Оскол = Staryy Oskol
Благовещенск = Blagoveshchensk
Шахты* = Shakhty
Балашиха = Balashikha
Подольск = Podolsk
Мытищи = Mytishchi
Королёв* = Korolev
Люберцы = Lyubertsy
Керчь = Kerch
Феодосия = Feodosiya
Евпатория = Yevpatoriya
Туапсе = Tuapse
Адлер = Adler
Ессентуки = Yessentuki
Рыбинск = Rybinsk
Абакан = Abakan
Норильск = Norilsk
Южно-Сахалинск = Yuzhno-Sakhalinsk
Петропавловск-Камчатский = Petropavlovsk-Kamchatsky
Находка* = Nakhodka
Бийск = Biysk
Донецк = Donetsk
Запорожье = Zaporizhzhya
Кривой Рог = Kryvyy Rih
Николаев* = Mykolayiv
Винница = Vinnytsya
Луганск = Luhansk
Чернигов = Chernihiv
Полтава = Poltava
Хмельницкий* = Khmelnytskyi
Черкассы = Cherkasy
Черновцы = Chernivtsi
Житомир = Zhytomyr
Сумы* = Sumy
Ровно* = Rivne
Горловка = Horlivka
Ивано-Франковск = Ivano-Frankivsk
Мариуполь = Mariupol
Ужгород = Uzhhorod
Луцк = Lutsk
Тернополь = Ternopil
Херсон = Kherson
Кропивницкий* = Kropyvnytskyi
Могилёв = Mahilyow
Бобруйск = Bobruysk
Барановичи = Baranovichi
Пинск = Pinsk
Актобе = Aktobe
Караганда = Karagandy
Тараз = Taraz
Кызылорда = Kyzylorda
Павлодар = Pavlodar
Усть-Каменогорск = Ust-Kamenogorsk
Семей* = Semey
Атырау = Atyrau
Туркестан = Turkistan
Костанай = Kostanay
Петропавловск = Petropavl
Рустави = Rustavi
Сухуми = Sokhumi
Гори* = Gori
Поти* = Poti
Зугдиди = Zugdidi
Кобулети = Kobuleti
Телави = Telavi
Дилижан = Dilijan
Севан = Sevan
Ванадзор = Vanadzor
Андижан = Andijon
Наманган = Namangan
Нукус = Nukus
Тирасполь = Tiraspol
Бельцы = Bălţi
Бендеры = Bender
Сумгаит = Sumgayit
Кентрон = Kentron
Новый Уренгой = Novyy Urengoy
Нижний Новгород = Nizhniy Novgorod, Nizhny Novgorod
Великий Новгород = Velikiy Novgorod, Veliky Novgorod
Владивосток = Vladivostok
Красноярск = Krasnoyarsk
Иркутск = Irkutsk
Мурманск = Murmansk
Архангельск = Arkhangel’sk, Arkhangelsk
Ярославль = Yaroslavl
Самара = Samara
Краснодар = Krasnodar
Ростов-на-Дону = Rostov-on-Don
Волгоград = Volgograd
Уфа = Ufa
Пермь = Perm
Омск = Omsk
Томск = Tomsk
Хабаровск = Khabarovsk
Воронеж = Voronezh
Псков = Pskov
Суздаль = Suzdal
Тула = Tula
Калуга = Kaluga
Тверь = Tver
Петрозаводск = Petrozavodsk
Анапа = Anapa
Геленджик = Gelendzhik
Кисловодск = Kislovodsk
Пятигорск = Pyatigorsk
Махачкала = Makhachkala
Дербент = Derbent
Ялта = Yalta
Севастополь = Sevastopol
Симферополь = Simferopol
Киев = Kyiv, Kiev
Львов = Lviv
Одесса = Odesa, Odessa
Харьков = Kharkiv
Днепр = Dnipro
Минск = Minsk
Брест = Brest
Гродно = Hrodna, Grodno
Гомель = Homyel', Gomel
Витебск = Vitebsk
Тбилиси = Tbilisi
Батуми = Batumi
Кутаиси = Kutaisi
Ереван = Yerevan
Гюмри = Gyumri
Баку = Baku
Гянджа = Ganja
Алматы, Алма-Ата = Almaty
Астана, Нур-Султан = Astana
Шымкент = Shymkent
Ташкент = Tashkent
Самарканд = Samarkand
Бухара = Bukhara
Хива = Xiva, Khiva
Бишкек = Bishkek
Ош = Osh
Душанбе = Dushanbe
Ашхабад = Ashgabat
Улан-Батор = Ulan Bator, Ulaanbaatar
Дубай = Dubai
Абу-Даби = Abu Dhabi
Доха = Doha
Маскат = Muscat
Эр-Рияд, Рияд = Riyadh
Тегеран = Tehran
Каир = Cairo
Хургада = Hurghada
Шарм-эль-Шейх = Sharm el-Sheikh
Марракеш = Marrakesh
Касабланка = Casablanca
Иерусалим = Jerusalem
Тель-Авив = Tel Aviv
Хайфа = Haifa
Эйлат = Eilat
Амман = Amman
Бейрут = Beirut
Дели, Нью-Дели = Delhi, New Delhi
Мумбаи, Бомбей = Mumbai
Катманду = Kathmandu
Коломбо = Colombo
Мале = Male
Бангкок = Bangkok
Пхукет = Phuket
Паттайя = Pattaya
Чиангмай = Chiang Mai
Ханой = Hanoi
Хошимин = Ho Chi Minh City
Нячанг = Nha Trang
Пномпень = Phnom Penh
Куала-Лумпур = Kuala Lumpur
Джакарта = Jakarta
Бали, Денпасар = Bali, Denpasar
Манила = Manila
Сеул = Seoul
Пусан = Busan
Пекин = Beijing
Шанхай = Shanghai
Гуанчжоу = Guangzhou
Шэньчжэнь = Shenzhen
Тайбэй = Taipei
Мехико = Mexico City
Канкун = Cancún, Cancun
Гавана = Havana
Рио-де-Жанейро = Rio de Janeiro
Сан-Паулу = São Paulo, Sao Paulo
Буэнос-Айрес = Buenos Aires
Лима = Lima
Богота = Bogotá, Bogota
Сантьяго = Santiago
Сидней = Sydney
Мельбурн = Melbourne
Окленд = Auckland
Кейптаун = Cape Town
Найроби = Nairobi
Занзибар = Zanzibar
`;

export const PLACES = table(PLACES_TEXT);

/** Other names of a town, as people write it: the town list's name first (words.py: TOWN_NAMES_TEXT). The Russian ones are above. */
export const TOWN_NAMES_TEXT = `
Köln = Cologne, Koeln
Munich = München, Muenchen
Nuremberg = Nürnberg
Hannover = Hanover
Düsseldorf = Duesseldorf
Frankfurt am Main = Frankfurt
Vienna = Wien
Zürich = Zuerich
Geneva = Genève, Genf
Bern = Berne
Basel = Basle, Bâle
Luzern = Lucerne
Prague = Praha
Warsaw = Warszawa
Kraków = Cracow
Gdańsk = Danzig
Rome = Roma
Florence = Firenze
Venice = Venezia
Milan = Milano
Naples = Napoli
Turin = Torino
Genoa = Genova
Lisbon = Lisboa
Porto = Oporto
Sevilla = Seville
Zaragoza = Saragossa
Marseille = Marseilles
Lyon = Lyons
Dunkirk = Dunkerque
Brussels = Bruxelles, Brussel
Antwerp = Antwerpen, Anvers
Brugge = Bruges
Gent = Ghent
The Hague = Den Haag, Hague
Copenhagen = København
Gothenburg = Göteborg
Athens = Athina, Αθήνα
Thessaloníki = Salonica, Salonika
Irákleion = Heraklion, Iraklio
Belgrade = Beograd, Београд
Bucharest = București
Moscow = Moskva, Мск
Saint Petersburg = Sankt-Peterburg, Leningrad, Petrograd, СПб, Ленинград, Петроград
Yekaterinburg = Ekaterinburg, Екб
Nizhniy Novgorod = Nizhni Novgorod
Kyiv = Kiev, Київ
Lviv = Lvov, Львів
Odesa = Odessa, Одеса
Kharkiv = Kharkov, Харків
Dnipro = Dnepr, Дніпро
Astana = Nur-Sultan
Istanbul = Constantinople
Marrakesh = Marrakech
Tangier = Tanger
Mumbai = Bombay
Kolkata = Calcutta
Chennai = Madras
Bengaluru = Bangalore
Yangon = Rangoon
Beijing = Peking
Ho Chi Minh City = Saigon
Busan = Pusan
New York City = New York, NYC, Нью Йорк
Los Angeles = LA
San Francisco = SF
Washington = Washington DC, Washington D.C.
`;

/** A town's name to compare by: no case, accents, dots or hyphens, and "Saint", "St." and "St" as one. */
export const townKey = (name: string): string =>
  plain(fold(name)).replace(/[.'’]/gu, '').replace(/[-‐–]/gu, ' ').replace(/\s+/gu, ' ').trim().replace(/^(?:saint|sankt|sint) /u, 'st ').replace(/^(?:the|город|г) /u, '');

let towns: Map<string, Set<string>> | null = null;
/** Every name that means the same town, its own among them: "Питер" is Saint Petersburg, "Cologne" is Köln. */
function sameTowns(key: string): Set<string> {
  if (!towns) {
    towns = new Map();
    for (const [left, right] of [...PLACES, ...table(TOWN_NAMES_TEXT)]) {
      const names = [...left, ...right].map((name) => townKey(name.replace(/\*$/, '')));
      const all = new Set(names.flatMap((name) => [name, ...(towns?.get(name) ?? [])]));
      for (const name of all) towns.set(name, all);
    }
  }
  return towns.get(key) ?? new Set([key]);
}

let spellings: Map<string, string[]> | null = null; // by townKey, read once: a life has hundreds of places to look up
/** The other names of a town, as they are written: where a town is can be looked up by any of them. */
export const townSpellings = (typed: string): string[] => {
  if (!spellings) {
    spellings = new Map();
    for (const [left, right] of [...PLACES, ...table(TOWN_NAMES_TEXT)]) {
      const names = [...left, ...right].map((name) => name.replace(/\*$/, ''));
      for (const key of new Set(names.map(townKey))) spellings.set(key, [...(spellings.get(key) ?? []), ...names]);
    }
  }
  return (spellings.get(townKey(typed)) ?? []).filter((name) => name !== typed);
};

/** The one of `known` that a town I typed is, however I spelled it: "krakow" is Kraków, "Munich, Germany" is Munich. */
export function townAmong(typed: string, known: Iterable<string>): string | undefined {
  const names = [...known];
  if (names.includes(typed)) return typed;
  for (const said of new Set([typed, typed.split(',')[0]])) {
    const key = townKey(said);
    if (!key) continue;
    const same = sameTowns(key);
    const found = names.find((name) => townKey(name) === key) ?? (same.size > 1 ? names.find((name) => same.has(townKey(name))) : undefined);
    if (found) return found;
  }
  return undefined;
}

/** The Russian form of a noun for a number: plural(1, "день", "дня", "дней") is "день", 3 is "дня", 5 and 11 are "дней". */
export function plural(n: number, one: string, few: string, many: string): string {
  if ([11, 12, 13, 14].includes(n % 100)) return many;
  return n % 10 === 1 ? one : [2, 3, 4].includes(n % 10) ? few : many;
}

/** A number as a Russian text writes it, with a space between thousands: 1240 → "1 240". */
export const thousandsRu = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ---------- times and dates in Russian ----------

export const MONTHS = 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'.split(' ');
export const OF_MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
export const IN_MONTHS = 'январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре'.split(' ');
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "A", "A и B", "A, B и C". */
export const inWords = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`);

/** The first month of a time that is only "before 2023": earlier than anything I have (words.py: BEGINNING). */
export const BEGINNING = 1900 * 12;

/** A time with no beginning, up to its last month (words.py: up_to): "до 2023 года", "до мая 2023 года". */
function upTo(last: number): string {
  const [year, month] = [Math.floor((last + 1) / 12), (last + 1) % 12];
  return month ? `до ${OF_MONTHS[month]} ${year} года` : `до ${year} года`;
}

/** A time as months counted from year 0 (first and last), said on its own (words.py: time_label): "2025 год",
 * "2024–2026 годы", "декабрь 2025", "июнь–август 2026", "декабрь 2025 – февраль 2026", "до 2023 года". */
export function timeLabel(first: number, last: number): string {
  if (first === BEGINNING) return upTo(last);
  const [a, m, b, n] = [Math.floor(first / 12), first % 12, Math.floor(last / 12), last % 12];
  if (m === 0 && n === 11) return a === b ? `${a} год` : `${a}–${b} годы`;
  if (first === last) return `${MONTHS[m]} ${a}`;
  if (a === b) return `${MONTHS[m]}–${MONTHS[n]} ${a}`;
  return `${MONTHS[m]} ${a} – ${MONTHS[n]} ${b}`;
}

/** The same time in a sentence (words.py: during): "в 2025 году", "в 2024–2026 годах", "в декабре 2025", "с июня по
 * август 2026", "с декабря 2025 по февраль 2026". */
export function during(first: number, last: number): string {
  if (first === BEGINNING) return upTo(last);
  const [a, m, b, n] = [Math.floor(first / 12), first % 12, Math.floor(last / 12), last % 12];
  if (m === 0 && n === 11) return a === b ? `в ${a} году` : `в ${a}–${b} годах`;
  if (first === last) return `в ${IN_MONTHS[m]} ${a}`;
  if (a === b) return `с ${OF_MONTHS[m]} по ${MONTHS[n]} ${a}`;
  return `с ${OF_MONTHS[m]} ${a} по ${MONTHS[n]} ${b}`;
}

/** A month counted from year 0, said on its own: "апрель 2025". */
export const monthLabel = (n: number) => `${MONTHS[n % 12]} ${Math.floor(n / 12)}`;

const DAY = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})(?:, (\d{4}))?$/u;

/** A date as the records write it, in Russian (words.py: date): "Mar 14, 2019" → "14 марта 2019", "Mar 2019" → "март
 * 2019", and a span of a trip: "Apr 5–18, 2025" → "5–18 апреля 2025", "Aug 28 – Sep 3, 2021" → "28 августа – 3 сентября 2021". */
export function date(text: string): string {
  let found = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/u.exec(text);
  if (found) return `${MONTHS[SHORT.indexOf(found[1])]} ${found[2]}`;
  found = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})–(\d{1,2}), (\d{4})$/u.exec(text);
  if (found) return `${found[2]}–${found[3]} ${OF_MONTHS[SHORT.indexOf(found[1])]} ${found[4]}`;
  const parts = text.split(' – ');
  if (parts.length === 2) {
    // "Aug 28 – Sep 3, 2021": the year is said once, at the end
    const [first, last] = [DAY.exec(parts[0]), DAY.exec(parts[1])];
    if (first && last) return `${first[2]} ${OF_MONTHS[SHORT.indexOf(first[1])]}${first[3] ? ` ${first[3]}` : ''} – ${date(parts[1])}`;
  }
  found = DAY.exec(text);
  if (found && found[3]) return `${found[2]} ${OF_MONTHS[SHORT.indexOf(found[1])]} ${found[3]}`;
  return text;
}

// ---------- people found by name ----------

/** The other names a word may stand for in the short-name table: a short name's full ones ("аня" → "Анна") and a
 * Russian full name's short ones ("анна" → "Аня", "Анюта", "Анечка"), compared by stem so every case form counts. */
export function otherNames(given: string): string[] {
  const word = fold(given);
  // the table is worked out once, by its words: a long life compares thousands of words with it for one question
  nameTable ??= NAMES.map(([shorts, fulls]) => [shorts, fulls].map((names) => names.map((name) => name.replace(/\*$/, ''))));
  if (!nameRows) {
    nameRows = new Map();
    for (const [row, sides] of nameTable.entries()) for (const [side, names] of sides.entries()) for (const name of names) {
      const folded = fold(name);
      const cyrillic = isCyrillic(folded);
      if (side && !cyrillic) continue; // of the full names only the Russian ones lead back to the short ones
      // a Russian word is compared with a Russian name in any case it stands in
      const key = cyrillic ? `ru ${stemRu(folded)}` : folded;
      nameRows.set(key, (nameRows.get(key) ?? new Set()).add(row * 2 + side));
      rowsBegin.add((cyrillic ? key.slice(3) : key).slice(0, 2));
    }
  }
  if (!rowsBegin.has(word.slice(0, 2)) && !rowsBegin.has(word.slice(0, 1))) return []; // most words: none of these names begins so
  const rows = nameRows.get(isCyrillic(word) ? `ru ${stemRu(word)}` : word);
  return rows ? [...rows].sort((a, b) => a - b).flatMap((at) => nameTable![at >> 1][1 - (at & 1)]) : [];
}
let nameTable: string[][][] | null = null;
let nameRows: Map<string, Set<number>> | null = null;
const rowsBegin = new Set<string>();

/** A name in loose Latin letters, for finding part of it typed in either alphabet: "Лео Харт" → "leo hart". */
const looseLatin = (text: string) => {
  const word = fold(text);
  return loose(isCyrillic(word) ? latin(word.replace(/э/g, 'е')) : plain(word));
};

/** Whether a person's name has a word someone typed to find them: any part of it ("ha" finds "Leo Hart"), in either
 * alphabet ("Ле" and "Лео" find "Leo Hart"), with ё read as е, or by a short or full name ("Аня" finds "Anna Berg",
 * "Даниэль" finds "Daniel Ross"). */
export function nameHas(name: string, typed: string): boolean {
  return nameHasTyped(name, typedName(typed));
}

/** A name with everything it is compared by, worked out once: People search runs on every letter typed, over a
 * thousand people, and working these out again each time took a phone half a second a letter. */
type NameForms = { lower: string; folded: string; loose: string; parts: { folded: string; cyrillic: boolean; keys: NameKeys }[] };
const nameForms = new Map<string, NameForms>();
function formsOf(name: string): NameForms {
  let forms = nameForms.get(name);
  if (!forms) {
    forms = {
      lower: name.toLocaleLowerCase(),
      folded: fold(name),
      loose: looseLatin(name),
      parts: (name.match(/[\p{L}\p{N}]+/gu) ?? []).map((part) => ({ folded: fold(part), cyrillic: isCyrillic(part), keys: nameKeys(part) })),
    };
    nameForms.set(name, forms);
  }
  return forms;
}

/** A typed word with what it is compared by, and the names it can stand for, worked out once for a whole list. */
export type TypedName = { word: string; folded: string; asked: { loose: string; folded: string; cyrillic: boolean; keys: NameKeys }[] };
export function typedName(typed: string): TypedName {
  const word = typed.toLocaleLowerCase();
  return {
    word,
    folded: fold(word),
    asked: [word, ...otherNames(word)].map((one) => ({ loose: looseLatin(one), folded: fold(one), cyrillic: isCyrillic(one), keys: nameKeys(one) })),
  };
}

/** The first consonant of a word as nameKeys writes it, "" when it has none, null when its letters aren't of the two alphabets. */
function firstConsonant(word: string): string | null {
  const found = /^[aeiouyjаеёиоуыэюяйьъ]*(?:([bcdfghklmnpqrstvwxzбвгджзклмнпрстфхцчшщ][a-zа-яё]?)|$)/.exec(word.toLowerCase());
  if (!found) return null;
  if (!found[1]) return '';
  let its = CONSONANTS.get(found[1]);
  if (its === undefined) CONSONANTS.set(found[1], (its = loose(isCyrillic(found[1]) ? latin(found[1]) : found[1])[0]));
  return its;
}
const CONSONANTS = new Map<string, string>();
/** Whether a name in one alphabet can be a word in the other at all: a quick look before nameHasTyped, which takes a phone long for each of
 * ten thousand words. They begin with the same consonant, or the word is a short name of another one. */
export function mayBeSame(name: string, word: string): boolean {
  let its = NAMES_BEGIN.get(name);
  if (!its) {
    if (NAMES_BEGIN.size > 5000) NAMES_BEGIN.clear();
    NAMES_BEGIN.set(name, (its = [firstConsonant(name), isCyrillic(name) ? null : firstConsonant(cyrillic(fold(name)))]));
  }
  const begins = firstConsonant(word);
  return its[0] === null || begins === null || its[0] === begins || its[1] === begins || otherNames(word).length > 0;
}
/** A name's own first consonant, and the one it has when it is written in Russian: "Jane" is «Джейн». */
const NAMES_BEGIN = new Map<string, [string | null, string | null]>();

/** nameHas for a typed word made ready with typedName: the same answer, without the work done again for every name. */
export function nameHasTyped(name: string, typed: TypedName): boolean {
  const forms = formsOf(name);
  if (forms.lower.includes(typed.word) || forms.folded.includes(typed.folded)) return true;
  for (const asked of typed.asked) {
    if (forms.loose.includes(asked.loose)) return true;
    for (const part of forms.parts) {
      if (asked.cyrillic !== part.cyrillic ? keysMatch(asked.keys, part.keys) : asked.folded === part.folded) return true;
    }
  }
  return false;
}

// ---------- what Ask says in Russian ----------

/** A time after "за" ("nothing for"), with the year said as a year (words.py: for_time): "за 2025 год", "за 2024–2026
 * годы", "за декабрь 2025 года", "за июнь–август 2026 года", "за декабрь 2025 – февраль 2026 года". */
export function forTime(first: number, last: number): string {
  if (first === BEGINNING) return upTo(last);
  const [a, m, b, n] = [Math.floor(first / 12), first % 12, Math.floor(last / 12), last % 12];
  if (m === 0 && n === 11) return a === b ? `за ${a} год` : `за ${a}–${b} годы`;
  if (first === last) return `за ${MONTHS[m]} ${a} года`;
  if (a === b) return `за ${MONTHS[m]}–${MONTHS[n]} ${a} года`;
  return `за ${MONTHS[m]} ${a} – ${MONTHS[n]} ${b} года`;
}

/** A month in a sentence, with its year said as a year: "в августе 2025 года". */
export const inMonth = (n: number) => `в ${IN_MONTHS[n % 12]} ${Math.floor(n / 12)} года`;

/** A time on its own, with the year said as a year: "июнь–август 2025 года", "декабрь 2024 года", "2023 год". */
export function spanLabel(first: number, last: number): string {
  const said = timeLabel(first, last);
  return /(?:год|годы|года)$/u.test(said) ? said : `${said} года`;
}

/** A day "YYYY-MM-DD" in words: "12 декабря 2026 года". */
export const dayLabel = (day: string) => `${Number(day.slice(8, 10))} ${OF_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)} года`;

/** A few everyday Russian words and the English words a life written in English says them with (words.py:
 * MEANINGS_RU), so a Russian question finds an English note: «познакомилась с Лео» finds "Met Leo", «кот» finds "Adopted
 * Pixel the cat". A verb by the start of its forms; a noun by its forms, since «кот» starts «который». */
const MEANINGS_RU: [string[], Set<string>, string[]][] = [
  [['познаком'], new Set(), ['meet', 'met']],
  [['переех', 'переезж', 'переезд'], new Set(), ['move', 'moved']],
  [['обещ', 'пообещ'], new Set(), ['promise', 'promised']],
  [[], new Set(['кот', 'кота', 'коту', 'котом', 'коте', 'коты', 'котов', 'кошка', 'кошки', 'кошку', 'кошкой', 'кошке', 'котенок', 'котенка', 'котика', 'котик']), ['cat', 'kitten']],
  [[], new Set(['собака', 'собаки', 'собаку', 'собакой', 'собаке', 'пес', 'пса', 'щенок', 'щенка']), ['dog', 'puppy']],
];

/** The English words a casefolded Russian word is said with (words.py: meanings): «познакомилась» → meet, met. */
export function meanings(word: string): string[] {
  const folded = fold(word);
  for (const [starts, forms, english] of MEANINGS_RU) if (forms.has(folded) || starts.some((start) => folded.startsWith(start))) return english;
  return [];
}

/** The family words of the short-name table in English, and in Russian in each case a sentence needs: who
 * (nominative), of whom (genitive: "у мамы"), with whom (instrumental: "с мамой"). */
export const FAMILY_RU = new Map<string, [string, string, string]>([
  ['mom', ['мама', 'мамы', 'мамой']],
  ['dad', ['папа', 'папы', 'папой']],
  ['grandma', ['бабушка', 'бабушки', 'бабушкой']],
  ['grandpa', ['дедушка', 'дедушки', 'дедушкой']],
  ['sister', ['сестра', 'сестры', 'сестрой']],
  ['brother', ['брат', 'брата', 'братом']],
]);

/** A family word's Russian forms, by its English name or its Russian one («Мама»). */
const familyRu = (name: string) => FAMILY_RU.get(name.toLowerCase()) ?? [...FAMILY_RU.values()].find((forms) => forms[0] === name.toLowerCase());

/** Whether a word is a family word, in English or Russian: "mom", «бабушка» (words.py: is_family). */
export const isFamily = (word: string): boolean => familyRu(word) !== undefined;

/** A person's name inside a Russian sentence (words.py: person_ru): a family word in Russian, in its case (0 who, 1 of
 * whom, 2 with whom), and any other name as it is written. */
export function personRu(name: string, kase: 0 | 1 | 2 = 0): string {
  const forms = familyRu(name);
  return forms && (kase || !CYRILLIC.test(name)) ? forms[kase] : name;
}

/** Whether a name can stand in any case of a Russian sentence (words.py: declines): a family word, whose cases are
 * known, or a name in Latin letters, which has none. «Игорь Петров» can't, so the sentence is turned to need no case. */
export const declines = (name: string) => Boolean(familyRu(name)) || !CYRILLIC.test(name);
/** Whose birthday isn't in my data: «Дня рождения Leo нет в моих данных.», «Катя: дня рождения нет в моих данных.». */
export const noBirthday = (name: string) => (declines(name) ? `Дня рождения ${personRu(name, 1)} нет в моих данных.` : `${name}: дня рождения нет в моих данных.`);

/** An English place name, lowercased → its Russian name: "tokyo" → "Токио". */
const RUSSIAN_PLACE = (() => {
  const out = new Map<string, string>();
  for (const [russian, english] of PLACES) {
    for (const name of english) if (!out.has(name.toLowerCase())) out.set(name.toLowerCase(), russian[0].replace(/\*$/, ''));
  }
  return out;
})();

/** A place inside a Russian sentence: its Russian name when the place table has it, else as the records write it. */
export const placeRu = (name: string) => RUSSIAN_PLACE.get(name.toLowerCase()) ?? name;

/** "in" the places that don't follow the rules of placeIn (words.py: PLACES_IN_TEXT): islands take «на», «Израиль» and
 * «Базель» are masculine, «Афины» are many. */
const PLACES_IN_TEXT = `
Чебоксары: в Чебоксарах; Ставрополь: в Ставрополе; Комсомольск-на-Амуре: в Комсомольске-на-Амуре; Шахты: в Шахтах; Ессентуки: в Ессентуках
Петропавловск-Камчатский: в Петропавловске-Камчатском; Кривой Рог: в Кривом Роге; Мариуполь: в Мариуполе; Тернополь: в Тернополе; Барановичи: в Барановичах
Тирасполь: в Тирасполе; Бельцы: в Бельцах; Бендеры: в Бендерах
Багамы: на Багамах; Барбадос: на Барбадосе; Бермуды: на Бермудах; Кипр: на Кипре; Куба: на Кубе; Мальта: на Мальте; Мадагаскар: на Мадагаскаре
Мальдивы: на Мальдивах; Маврикий: на Маврикии; Сейшелы: на Сейшелах; Филиппины: на Филиппинах; Тайвань: на Тайване; Ямайка: на Ямайке; Гаити: на Гаити
Фиджи: на Фиджи; Бали: на Бали; Шри-Ланка: на Шри-Ланке; Кюрасао: на Кюрасао; Аруба: на Арубе; Гренада: на Гренаде; Самоа: на Самоа; Палау: на Палау
Коморы: на Коморах; Тувалу: на Тувалу; Вануату: на Вануату; Кирибати: на Кирибати; Науру: на Науру; Тонга: на Тонга; Доминика: на Доминике; Гуам: на Гуаме
Сент-Люсия: на Сент-Люсии; Маршалловы Острова: на Маршалловых Островах; Соломоновы Острова: на Соломоновых Островах; Фарерские острова: на Фарерских островах
Каймановы острова: на Каймановых островах; Крит: на Крите; Родос: на Родосе; Тенерифе: на Тенерифе; Мадейра: на Мадейре; Сицилия: на Сицилии; Сардиния: на Сардинии
Корсика: на Корсике; Пхукет: на Пхукете; Ибица: на Ибице; Майорка: на Майорке; Камчатка: на Камчатке; Сахалин: на Сахалине; Кавказ: на Кавказе
Израиль: в Израиле; Базель: в Базеле; Брюссель: в Брюсселе; Ливерпуль: в Ливерпуле; Марсель: в Марселе; Неаполь: в Неаполе; Монреаль: в Монреале
Ярославль: в Ярославле; Суздаль: в Суздале; Севастополь: в Севастополе; Симферополь: в Симферополе; Гомель: в Гомеле; Шэньчжэнь: в Шэньчжэне; Пномпень: в Пномпене
Нидерланды: в Нидерландах; Афины: в Афинах; Салоники: в Салониках; Канны: в Каннах; Черновцы: в Черновцах; Сумы: в Сумах; Львов: во Львове
Антигуа и Барбуда: на Антигуа и Барбуде; Босния и Герцеговина: в Боснии и Герцеговине; Тринидад и Тобаго: на Тринидаде и Тобаго; Сан-Томе и Принсипи: на Сан-Томе и Принсипи
Сент-Винсент и Гренадины: на Сент-Винсенте и Гренадинах; Сент-Китс и Невис: на Сент-Китсе и Невисе; Гвинея-Бисау: в Гвинее-Бисау
Мартиника: на Мартинике; Гваделупа: на Гваделупе; Реюньон: на Реюньоне; Шпицберген: на Шпицбергене; Занзибар: на Занзибаре
Химки: в Химках; Мытищи: в Мытищах; Люберцы: в Люберцах; Черкассы: в Черкассах; Орёл: в Орле; Орел: в Орле; Елец: в Ельце
Папуа Новая Гвинея: в Папуа Новой Гвинее; Никарагуа: в Никарагуа; Аланья: в Аланье; Ростов-на-Дону: в Ростове-на-Дону; Набережные Челны: в Набережных Челнах
`;
const PLACES_IN = new Map(PLACES_IN_TEXT.split(/[;\n]/).filter((one) => one.trim()).map((one) => one.trim().split(': ') as [string, string]));

/** One word of a place's name as it stands after "in": «Нижний» → «Нижнем», «Аравия» → «Аравии», «Йорк» → «Йорке». */
function wordIn(word: string): string {
  if (word === word.toUpperCase()) return word; // США, ЮАР
  if (/(?:[шжчщ]|н)ий$/u.test(word)) return `${word.slice(0, -2)}ем`;
  if (/[кгх]ий$|ый$/u.test(word)) return `${word.slice(0, -2)}ом`;
  if (word.endsWith('ая')) return `${word.slice(0, -2)}ой`;
  if (/[ыи]е$/u.test(word)) return `${word.slice(0, -1)}х`;
  if (/(?:ия|ь)$/u.test(word)) return `${word.slice(0, -1)}и`;
  if (/[аяй]$/u.test(word)) return `${word.slice(0, -1)}е`;
  if (word.endsWith('ец')) return `${word.slice(0, -2)}це`;
  return VOWELS.has(word[word.length - 1].toLowerCase()) ? word : `${word}е`; // Токио, Сочи: the same in every case
}

/** "in" a place in Russian (words.py: place_in): "Japan" → "в Японии", "Lisbon" → "в Лиссабоне", "Tokyo" → "в Токио",
 * "France" → "во Франции", "Saint Petersburg" → "в Санкт-Петербурге", "Bali" → "на Бали"; null when the place table
 * doesn't have it and it isn't written in Russian. */
export function placeIn(name: string): string | null {
  const said = RUSSIAN_PLACE.get(name.toLowerCase()) ?? (/^[А-ЯЁ][а-яё]+(?:[ -][А-Яа-яЁё]+){0,2}$/u.test(name) ? name : null);
  if (!said) return null;
  const known = PLACES_IN.get(said);
  if (known) return known;
  let inside: string;
  if (said.includes(' ')) {
    const before = said.split(' ');
    const last = before.pop() as string;
    if (!before.every((word) => /(?:ая|[иы]й|[иы]е)$/u.test(word))) return null; // «Горки Ленинские»: which word changes, and how, isn't told by the ending
    const many = /[ыи]е$/u.test(before[before.length - 1]) && /[ыи]$/u.test(last); // «Великие Луки»
    inside = [...before.map(wordIn), many ? `${last.slice(0, -1)}ах` : wordIn(last)].join(' ');
  } else {
    const dash = said.lastIndexOf('-') + 1; // of «Нью-Йорк» only the end changes
    inside = said.slice(0, dash) + wordIn(said.slice(dash));
  }
  return `${/^[ВФ][^аеёиоуыэюя]/u.test(said) ? 'во' : 'в'} ${inside}`;
}

/** Common words of everyday questions (words.py: COMMON). A typo is read as another word only when it is none of these,
 * so "what was I doing" is never searched as "going". */
export const COMMON = new Set(
  `able about above after again against ago all almost alone along already also always among another answer any anyone
anything anywhere around ask asked asking away back bad bag be became because become been before began begin being
believe best better between big bit body book born both bought boy break bring brother brought build built busy but buy
call called came can car care case cat change changed changing child children city close come comes coming could
country couple course dad day days dead dear did die died different do does doing done door down dream drink drive
during each early eat end enough even evening ever every everyone everything eye face fact family far father feel
feeling feelings felt few find fine first food for found friend friends from front full fun game gave get gets getting
girl give given go goes going gone good got great group grow guess had half hand happen happened happy hard has have
having head hear heard heart help her here him his home hope hour hours house how idea important inside into its job
just keep kept kid kind knew know known last late later learn least leave left less let life like liked line little
live lived lives living long look looked looking lose lost lot love loved made make making man many may maybe me mean
meet men met might mind miss moment money month months more morning most mother move moved much music must name need
never new news next nice night nothing now number off often old once one only open other our out over own paid parent
part party pay people perhaps person place plan play point put quite rather read ready real really reason remember rest
right room run said same saw say school second see seem seen self send sent set she should show side since sister sit
small so some someone something sometimes song soon sorry start started stay still stop story such sure take taken
talk talked tell than thank that the their them then there these they thing things think this those though thought
through time times today together told too took town tried true try trying turn turned until upon us use used very
visit wait walk want wanted was watch water way week weeks well went were what when where whether which while who whole
whom whose why will wish with without woman word words work worked working world would write wrong year years yes
yesterday yet you young your
быть был была были было стал стала стали стало стать начала начал кончила кончил хуже лучше больше меньше раньше позже
сейчас теперь всегда никогда иногда часто редко много мало очень сколько почему зачем откуда куда тогда всего вообще
люди человек день дни ночь ночи неделя месяц время дом дома работа работе работу друг друга друзья подруга подруги мама
мамы папа папы бабушка дедушка жизнь жизни деньги любовь счастье настроение сон спать спала спал шаги шагов сообщения
фото фотографии поездка поездки отпуск лето летом зима зимой весна весной осень осенью рождения праздник новый новая
хорошо плохо нормально грустно весело спасибо пожалуйста скоро давно недавно вчера сегодня завтра здесь там дома дела дело делам делах`.split(/\s+/),
);

/** More everyday words, longer ones and Russian forms (words.py: ORDINARY): a word typed right is never read as a name or
 * a town one letter away ("alive" is not "Alice"), nor, in small letters, as a name in the other alphabet («где я рос» is
 * not about Ross). */
export const ORDINARY = new Set(
  `ела ел ели пила пил пили шла шел шёл шли вела вел вёл вели несла нес нёс мыла мыл мыли пела пел пели шила шил сыт сыта
bare bear broad canvas coast cookies crab cups dairy diary drawn easel flies glaze laps loaf loaves mugs pies pills pots sacred
shots signs slot split toys trail trial vases violin
accept accident admit adult advice afraid afternoon agree airport alive allow amazed amazing angry animal annoyed
anxious apart apartment apple argue argued arrive arrived aunt average awake aware awful awkward baked balance
basement bathroom beach beard beautiful bedroom begged behave belong bigger birth bitter black blame blamed blanket
blessed block blood board boring borrow bored bother bothered bottle bottom brave bread breakfast breath breathe
bridge bright broke broken brown brush burned buried calm camping cancel cancer candle candy careful caught cause
celebrate chair chance cheap cheated check cheer cheered cheese cherry choice choose chose church clean clear climb
climbed clock clothes cloud coffee college color comfort common complain cooked cooking corner correct count courage
cousin crazy cream cried cross crowd cruel crying cute dance danced dancing danger darling date dated dating death
decide decided deep dentist desk dinner dirty divorce divorced doctor double doubt dreamed dress drove drunk early
earned easier empty engaged enjoy enjoyed escape exam excited exciting expect expensive explain failed faith fallen
famous farther fault favor fear fight finally finish finished fired fixed floor flower follow foreign forget forgive
forgot forgotten forth fought freedom fresh fridge fruit funeral funny garden gentle gift given glass goal golden
grateful great greatest green grief grown guest guilty habit handle hated hating healed health healthy heavy helped
helping hidden holding honest honey horse hospital hotel huge hungry hurry hurts husband ignore illness injured
instead invite invited island jealous joined joke joked journey juice jumped kiss kissed kitchen kitten knees language
laugh laughed lawyer lazy learned lesson letter library light listen loan local lonely loud lovely lover lower lucky
lunch machine magic marriage married marry maybe meant medal medicine meeting memory mention message middle mirror
missed missing mistake model moving murder museum nearly neighbor nephew nervous news niece noise normal nurse offer office
opened option orange order owner paint painted panic paper pardon passed patient peace perfect permission phone photo
piano piece pilot planned plant plate played playing pleased pocket poem poems poetry police polite politics poor
popular possible power pray prayed prayer prefer pregnant present pretty price pride prize problem project promise
promised promoted proposed proud prove public pushed quick quiet quit quote rained raised reached reading reason
receive recipe refuse regret relax relaxed remind rented repair replied respect restaurant result return revenge
ridden river rough round rude ruined safety salary salad sauce saved saving scare scared science scream season secret
seemed seller selfish sense separate serious served seven shake shame share shared sheet shirt shocked shoes shopping
short shout shower shut sick silence silent silly simple singer single skiing sleepy slowly smart smell smile smiled
smoke smoked snake social softly solve soul speak special speech spend spent spoke spoken sport square staff stage
stairs stand stared state station stayed steal stole stolen stone store storm strange street strong studied studio
study stupid succeed suffer sugar summer super support surgery surprise surprised swear sweet swim swimming table
talent taste taught teach teacher tears telling terrible thank thick thirsty threw throw thunder ticket tight tired
tomorrow tonight tooth touch touched tough towel track train travel treat trouble truck truly trust trusted truth
twice ugly uncle understand university unless upset useful usual vegan video violin visa voice vote waited waiting
waking warm warned washed wasted wealth wear weather wedding weekend weight weird welcome wheel whether white wife
window winner winter wished wishes wonder wonderful wooden worry worried worse worst worth wound wrapped younger zero
bake bike bird boat bone cake camp card coat cold cook cope cost crew dark dish dull dust duty edge fail fair farm
fast fate fees file fill film fish flat foggy folk fork gain gate goat grey hall hate heal heat herb hero hide hill
hire hole host hunt idea jump kiss knee lake land lane lazy leaf lend line link lips list load lock loss mail mask
meal meat menu mess milk mine mood moon nail neck nose note oven pack page pain pair pale park past path pick pile
pink pipe poor pray prom race rain rainy rare rate rent rest rice rich ride ring rise risk road role roof rope rude
rule rush safe sail salt sand seat seed sell ship shoe shop sing sink size skin slip slow snap snow snowy sock soft
soup spot stay step suit sunny swim tail tall tank tape task taxi team tent test text tidy till tiny tone tool tour
tree trip tube twin type ugly used vast view visa vote wage wake wall warm warmth wash wave weak wild wind windy wine
wing wipe wise wood yard zone
able aching acting adding badly balls beer belt bench bill bowl brain brand burn burning button cable cash cell chat
cheek chest chin chip chips cite club coach coal code coin colon comb cone contract contracts cooler copy cord corn
couch cough crash crown curl curse curtain cycle damp debt deer desert design designed dive dizzy donor drawing drift
driver drop drum duck eager earth easy elbow enemy energy error essay event excuse exit expert extra fairy fever fiber
final finger flag flame flash float flood flour flute foam focus fool frame frost fuel gang garlic ghost giant glad
globe glue grain grape grass grave greeted greeting guard guitar hammer happiness hike hiking hockey honor humor idiot
illegal inner iron item jacket jeans judge juicy jungle junior label ladder lamp laptop laundry leader lean leather
lemon level limit liver lobby logic loose lorry manager manner march marker match mayor merry metal meter minor minute
mixed mobile monkey motor mouse mouth muscle myself nation native nature needle nerve network noisy noodle olive onion
opera outfit pants pasta patch pause peach pencil pending pepper period pillow pizza plain plane planet plastic port
pound powder print printed printer prison profit proof protest puppy purple purse quarter queen rabbit radio random
rapid rebel record relief religion report rescue resigned resort ribbon rifle roast robot rocket root rubber runner
russian sadness sample sandwich satisfied scale scan scarf scene score screen screw senior series session settled
shadow shape shark sharp shelf shell shift shore shoulder sight signal silver skate skill skirt slice slide slipper
slit soap soccer socks soil solid sound source space span spans spare speed spider spin spirit spoon spray spring
squad stale stamp star stars status steak steam steel stick stiff stool straight strain strap stream stress strike
string stroke stuff style subject sudden sunrise sunset supper surf surface surfing sweater sweep switch sword symbol
system target tasty teeth temple tennis tense theater theme thief thread throat thumb tiger timer tissue title toast
toilet tomato tongue topic total tower trade trash tribe trick trophy tunnel uniform union update valley value vein
victim village virus visitor vitamin volume wallet warning weapon weekly whale wheat whisper width wisdom witness wolf
wool worker workout wrist writer yellow yoga yogurt
банка банку боль будем будет будто буду вагон важно важный ванна ванной вдруг ведь вены верил верила верить верю
веселье весь ветер вещи вещь видно вино вкусно вкусный вместе вопросы восемь воскресенье впервые врачу вред всю всякий
вторник выбор выборы выпил выпила газета глупо гости груша давай даже данные данным данных девочка девушка девять
дерево десять длинный днем днём доброе доехать документ документы домой дорога дороги дорого достать душа если есть
ещё живем живет живу живём живёт забота заказ закат замуж запах звезда звезды звонить звонок звук здание здоровье
зеленый земля зеркало знакомый знать значит игра играть идея иначе искать история каждый какая какие какой карта
квартиру книга книги комнате конец конечно конца концерт кончилось которая которого которое которой которые который
кошку край красота краю круг купил купила купить куплю курс линию линия лист листья лошадь лучший май малыш мальчик
масло машину машины место метро минута минуты мир можешь молоко мороз мост моста музыка мысли мысль мясо начало начать
небо несколько никто ничего ноги ночевать ночью нравится обещал обещала обида облако обычно огонь одежда один одна
однажды около опять остров острова отдых отец отца память первое платье плохой повар поехать поздно пока помощь
понедельник понимаю понять пора порядок после посуда поток почта почти поэтому право предложение привет природа пришел
пришла проблема прогулка продукты просил просила прости простите просто прошлое птица пусть путь пятница пять работать
рабочий радость разговор разный рано рассказ рецепт решение руки рыба ряд рядом сама сами сахар свет свободен свободна
свой свою своя связь себе север сегодняшний секунда семь семьи семью семья сила сильно синий сказано сказка сказки
скорее слезы случай слышать смех смотреть снова собой совет совсем согласен согласна сосед соседи спина спокойно спорт
среда стакан стена стихи столица сторона страх суббота судьба суп счет сыр такси танец тарелка твит тело темно
терпение товар того только тоска трава труд туда туман ужасно уже улыбка умею устал устала уют фильм фрукты хватит
хозяин холод цвет цветы цена церковь часы человека честно четверг четыре число чувства чувство чудо школу шум шутка
экзамены эта эти этого этому этот яблоко язык
nana granny scar scars шрам шрамы ранить ранила тону тонуть утонуть
жив жива живы живой живая умер умерла умерли умереть смерть смерти похороны рос росла росли вырос выросла выросли
родом такой такая такое такие такого такую нужен нужна нужно нужны надо можно нельзя должна должен хочу хотела хотел
могу могла мог люблю любила любил любимый любимая любимое помню помнила помнил забыла забыл забыть забытое рада рад
боюсь боялась боялся плакала плакал смеялась смеялся веселая веселый злая злой добрая добрый умная умный красивая
красивый старая старый молодая молодой большая большой маленькая маленький длинная короткая первая второй третий
последняя последний другая другой другие другое чужой родной родная родители родителей детство детства школа школе
школы класс классе урок уроки учитель учительница институт университет экзамен диплом работы коллега коллеги начальник
зарплата деньги денег ключи ключ сумка телефон телефона номер адрес адреса улица улице квартира квартире комната кухня
кухне окно дверь стол стул кровать машина машине поезд поезда самолет самолете билет билеты больница больнице врач
врача болит болела болел болезнь лекарство таблетки кровь сердце голова рука нога глаза волосы лицо голос голоса слово
слова письмо письма книжку песня песни фильма фильмы сериалы музыку танцы танцевала рисовала рисовал рисунок картина
подарок подарки подарить подарила подарил свадьба свадьбе свадьбы муж мужа мужем жена жены женой сын сына сыном дочь
дочери ребенок ребенка дети детей внук внучка дядя тетя брат брата братом сестра сестры сестрой дедом деда деду
дедушки дедушкой бабушки бабушкой мамой маме маму папой папе папу кошка кошки кот кота коту собака собаки собаку имя
имени фамилия зовут звали возраст старше младше утро утром вечер вечером обед ужин завтрак кофе чай хлеб вода воды
море моря морем река реки реке гора горы озеро лес лесу дождь снег солнце погода страна город города городе деревня
деревне дача даче сад саду парк парке театр театре музей кино ресторан ресторане кафе правда ложь ошибка вопрос ответ
ответа причина смысл смысла мечта мечты мечтала мечтал планы план цель успех победа страшно больно обидно стыдно
скучно интересно смешно странно трудно легко быстро медленно громко тихо тепло холодно
birthday birthdays anniversary anniversaries vacation vacations future data digital online daily art arts center centre
agency company companies gallery delivery service services customer official channel channels predict predicted
prediction predictions guesses fortune fortunes destiny chances odds luck goals resolution resolutions habits plans
dates messages photos pictures videos calls email emails contact contacts notes posts steps places trips books movies
songs delete deleted remove hello hey hi thanks okay ok else dont didnt doesnt cant wont isnt wasnt arent couldnt wouldnt shouldnt havent hasnt ive youre theyre thats lets usually unusual unexpected unexpectedly surprises
surprising biggest closest smallest longest happens reach writing wrote written talking drifting losing staying ahead
accurate private review recap app apps three four five six eight nine ten hundred thousand million
через кем чего обо тебя каким предскажи предсказать прогноз прогнозы будущее будущем будущего итоги итог нибудь
расскажи расскажу ждёт ждет ждать ожидал ожидала добавить удалить помоги помочь умеешь приватно удивило удивит хорошим
жить прошла прошел прошёл прошлый прошлая прошлом прошлого прошлой следующий следующая следующем следующего следующей
выходные самым самый самая необычным необычного необычно писать напишу погадай моем моём моей моего теряю сниму мной
делать даты дата впереди годовщина годовщины чей чья чьё чье кого кому сообщение вернётся вернется встречать пройду
ходить месяце месяца месяцы месяцев днях неделе неделю недели людей людям друзьями друзей работой школой фотографий
поездку поездках книг фильмов песен`.split(/\s+/),
);

/** The words of the two lists that are also how I name a contact (words.py: SOMEONE): "when did I last write to my dentist"
 * is about Anna Dentist, but "what did I learn at school" is not about Anna School (ask.ts peopleIn). */
export const SOMEONE = new Set(
  `mother father dad parent brother sister aunt uncle cousin nephew niece husband wife friend boy girl kid child neighbor
doctor dentist lawyer nurse teacher coach manager leader judge driver guard writer worker singer seller owner guest
mayor patient pilot donor visitor runner queen expert police nana granny друг друга подруга подруги мама мамы мамой маме маму папа
папы папой папе папу бабушка бабушки бабушкой дедушка дедушки дедушкой дедом деда деду девочка девушка мальчик малыш
врач врача врачу сосед учитель учительница коллега начальник муж мужа мужем жена жены женой сын сына сыном дочь дочери
ребенок ребенка внук внучка дядя тетя брат брата братом сестра сестры сестрой знакомый`.split(/\s+/),
);

/** And those that are a first name too (words.py: FIRST_NAMES): "what did hope say" is about Hope Miller, but "what was
 * new" is not about New World. */
export const FIRST_NAMES = new Set(
  `hope may faith bill summer winter sunny olive cherry candy honey rich art chip cash river storm star rain destiny chance
pepper junior lane lucky merry любовь рада`.split(/\s+/),
);

/** Whether a Russian word looks like a verb in the past tense ("стала", "ездили", "общалась"): never a typo for a place. */
/** Russian words of everyday questions beyond COMMON, for reading a Russian question typed in Latin letters back in
 * Cyrillic ("skolko soobshenii ot dedushki") (words.py: QUESTION_WORDS_RU). */
const QUESTION_WORDS_RU = new Set(
  `сколько когда почему зачем где кто кем кому кого как что чем мне меня мной мы нас нам мой моя мое мои моих моего от у с со
в во на за про по до после или ли был была были было сообщений сообщение сообщения сообщениями переписка переписывались
переписывалась переписывался писала писал написала написал познакомилась познакомился ездила ездил была был жила жил
поездка поездки поездок книг книги фото фотографий спала спал шагов настроение настроения дела делала делал`.split(/\s+/),
);

/** A casefolded word in Latin letters, made the same however it was transliterated (words.py: latin_key): "soobshenii"
 * and the Latin of «сообщений» ("soobshcheniy") are both "sobsheni". */
export const latinKey = (word: string) => loose(word.replace(/shch/g, 'sh').replace(/sch/g, 'sh').replace(/['ʹ]/g, ''));

let byKey: Map<string, string> | null = null;

/** The Russian word of everyday questions a casefolded Latin word is, typed in Latin letters (words.py: from_latin):
 * "skolko" → «сколько», "dedushki" → «дедушки»; null when it is none of them. */
export function fromLatin(word: string): string | null {
  if (!byKey) {
    const words = new Set([...COMMON, ...QUESTION_WORDS_RU].filter(isCyrillic));
    for (const forms of FAMILY_RU.values()) for (const form of forms) words.add(form);
    byKey = new Map();
    for (const russian of [...words].sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0))) {
      const key = latinKey(latin(russian));
      if (!byKey.has(key)) byKey.set(key, russian);
    }
  }
  return byKey.get(latinKey(word)) ?? null;
}

/** Whether a word typed in small letters is an everyday word or a form of one ("thinking", "rained", "bikes"), so it is
 * typed right and never read as another (words.py: is_real). */
export function isReal(word: string): boolean {
  const has = (one: string) => COMMON.has(one) || ORDINARY.has(one);
  if (has(word)) return true;
  const base = /^([a-z]{2,}?)(?:ing|ed|er|ers|es|s|ly|y)$/u;
  const found = base.exec(word)?.[1];
  if (!found) return false;
  return has(found) || has(`${found}e`) || has(`${found}y`) || (found.length > 2 && found[found.length - 1] === found[found.length - 2] && has(found.slice(0, -1))) || (found.endsWith('i') && has(`${found.slice(0, -1)}y`));
}

export const looksLikePast = (word: string) => /^[а-яё]+[аеиоуыя]л(?:а|о|и|ась|ось|ись|ся)?$/u.test(word);

/** Words of every other question, and no way to type a name: «кто был у вас» isn't about somebody called Vas. */
export const SMALL = new Set(`я мы ты вы он она оно они мне меня мной нас нам нами тебе тебя тобой вам вас вами ему его ей ее её им их ним ней нем нём них него нее неё ними
сам сама само сами мой моя мое моё мои наш наша наше наши твой твоя ваш ваша кто что чем кем где куда когда раз все всё всех всем еще ещё уже вот тоже если или как так там тут тот та те то это эта эти
но на ни не да до за из изо от об обо со ко во по под над при про без для был была было были
no so to do me my in on an as at us we he she it is am are was did how who why what when then than the that this any all her him his our out`.split(/\s+/u));
