"""Words in Russian and across alphabets, for Ask (ask.py) and its sentences (answers.py).

    stem_ru("озеру") == stem_ru("озером") == "озер"     the common case forms of a word share a stem
    latin("Лео") == "leo", cyrillic("Leo") == "лео"     a name written in the other alphabet
    same_name("Лео", "Leo")                             the same name, written in two alphabets
    PLACES: Russian names of countries and cities, with the English names the trip records use
    NAMES: short names (Аня, Саша, Alex) and the full names they stand for
    plural(5, "день", "дня", "дней") == "дней"

A light rule-based stemmer with no dictionary: it takes the longest ending of a fixed list off a word and keeps a stem
of at least two letters with a vowel in it. The phone's copy is mobile/src/core/words.ts, with the same tables, which
the fixtures check. Standard library only.
"""
import re
import unicodedata

CYRILLIC = re.compile(r"[а-яёіїєґў]", re.IGNORECASE)
VOWELS = set("аеиоуыэюя")

# Case, adjective and plural endings, tried from the longest. Verbs are read through their past tense: "ездила",
# "ездили" and "ездить" all become "ездил" (see stem_ru), so the "-л" itself is never an ending here; that keeps
# "сериал" and "сериалы" together.
ENDINGS = {size: set() for size in range(1, 5)}
for _ending in """иями ями ами ией иям иях ием ого его ому ему ыми ими еем оем еев оев аем ам ям ах ях ей ой ом ем ою ею ия ии
ию ие ье ья ьи ью ая яя ое ее ые ый ий ым им ых их ую юю ея оя еи ои ай ае аю ов ев а я о е и ы у ю ь й""".split():
    ENDINGS[len(_ending)].add(_ending)
LONG_STEM = ("ем", "ов", "ев")
# Nouns and numbers that end like an infinitive ("-ать", "-ять", "-еть", "-ить"), which is read as a verb otherwise.
NOT_VERBS = set("мать память кровать печать опять пять девять десять благодать треть сеть нить плеть".split())
# After a reflexive "-ся" or "-сь" is taken off, what is left has to look like a verb.
REFLEXIVE_BEFORE = ("л", "ла", "ли", "ло", "ть", "т")


def fold(word):
    """A word as it is compared: casefolded, with ё read as е (a Russian text may write either)."""
    return word.casefold().replace("ё", "е")


def is_cyrillic(word):
    return bool(CYRILLIC.search(word))


def stem_ru(word):
    """The stem of a Russian word, so its common case forms match: озеро, озера, озеру, озером, озере → "озер"; Аня, Ани,
    Ане, Аню, Аней → "ан"; ездила, ездил, ездили, ездить → "ездил"; большой, большая, большого → "больш". `word` is
    casefolded. ё and э are read as е, so "нём" finds "нем" and "Даниэль" finds "Даниель"."""
    word = word.replace("ё", "е").replace("э", "е")
    if len(word) >= 6 and word[-2:] in ("ся", "сь") and word[:-2].endswith(REFLEXIVE_BEFORE):
        word = word[:-2]  # общалась → общала
    if len(word) >= 5 and word.endswith("ть") and word[-3] in VOWELS and word not in NOT_VERBS:
        return word[:-2] + "л"  # ездить → ездил, as the past tense
    for size in (4, 3, 2, 1):
        if len(word) > size and word[-size:] in ENDINGS[size]:
            rest = word[:-size]
            # a stem keeps two letters and a vowel; "-ем", "-ов" and "-ев" need four ("Артем" and "Киев" are names,
            # "Пикселем" and "сериалов" are cases)
            if len(rest) >= (4 if word[-size:] in LONG_STEM else 2) and any(letter in VOWELS for letter in rest):
                if rest.endswith("ь") and len(rest) > 2:
                    rest = rest[:-1]  # друзьями → друзь → друз
                return rest
    return word


# ---------- the two alphabets ----------

TO_LATIN = {"а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "e", "ж": "zh", "з": "z", "и": "i", "й": "y",
            "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f",
            "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ъ": "", "ы": "y", "ь": "", "э": "e", "ю": "yu", "я": "ya",
            "і": "i", "ї": "yi", "є": "ye", "ґ": "g", "ў": "u"}
# Latin letters to Cyrillic: the longer spellings first ("shch" before "sh" before "s").
TO_CYRILLIC = [("shch", "щ"), ("zh", "ж"), ("kh", "х"), ("ts", "ц"), ("ch", "ч"), ("sh", "ш"), ("yu", "ю"), ("ya", "я"),
               ("yo", "е"), ("ye", "е"), ("iu", "ю"), ("a", "а"), ("b", "б"), ("c", "к"), ("d", "д"), ("e", "е"), ("f", "ф"),
               ("g", "г"), ("h", "х"), ("i", "и"), ("j", "дж"), ("k", "к"), ("l", "л"), ("m", "м"), ("n", "н"), ("o", "о"),
               ("p", "п"), ("q", "к"), ("r", "р"), ("s", "с"), ("t", "т"), ("u", "у"), ("v", "в"), ("w", "в"), ("x", "кс"),
               ("z", "з")]


BARRED = str.maketrans({"ł": "l", "ø": "o", "đ": "d", "ð": "d", "ı": "i", "æ": "ae", "œ": "oe", "þ": "th"})


def plain(word):
    """A Latin word without its accents: "kraków" → "krakow", "łódź" → "lodz"."""
    return "".join(letter for letter in unicodedata.normalize("NFD", word) if not unicodedata.combining(letter)).translate(BARRED)


def latin(word):
    """A casefolded word in Latin letters, by the practical table above: "лео" → "leo", "щука" → "shchuka"."""
    return "".join(TO_LATIN.get(letter, letter) for letter in word)


def cyrillic(word):
    """A casefolded Latin word in Cyrillic letters: "leo" → "лео", "sofia" → "софия", "dmitry" → "дмитри"."""
    word = plain(word)
    if word.endswith("ia"):
        word = word[:-2] + "\0"  # "-ia" at the end is "-ия": Sofia, Maria
    out, n = [], 0
    while n < len(word):
        if word[n] == "\0":
            out.append("ия")
            n += 1
            continue
        if word[n] == "y":  # й after a vowel (Sergey), и otherwise (Dmitry)
            if word[n + 1:n + 2] not in ("u", "a", "o", "e"):
                out.append("й" if n and word[n - 1] in "aeiou" else "и")
                n += 1
                continue
        for latin_, letters in TO_CYRILLIC:
            if word.startswith(latin_, n):
                out.append(letters)
                n += len(latin_)
                break
        else:
            out.append(word[n])
            n += 1
    return "".join(out)


def _loose(word):
    """Latin letters with the spellings that differ between transliterations made the same: x is ks, w is v, j and y
    are i, c is k (but ch stays), kh is h, and a doubled letter is one."""
    word = re.sub(r"ph", "f", word)
    word = word.replace("x", "ks").replace("w", "v").replace("q", "k").replace("ck", "k").replace("kh", "h")
    word = re.sub(r"c(?!h)", "k", word).replace("j", "y").replace("y", "i")
    return re.sub(r"(.)\1+", r"\1", word)


def name_keys(word):
    """Two keys for comparing a name across alphabets: the whole word in loose Latin letters ("лео" → "leo"), and its
    skeleton, without a Russian case ending and without the vowels at its end ("анной" → "an", "anna" → "an")."""
    word = fold(word)
    if is_cyrillic(word):
        return _loose(latin(word.replace("э", "е"))), _loose(latin(stem_ru(word))).rstrip("aeiou")
    whole = _loose(plain(word))
    return whole, whole.rstrip("aeiou")


def _one_vowel_apart(a, b):
    """Whether two skeletons differ by one vowel: one put in or left out, or one vowel for another."""
    if len(a) == len(b):
        differ = [n for n in range(len(a)) if a[n] != b[n]]
        return len(differ) == 1 and a[differ[0]] in "aeiou" and b[differ[0]] in "aeiou"
    if abs(len(a) - len(b)) != 1:
        return False
    short, long = (a, b) if len(a) < len(b) else (b, a)
    return any(long[n] in "aeiou" and long[:n] + long[n + 1:] == short for n in range(len(long)))


def same_name(a, b):
    """Whether two words are the same name written in the two alphabets: Лео and Leo, Анна (or Анной) and Anna, Даниэль
    and Daniel, Александр and Alexander, Наталья and Natalia. Only across alphabets: within one, names are compared as
    words are."""
    return is_cyrillic(a) != is_cyrillic(b) and keys_match(name_keys(a), name_keys(b))


def keys_match(a, b):
    """Whether two words' name_keys say they are the same name (same_name, with the keys made once)."""
    (whole_a, bare_a), (whole_b, bare_b) = a, b
    if whole_a == whole_b:
        return True
    if len(bare_a) >= 2 and bare_a == bare_b:
        return True
    return min(len(bare_a), len(bare_b)) >= 5 and _one_vowel_apart(bare_a, bare_b)


# ---------- short names ----------

# A short name, then the full names it stands for. A short name marked * is a word too ("Will", "Слава", "Женя" is
# the stem of "жена"), so it stands for a name only when written with a capital letter; so does a full name marked *
# ("Надежда" is "hope"), for the short names it has. Family words are here too, so "мама" finds the person "Mom".
NAMES_TEXT = """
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
"""


def table(text):
    """The lines of a table as ([left names], [right names]): "Аня, Анюта = Анна" → (["Аня", "Анюта"], ["Анна"])."""
    out = []
    for row in text.strip().splitlines():
        left, right = row.split(" = ")
        out.append(([name.strip() for name in left.split(",")], [name.strip() for name in right.split(",")]))
    return out


NAMES = table(NAMES_TEXT)

_KIN_WORD = {"мама", "мамочка", "мать", "папа", "отец", "бабушка", "дедушка", "муж", "жена", "сестра", "брат", "сын", "дочь", "дочка", "няня"}
_KIN_EN = r"(?:mom|mum|mother|dad|father|grandma|grandpa|husband|wife|sister|brother|son|daughter)"
_WHOSE_EN = re.compile(r"(?<!\w)(?:[^\W\d_]+['’]s " + _KIN_EN + "|" + _KIN_EN + r" of [^\W\d_]+)(?!\w)", re.I)
_KNOWN = {fold(one.rstrip("*")) for shorts, fulls in NAMES for one in [*shorts, *fulls]}


def without_whose(name):
    """A chat's name without the words for whose mother or husband it is: "Катя" for «Катя мама Лёвы», nothing for «Мама
    Лизы» and for "Leo's mom". None when it names nobody else: «Оля сестра» and «Мама Люда» are mine."""
    found = _WHOSE_EN.search(name)
    if found:
        return name[:found.start()].strip()
    parts = list(re.finditer(r"[^\W\d_]+", name))
    for one, whose in zip(parts, parts[1:]):
        of = fold(whose.group())
        genitive = len(of) > 2 and (of[-1] in "ыи" or of[-1] in "ая" and {of[:-1], of[:-1] + "й", of[:-1] + "ь"} & _KNOWN)
        if fold(one.group()) in _KIN_WORD and genitive:
            return name[:one.start()].strip()
    return None

# ---------- places ----------

# Countries and the world's most visited cities, in Russian, with the English names the trip records use (the names in
# cities.tsv.gz first). A Russian name marked * is a word too ("того"), so it names the place only with a capital letter.
PLACES_TEXT = """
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
"""

PLACES = table(PLACES_TEXT)

# Other names of a town, as people write it: the town list's name first. The Russian ones are above.
TOWN_NAMES_TEXT = """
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
"""


def town_key(name):
    """A town's name to compare by: no case, accents, dots or hyphens, and "Saint", "St." and "St" as one."""
    key = re.sub(r"\s+", " ", re.sub(r"[-‐–]", " ", re.sub(r"[.'’]", "", plain(fold(name))))).strip()
    return re.sub(r"^(?:the|город|г) ", "", re.sub(r"^(?:saint|sankt|sint) ", "st ", key))


_same_towns = {}


def same_towns(key):
    """Every name that means the same town, its own among them: "Питер" is Saint Petersburg, "Cologne" is Köln."""
    if not _same_towns:
        for left, right in PLACES + table(TOWN_NAMES_TEXT):
            names = [town_key(name.rstrip("*")) for name in left + right]
            same = {one for name in names for one in {name} | _same_towns.get(name, set())}
            for name in same:
                _same_towns[name] = same
    return _same_towns.get(key, {key})


def town_spellings(typed):
    """The other names of a town, as they are written: where a town is can be looked up by any of them."""
    key, out = town_key(typed), []
    for left, right in PLACES + table(TOWN_NAMES_TEXT):
        names = [name.rstrip("*") for name in left + right]
        if any(town_key(name) == key for name in names):
            out += [name for name in names if name != typed]
    return out


def town_among(typed, known):
    """The one of `known` that a town I typed is, however I spelled it: "krakow" is Kraków, "Munich, Germany" is Munich."""
    names = list(known)
    if typed in names:
        return typed
    for said in dict.fromkeys([typed, typed.split(",")[0]]):
        key = town_key(said)
        if not key:
            continue
        same = same_towns(key)
        found = next((name for name in names if town_key(name) == key), None) \
            or (next((name for name in names if town_key(name) in same), None) if len(same) > 1 else None)
        if found:
            return found
    return None


def plural(n, one, few, many):
    """The Russian form of a noun for a number: plural(1, "день", "дня", "дней") is "день", 3 is "дня", 5 and 11 are "дней"."""
    if n % 100 in (11, 12, 13, 14):
        return many
    return one if n % 10 == 1 else few if n % 10 in (2, 3, 4) else many


def thousands_ru(n):
    """A number as a Russian text writes it, with a space between thousands: 1240 → "1 240"."""
    return f"{n:,}".replace(",", " ")


# ---------- times and dates in Russian ----------

MONTHS = "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split()
OF_MONTHS = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split()
IN_MONTHS = "январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре".split()
SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def in_words(items):
    """"A", "A и B", "A, B и C"."""
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " и " + items[-1]


BEGINNING = 1900 * 12  # the first month of a time that is only "before 2023": earlier than anything I have


def up_to(last):
    """A time with no beginning, up to its last month: "до 2023 года", "до мая 2023 года"."""
    year, month = divmod(last + 1, 12)
    return f"до {OF_MONTHS[month]} {year} года" if month else f"до {year} года"


def time_label(first, last):
    """A time as months counted from year 0 (first and last), said on its own: "2025 год", "2024–2026 годы", "декабрь
    2025", "июнь–август 2026", "декабрь 2025 – февраль 2026", "до 2023 года"."""
    if first == BEGINNING:
        return up_to(last)
    (a, m), (b, n) = divmod(first, 12), divmod(last, 12)
    if m == 0 and n == 11:
        return f"{a} год" if a == b else f"{a}–{b} годы"
    if first == last:
        return f"{MONTHS[m]} {a}"
    if a == b:
        return f"{MONTHS[m]}–{MONTHS[n]} {a}"
    return f"{MONTHS[m]} {a} – {MONTHS[n]} {b}"


def during(first, last):
    """The same time in a sentence: "в 2025 году", "в 2024–2026 годах", "в декабре 2025", "с июня по август 2026", "с
    декабря 2025 по февраль 2026", "до 2023 года"."""
    if first == BEGINNING:
        return up_to(last)
    (a, m), (b, n) = divmod(first, 12), divmod(last, 12)
    if m == 0 and n == 11:
        return f"в {a} году" if a == b else f"в {a}–{b} годах"
    if first == last:
        return f"в {IN_MONTHS[m]} {a}"
    if a == b:
        return f"с {OF_MONTHS[m]} по {MONTHS[n]} {a}"
    return f"с {OF_MONTHS[m]} {a} по {MONTHS[n]} {b}"


def month_label(number):
    """A month counted from year 0, said on its own: "апрель 2025"."""
    return f"{MONTHS[number % 12]} {number // 12}"


DAY = re.compile(r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})(?:, (\d{4}))?")


def date(text):
    """A date as the records write it, in Russian: "Mar 14, 2019" → "14 марта 2019", "Mar 2019" → "март 2019", and a span
    of a trip: "Apr 5–18, 2025" → "5–18 апреля 2025", "Aug 28 – Sep 3, 2021" → "28 августа – 3 сентября 2021"."""
    found = re.fullmatch(r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})", text)
    if found:
        return f"{MONTHS[SHORT.index(found.group(1))]} {found.group(2)}"
    found = re.fullmatch(r"(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})–(\d{1,2}), (\d{4})", text)
    if found:
        return f"{found.group(2)}–{found.group(3)} {OF_MONTHS[SHORT.index(found.group(1))]} {found.group(4)}"
    parts = text.split(" – ")
    if len(parts) == 2:  # "Aug 28 – Sep 3, 2021": the year is said once, at the end
        first, last = DAY.fullmatch(parts[0]), DAY.fullmatch(parts[1])
        if first and last:
            said = f"{first.group(2)} {OF_MONTHS[SHORT.index(first.group(1))]}" + (f" {first.group(3)}" if first.group(3) else "")
            return f"{said} – {date(parts[1])}"
    found = DAY.fullmatch(text)
    if found and found.group(3):
        return f"{found.group(2)} {OF_MONTHS[SHORT.index(found.group(1))]} {found.group(3)}"
    return text


# ---------- what Ask says in Russian ----------

def for_time(first, last):
    """A time after "за" ("nothing for"), with the year said as a year: "за 2025 год", "за 2024–2026 годы", "за декабрь
    2025 года", "за июнь–август 2026 года", "за декабрь 2025 – февраль 2026 года"; "до 2023 года" as it is."""
    if first == BEGINNING:
        return up_to(last)
    (a, m), (b, n) = divmod(first, 12), divmod(last, 12)
    if m == 0 and n == 11:
        return f"за {a} год" if a == b else f"за {a}–{b} годы"
    if first == last:
        return f"за {MONTHS[m]} {a} года"
    if a == b:
        return f"за {MONTHS[m]}–{MONTHS[n]} {a} года"
    return f"за {MONTHS[m]} {a} – {MONTHS[n]} {b} года"


def in_month(number):
    """A month in a sentence, with its year said as a year: "в августе 2025 года"."""
    return f"в {IN_MONTHS[number % 12]} {number // 12} года"


def span_label(first, last):
    """A time on its own, with the year said as a year: "июнь–август 2025 года", "декабрь 2024 года", "2023 год"."""
    said = time_label(first, last)
    return said if said.endswith(("год", "годы", "года")) else f"{said} года"


def day_label(day):
    """A day "YYYY-MM-DD" in words: "12 декабря 2026 года"."""
    return f"{int(day[8:10])} {OF_MONTHS[int(day[5:7]) - 1]} {day[:4]} года"


# The family words of the short-name table in English, and in Russian in each case a sentence needs: who (nominative),
# of whom (genitive: "у мамы"), with whom (instrumental: "с мамой").
# A few everyday Russian words and the English words a life written in English says them with, so a Russian question
# finds an English note: «познакомилась с Лео» finds "Met Leo", «кот» finds "Adopted Pixel the cat". A verb by the start
# of its forms; a noun by its forms, since «кот» starts «который».
MEANINGS_RU = (
    (("познаком",), (), ("meet", "met")),
    (("переех", "переезж", "переезд"), (), ("move", "moved")),
    (("обещ", "пообещ"), (), ("promise", "promised")),
    ((), ("кот", "кота", "коту", "котом", "коте", "коты", "котов", "кошка", "кошки", "кошку", "кошкой", "кошке", "котенок", "котенка",
          "котика", "котик"), ("cat", "kitten")),
    ((), ("собака", "собаки", "собаку", "собакой", "собаке", "пес", "пса", "щенок", "щенка"), ("dog", "puppy")),
)


def meanings(word):
    """The English words a casefolded Russian word is said with (MEANINGS_RU): «познакомилась» → ("meet", "met")."""
    folded = fold(word)
    for starts, forms, english in MEANINGS_RU:
        if folded in forms or any(folded.startswith(start) for start in starts):
            return english
    return ()


FAMILY_RU = {"mom": ("мама", "мамы", "мамой"), "dad": ("папа", "папы", "папой"), "grandma": ("бабушка", "бабушки", "бабушкой"),
             "grandpa": ("дедушка", "дедушки", "дедушкой"), "sister": ("сестра", "сестры", "сестрой"),
             "brother": ("брат", "брата", "братом")}


def person_ru(name, case=0):
    """A person's name inside a Russian sentence: a family word in Russian, in its case (FAMILY_RU: 0 who, 1 of whom,
    2 with whom), and any other name as it is written: "Mom" → "мамой" with case 2, "Anna Berg" stays "Anna Berg"."""
    forms = _family_ru(name)
    return forms[case] if forms and (case or not is_cyrillic(name)) else name


def _family_ru(name):
    """A family word's Russian forms, by its English name or its Russian one («Мама»)."""
    low = name.casefold()
    return FAMILY_RU.get(low) or next((forms for forms in FAMILY_RU.values() if forms[0] == low), None)


def is_family(word):
    """Whether a word is a family word, in English or Russian: "mom", «бабушка»."""
    return _family_ru(word) is not None


def declines(name):
    """Whether a name can stand in any case of a Russian sentence: a family word, whose cases are known, or a name in
    Latin letters, which has none. «Игорь Петров» can't, so the sentence is turned to need no case."""
    return bool(_family_ru(name)) or not is_cyrillic(name)


def _russian_places():
    out = {}
    for russian, english in PLACES:
        for name in english:
            out.setdefault(name.casefold(), russian[0].rstrip("*"))
    return out


RUSSIAN_PLACE = _russian_places()  # an English place name, casefolded → its Russian name: "tokyo" → "Токио"


def place_ru(name):
    """A place inside a Russian sentence: its Russian name when the place table has it, else as the records write it:
    "Tokyo" → "Токио", "Kraków" → "Краков", "Cascais" stays "Cascais"."""
    return RUSSIAN_PLACE.get(name.casefold(), name)


# "in" the places that don't follow the rules of place_in: islands take «на», «Израиль» and «Базель» are masculine,
# «Афины» are many
PLACES_IN_TEXT = """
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
"""
PLACES_IN = dict(one.strip().split(": ") for one in re.split(r"[;\n]", PLACES_IN_TEXT) if one.strip())


def _word_in(word):
    """One word of a place's name as it stands after "in": «Нижний» → «Нижнем», «Аравия» → «Аравии», «Йорк» → «Йорке»."""
    if word.isupper():
        return word  # США, ЮАР
    if re.search(r"[шжчщ]ий$|ний$", word):
        return word[:-2] + "ем"
    if re.search(r"[кгх]ий$|ый$", word):
        return word[:-2] + "ом"
    if word.endswith("ая"):
        return word[:-2] + "ой"
    if word.endswith(("ые", "ие")):
        return word[:-1] + "х"
    if word.endswith(("ия", "ь")):
        return word[:-1] + "и"
    if word.endswith(("а", "я", "й")):
        return word[:-1] + "е"
    if word.endswith("ец"):
        return word[:-2] + "це"
    return word if word[-1].lower() in VOWELS else word + "е"  # Токио, Сочи: the same in every case


def place_in(name):
    """"in" a place in Russian: "Japan" → "в Японии", "Lisbon" → "в Лиссабоне", "Tokyo" → "в Токио", "France" → "во Франции",
    "Saint Petersburg" → "в Санкт-Петербурге", "Bali" → "на Бали". None when the place table doesn't have it and it isn't
    written in Russian."""
    said = RUSSIAN_PLACE.get(name.casefold()) or (name if re.fullmatch(r"[А-ЯЁ][а-яё]+(?:[ -][А-Яа-яЁё]+){0,2}", name) else None)
    if not said:
        return None
    if said in PLACES_IN:
        return PLACES_IN[said]
    if " " in said:
        *before, last = said.split(" ")
        if not all(re.search(r"(?:ая|[иы]й|[иы]е)$", word) for word in before):
            return None  # «Горки Ленинские»: which word changes, and how, isn't told by the ending
        many = before[-1].endswith(("ые", "ие")) and last.endswith(("ы", "и"))  # «Великие Луки»
        inside = " ".join([*map(_word_in, before), last[:-1] + "ах" if many else _word_in(last)])
    else:
        start, dash, last = said.rpartition("-")  # of «Нью-Йорк» only the end changes
        inside = start + dash + _word_in(last)
    return ("во " if re.match(r"[ВФ][^аеёиоуыэюя]", said) else "в ") + inside


# Common words of everyday questions. A typo is read as another word only when it is none of these, so "what was I
# doing" is never searched as "going", and "How is Grandpa doing?" stays as asked.
COMMON = set("""
able about above after again against ago all almost alone along already also always among another answer any anyone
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
""".split())
COMMON |= set("""
быть был была были было стал стала стали стало стать начала начал кончила кончил хуже лучше больше меньше раньше позже
сейчас теперь всегда никогда иногда часто редко много мало очень сколько почему зачем откуда куда тогда всего вообще
люди человек день дни ночь ночи неделя месяц время дом дома работа работе работу друг друга друзья подруга подруги мама
мамы папа папы бабушка дедушка жизнь жизни деньги любовь счастье настроение сон спать спала спал шаги шагов сообщения
фото фотографии поездка поездки отпуск лето летом зима зимой весна весной осень осенью рождения праздник новый новая
хорошо плохо нормально грустно весело спасибо пожалуйста скоро давно недавно вчера сегодня завтра здесь там дома дела дело делам делах
""".split())


# More everyday words, longer ones and Russian forms: a word typed right is never read as a name or a town one letter away
# ("alive" is not "Alice"), nor, in small letters, as a name in the other alphabet («где я рос» is not about Ross).
ORDINARY = set("""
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
поездку поездках книг фильмов песен
""".split())


# The words of the two lists that are also how I name a contact: "when did I last write to my dentist" is about Anna
# Dentist, but "what did I learn at school" is not about Anna School (ask.people_in).
SOMEONE = set("""
mother father dad parent brother sister aunt uncle cousin nephew niece husband wife friend boy girl kid child neighbor
doctor dentist lawyer nurse teacher coach manager leader judge driver guard writer worker singer seller owner guest
mayor patient pilot donor visitor runner queen expert police nana granny друг друга подруга подруги мама мамы мамой маме маму папа
папы папой папе папу бабушка бабушки бабушкой дедушка дедушки дедушкой дедом деда деду девочка девушка мальчик малыш
врач врача врачу сосед учитель учительница коллега начальник муж мужа мужем жена жены женой сын сына сыном дочь дочери
ребенок ребенка внук внучка дядя тетя брат брата братом сестра сестры сестрой знакомый
""".split())
# And those that are a first name too: "what did hope say" is about Hope Miller, but "what was new" is not about New World.
FIRST_NAMES = set("""
hope may faith bill summer winter sunny olive cherry candy honey rich art chip cash river storm star rain destiny chance
pepper junior lane lucky merry любовь рада
""".split())


# Russian words of everyday questions beyond COMMON, for reading a Russian question typed in Latin letters back in
# Cyrillic ("skolko soobshenii ot dedushki").
QUESTION_WORDS_RU = set("""
сколько когда почему зачем где кто кем кому кого как что чем мне меня мной мы нас нам мой моя мое мои моих моего от у с со
в во на за про по до после или ли был была были было сообщений сообщение сообщения сообщениями переписка переписывались
переписывалась переписывался писала писал написала написал познакомилась познакомился ездила ездил была был жила жил
поездка поездки поездок книг книги фото фотографий спала спал шагов настроение настроения дела делала делал
""".split())


def latin_key(word):
    """A casefolded word in Latin letters, made the same however it was transliterated: "soobshenii" and the Latin of
    «сообщений» ("soobshcheniy") are both "sobsheni"."""
    return _loose(word.replace("shch", "sh").replace("sch", "sh").replace("'", "").replace("ʹ", ""))


_BY_KEY = {}


def from_latin(word):
    """The Russian word of everyday questions a casefolded Latin word is, typed in Latin letters: "skolko" → «сколько»,
    "dedushki" → «дедушки»; None when it is none of them."""
    if not _BY_KEY:
        words_ = {word_ for word_ in COMMON | QUESTION_WORDS_RU if is_cyrillic(word_)}
        words_ |= {form for forms in FAMILY_RU.values() for form in forms}
        for russian in sorted(words_, key=lambda word_: (len(word_), word_)):
            _BY_KEY.setdefault(latin_key(latin(russian)), russian)
    return _BY_KEY.get(latin_key(word))


def is_real(word):
    """Whether a word typed in small letters is an everyday word or a form of one ("thinking", "rained", "bikes"), so it
    is typed right and never read as another."""
    def has(one):
        return one in COMMON or one in ORDINARY
    if has(word):
        return True
    found = re.fullmatch(r"([a-z]{2,}?)(?:ing|ed|er|ers|es|s|ly|y)", word)
    if not found:
        return False
    base = found.group(1)
    return has(base) or has(base + "e") or has(base + "y") or len(base) > 2 and base[-1] == base[-2] and has(base[:-1]) \
        or base.endswith("i") and has(base[:-1] + "y")


def looks_like_past(word):
    """Whether a Russian word looks like a verb in the past tense ("стала", "ездили", "общалась"): never a typo for a
    place."""
    return bool(re.fullmatch(r"[а-яё]+[аеиоуыя]л(?:а|о|и|ась|ось|ись|ся)?", word))
