"""A small made-up life that is mostly in Russian, for Ask's tests in Python (test_russian.py) and on the phone
(mobile/tests/russian.test.ts, through the fixture russian-ask.json that mobile/scripts/make_fixtures.py writes).
Everyone in it is invented: Мира (me), Лео (Leo Hart), Аня (Аня Котова), бабушка, Daniel Ross and a cat called Пиксель.
The records are written the way ask.records writes them; trips and counts are in English, as the app writes them.
"""

TODAY = "2026-12-13"

RECORDS = [
    ("2018-01-05", "person", "Бабушка: first message Jan 5, 2018, last message Nov 20, 2026, 640 messages"),
    ("2018-03-11", "person", "Аня Котова: first message Mar 11, 2018, last message Dec 1, 2026, 1,512 messages"),
    ("2018-09", "messages", "Messages with Аня Котова (40), Бабушка (22)"),
    ("2019-06-02", "my note", "Познакомилась с Лео: На дне рождения у Ани, во дворе с гирляндами."),
    ("2019-06-02", "person", "Leo Hart: first message Jun 2, 2019, last message Nov 30, 2026, 2,340 messages"),
    ("2020-02-14", "person", "Daniel Ross: first message Feb 14, 2020, last message Mar 3, 2025, 96 messages"),
    ("2020-05-17", "my note", "Ласточка: Купила велосипед и назвала его Ласточкой."),
    ("2020-06-07", "my note", "Ездила на нём к озеру с Аней"),
    ("2021-03", "searches", "Searched for корм для котят; как назвать кота"),
    ("2021-03-09", "my note", "Взяла кота Пикселя из приюта"),
    ("2021-08-01", "my note", "Met Daniel at the climbing gym"),
    ("2022-01", "messages", "Messages with Leo Hart (60), Аня Котова (35), Бабушка (12)"),
    ("2022-02", "messages", "Messages with Аня Котова (48), Leo Hart (41), Бабушка (9), Daniel Ross (2)"),
    ("2022-03-13", "Facebook post", "С днём рождения, мама! Люблю тебя."),
    ("2022-07", "messages", "Messages with Leo Hart (70), Аня Котова (20), Бабушка (15)"),
    ("2023-03-11", "Instagram post", "С днём рождения, Анечка! Двадцать лет дружбы."),
    ("2023-05-01", "trip", "Trip to Kraków (Poland), May 1–4, 2023, 4 days, 30 photos"),
    ("2023-09-01", "my note", "Начала работать в студии Кран"),
    ("2023-10-02", "book read", "Мастер и Маргарита by Михаил Булгаков"),
    ("2024-02-29", "my note", "Бабушке исполнилось 85: Вся семья собралась у неё на даче."),
    ("2024-03", "mood", "Mood mostly bad (20 days)"),
    ("2024-03-11", "calendar", "День рождения Ани"),
    ("2024-03-15", "diary", "Весной всё время грустно, много работы."),
    ("2024-05-20", "AI chat", "Как ухаживать за велосипедом"),
    ("2024-08-09", "Keep note", "Лиссабон: трамвай 28, паштел де ната"),
    ("2024-08-10", "trip", "Trip to Lisbon, Sintra (Portugal), Aug 10–17, 2024, 8 days, 64 photos"),
    ("2025-02-10", "book read", "Klara and the Sun by Kazuo Ishiguro"),
    ("2025-03-03", "calendar", "Ужин с Даниэлем"),
    ("2025-04", "mood", "Mood mostly rad (14 days)"),
    ("2025-04", "photos", "120 photos, taken in Tokyo (90), Kyoto (30)"),
    ("2025-04-05", "trip", "Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 120 photos: Две недели в Японии"),
    ("2025-04-18", "my note", "Япония: Хочу вернуться в Киото осенью."),
    ("2025-06-21", "X post", "Read Klara and the Sun in one sitting."),
    ("2025-07-20", "trip", "Trip to Tbilisi, Batumi (Georgia), Jul 20 – Aug 2, 2025, 14 days, 95 photos"),
    ("2025-08", "messages", "Messages with Аня Котова (31), Leo Hart (25), Бабушка (8)"),
    ("2026-01-01", "Instagram post", "Новый год у бабушки, оливье и снег"),
    ("2026-07", "messages", "Messages with Leo Hart (44), Аня Котова (19), Бабушка (6)"),
    ("2026-07", "mood", "Mood mostly good (25 days)"),
    ("2026-07", "photos", "80 photos, taken in Istanbul (80)"),
    ("2026-07-03", "trip", "Trip to Istanbul (Turkey), Jul 3–9, 2026, 7 days, 80 photos: Стамбул с Лео"),
    ("2026-08", "music", "Listened most to Земфира, Radiohead"),
    ("2026-08", "sleep", "Slept 7 h 40 min a night on average (30 nights)"),
    ("2026-08", "watched", "Watched Шерлок, Severance"),
    ("2026-09", "sleep", "Slept 7 h 25 min a night on average (30 nights)"),
    ("2026-10", "mood", "Mood mostly meh (18 days)"),
    ("2026-10", "sleep", "Slept 6 h 50 min a night on average (31 nights)"),
    ("2026-10-12", "diary", "Устала, но вечер с Пикселем на подоконнике всё спас."),
    ("2026-11", "messages", "Messages with Аня Котова (27), Leo Hart (22), Бабушка (10)"),
    ("2026-11", "sleep", "Slept 6 h 20 min a night on average (28 nights)"),
    ("2026-11-03", "diary", "Гуляли с Лео по набережной, было очень тепло."),
    ("2026-11-29", "chat", "Leo Hart: “Ужин в восемь?” Me: “Да, возьму вино”"),
    ("2026-12-01", "chat", "Аня Котова: “Как Пиксель?” Me: “Спит на батарее”"),
]

# The questions asked of this life, in Russian and a few in English. Every one is in the fixture, so the phone must
# find the same records and say the same sentence; test_russian.py and russian.test.ts also say what each must find.
QUESTIONS = [
    # word endings, ё and е
    "озеро", "озером", "Ласточку", "велосипедом", "Аня", "Аней", "у Ани", "ездила на нем", "на нём", "Пикселем",
    # places by their Russian names, in any case
    "когда я была в Японии", "что я делала в Лиссабоне", "фото из Стамбула", "гуляла по Лиссабону", "Japan",
    "что я делала в Грузии", "был ли я когда-нибудь в Перу",
    # names in both alphabets, and short names
    "Лео", "Когда я познакомилась с Лео?", "Leo", "Анна", "Даниэль", "Даниел", "when did I meet Dan", "бабушка",
    "когда день рождения Анны", "when is Anna's birthday",
    # who, most and least, how many, first and last
    "с кем я больше всего общалась в 2022 году", "с кем я больше всего общался", "кто мне писал меньше всего",
    "сколько стран я посетила", "сколько поездок у меня было", "моя последняя поездка", "самая долгая поездка",
    "первая поездка", "сколько поездок с 2023 года", "сколько книг я прочитала", "в каком году больше всего поездок",
    "когда я последний раз писала Ане", "сколько сообщений с Лео", "когда бабушке исполнилось 85",
    "сплю ли я хуже, чем раньше", "как я себя чувствовала весной 2024", "сравни 2025 и 2026 год",
    # times
    "куда я ездила прошлым летом", "куда я ездила позапрошлым летом", "что было в прошлом году", "что я делала два года назад",
    "недавно", "что я делала недавно", "что я делала на Новый год",
    # a whole year
    "каким был 2022 год", "как прошёл 2025 год", "итоги 2023", "расскажи про 2024", "мой 2021",
    # typos
    "велосипид", "Лиссобон",
    # «прошло» is the verb, and the year is said
    "как прошло лето 2025", "как прошла зима 2025", "как прошло лето", "прошлым летом 2025", "моя первая поездка в Лиссабон",
    "в каком году мы больше всего переписывались с Лео", "мы переписывались с бабушкой в 2024?",
]

# The case forms of one word, which must share a stem (words.stem_ru), and words that must not.
FORMS = [
    "озеро озера озеру озером озере озёра озерах",
    "Аня Ани Ане Аню Аней",
    "Анна Анны Анне Анну Анной",
    "Япония Японии Японию Японией",
    "ездила ездил ездили ездить",
    "большой большая большого большие большую",
    "общалась общался общались общаться",
    "бабушка бабушки бабушке бабушку бабушкой",
    "Пиксель Пикселя Пикселю Пикселем",
    "Андрей Андрея Андрею Андреем",
    "Николай Николая Николаю Николаем",
    "Дмитрий Дмитрия Дмитрию Дмитрием",
    "Москва Москвы Москве Москву Москвой",
    "Лиссабон Лиссабона Лиссабоне Лиссабону",
    "рождения рождение рождению рождении",
    "сериал сериалы сериала сериалов сериалом",
    "спала спал спать",
    "осень осенью осени",
    "друзья друзей друзьями",
    "книга книги книгу книгой",
    "поездка поездки поездку поездке поездкой",
    "Киев Киеве Киеву",
    "лето летом лета лет",
    "нём нем",
    "Даниэль Даниель",
]
APART = ["кот кто", "мама май", "дом дама", "сон сын", "мир мера", "рука река", "нос нас", "лес лиса", "вода водка",
         "дочь дача", "письмо писала", "Ваня ванна", "Маша машина", "дым Дима", "кот кит", "мост место", "Аня Анна",
         "озеро озон", "работа рабочий", "Япония японский"]
