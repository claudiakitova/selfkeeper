"""Ask for a life that is mostly in Russian: word endings, ё and е, places and names across languages and alphabets,
Russian question words, and the sentences from my numbers in Russian. The made-up life is in russian_life.py; the
phone checks the same things in mobile/tests/russian.test.ts. No model and no network are used here.

    python -m unittest discover -s tests
"""
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
import ask  # noqa: E402
import selfkeeper  # noqa: E402
import irene_2025  # noqa: E402
import russian_life  # noqa: E402
import words  # noqa: E402

TODAY = russian_life.TODAY
FOUND = [{"day": day, "kind": kind, "text": text} for day, kind, text in russian_life.RECORDS]

# The first record Ask finds for each question, as the tests on the phone have it too.
FIRST = {
    "озеро": "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней",
    "озером": "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней",
    "Ласточку": "May 17, 2020 · my note · Ласточка: Купила велосипед и назвала его Ласточкой.",
    "Аней": "Mar 11, 2018 · person · Аня Котова: first message Mar 11, 2018, last message Dec 1, 2026, 1,512 messages",
    "ездила на нем": "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней",
    "на нём": "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней",
    "Пикселем": "Mar 9, 2021 · my note · Взяла кота Пикселя из приюта",
    "когда я была в Японии": "Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 120 photos: Две недели в Японии",
    "фото из Стамбула": "Jul 2026 · photos · 80 photos, taken in Istanbul (80)",
    "что я делала в Грузии": "Jul 20, 2025 · trip · Trip to Tbilisi, Batumi (Georgia), Jul 20 – Aug 2, 2025, 14 days, 95 photos",
    "Japan": "Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 120 photos: Две недели в Японии",
    "Лео": "Jun 2, 2019 · person · Leo Hart: first message Jun 2, 2019, last message Nov 30, 2026, 2,340 messages",
    "Когда я познакомилась с Лео?": "Jun 2, 2019 · my note · Познакомилась с Лео: На дне рождения у Ани, во дворе с гирляндами.",
    "Анна": "Mar 11, 2018 · person · Аня Котова: first message Mar 11, 2018, last message Dec 1, 2026, 1,512 messages",
    "Даниэль": "Feb 14, 2020 · person · Daniel Ross: first message Feb 14, 2020, last message Mar 3, 2025, 96 messages",
    "Даниел": "Feb 14, 2020 · person · Daniel Ross: first message Feb 14, 2020, last message Mar 3, 2025, 96 messages",
    "when did I meet Dan": "Aug 1, 2021 · my note · Met Daniel at the climbing gym",
    "бабушка": "Jan 5, 2018 · person · Бабушка: first message Jan 5, 2018, last message Nov 20, 2026, 640 messages",
    "когда день рождения Анны": "Mar 11, 2024 · calendar · День рождения Ани",
    "куда я ездила прошлым летом": "Jul 3, 2026 · trip · Trip to Istanbul (Turkey), Jul 3–9, 2026, 7 days, 80 photos: Стамбул с Лео",
    "куда я ездила позапрошлым летом": "Jul 20, 2025 · trip · Trip to Tbilisi, Batumi (Georgia), Jul 20 – Aug 2, 2025, 14 days, 95 photos",
    "велосипид": "May 20, 2024 · AI chat · Как ухаживать за велосипедом",
    "Лиссобон": "Aug 9, 2024 · Keep note · Лиссабон: трамвай 28, паштел де ната",
}

# The sentence from my numbers for each shape, asked in Russian, word for word.
SAID = {
    "с кем я больше всего общалась в 2022 году":
        "В 2022 году больше всего я переписывалась с Leo Hart: 171 сообщение. Дальше Аня Котова (103) и Бабушка (36).",
    "с кем я больше всего общался": "Больше всего я переписывался с Leo Hart: 2 340 сообщений. Дальше Аня Котова (1 512) и Бабушка (640).",
    "кто мне писал меньше всего": "Меньше всего переписки у меня с Daniel Ross: 96 сообщений. Дальше Бабушка (640) и Аня Котова (1 512).",
    "сколько стран я посетила": "В моих поездках 5 стран: Польша, Португалия, Япония, Грузия и Турция.",
    "сколько поездок у меня было": "У меня 5 поездок. Последняя: Стамбул (Турция), 3–9 июля 2026, 7 дней.",
    "моя последняя поездка": "Моя последняя поездка: Стамбул (Турция), 3–9 июля 2026, 7 дней.",
    "самая долгая поездка": "Мои самые долгие поездки длились 14 дней каждая: Токио и Киото (апрель 2025) и Тбилиси и Батуми (июль 2025).",
    "первая поездка": "Моя первая поездка: Краков (Польша), 1–4 мая 2023, 4 дня.",
    "сколько поездок с 2023 года": "В 2023–2026 годах у меня 5 поездок. Последняя: Стамбул (Турция), 3–9 июля 2026, 7 дней.",
    "сколько книг я прочитала":
        "У меня 2 прочитанные книги: Мастер и Маргарита by Михаил Булгаков и Klara and the Sun by Kazuo Ishiguro.",
    "в каком году больше всего поездок": "Больше всего поездок в 2025 году: 2.",
    "когда я последний раз писала Ане": "Аня Котова, последнее сообщение: 1 декабря 2026.",
    "сколько сообщений с Лео": "Мы с Leo Hart написали друг другу 2 340 сообщений.",
    "сплю ли я хуже, чем раньше": "За последние 3 месяца с записями сна, сентябрь 2026 – ноябрь 2026, сон в среднем 6 ч 51 мин за ночь. "
                                  "За 1 месяц с записями до этого, август 2026 – август 2026, в среднем 7 ч 40 мин. Это меньше, чем раньше.",
    "как я себя чувствовала весной 2024": "С марта по май 2024 я отметила настроение 20 дней, в основном «плохо».",
    "сравни 2025 и 2026 год": "В 2025 году в моих записях 2 поездки, 1 заметка, 1 пост и 64 сообщения. "
                              "В 2026 году в моих записях 1 поездка, 1 пост и 128 сообщений, заметок нет.",
}

# The same shapes on Irene's made-up life (demo/), asked in Russian: each English sentence of test_answers.py, said in Russian.
SAID_IRENE = {
    "с кем я больше всего общалась": "Больше всего я переписывалась с Anna Berg: 1 240 сообщений. Дальше Leo Hart (1 122) и дедушка (821).",
    "с кем я больше всего общалась в 2024 году":
        "В 2024 году больше всего я переписывалась с Anna Berg: 187 сообщений. Дальше Leo Hart (173) и дедушка (145).",
    "с кем я меньше всего переписывался": "Меньше всего я переписывался с Sofia Lind: 111 сообщений. Дальше Daniel Ross (181) и мама (732). Групповые чаты не учитываются.",
    "кто мне писал больше всего в марте 2021":
        "В марте 2021 больше всего переписки у меня с Leo Hart: 39 сообщений. Дальше дедушка (18) и Anna Berg (17).",
    "сколько стран я посетила": "В моих поездках 4 страны: Польша, Португалия, Турция и Япония.",
    "сколько стран я посетила в 2025 году": "В 2025 году в моих поездках 1 страна: Япония.",
    "какая была моя последняя поездка": "Моя последняя поездка: Токио и Киото (Япония), 5–18 апреля 2025, 14 дней.",
    "самая короткая поездка": "Моя самая короткая поездка: Краков (Польша), 11–14 октября 2019, 4 дня.",
    "когда я последний раз ездила в Лиссабон": "Моя последняя поездка в Лиссабон: Лиссабон и Кашкайш (Португалия), 2–7 июля 2022, 6 дней.",
    "сколько поездок было в 2023 году": "В 2023 году у меня 1 поездка: Стамбул (Турция), 19–23 мая 2023, 5 дней.",
    "сколько книг я прочитала в 2023 году": "В 2023 году у меня 1 прочитанная книга: Pachinko by Min Jin Lee.",
    "сколько книг я прочитала": "У меня 6 прочитанных книг. Последняя: Kitchen by Banana Yoshimoto.",
    "сколько постов в 2021 году": "В 2021 году у меня 4 поста.",
    "сколько постов в фейсбуке": "У меня 11 постов в Facebook.",
    "сколько заметок в 2025 году": "В 2025 году у меня 2 заметки: Japan и Two weeks in Japan.",
    "сколько событий в календаре в 2021 году": "В 2021 году у меня 2 события в календаре: Anna's birthday party и Flight to Lisbon.",
    "сколько чатов с ИИ в 2023 году":
        "В 2023 году у меня 2 чата с ИИ: Explain color contrast rules simply и Toast for a grandfather's 90th birthday.",
    "сколько фото в 2025 году": "В 2025 году у меня 42 фотографии.",
    "сколько фотографий летом 2021": "С июня по август 2021 у меня 28 фотографий.",
    "сколько сообщений было в 2025 году": "В 2025 году в моих чатах 459 сообщений.",
    "сколько сообщений я написала Ане в 2020 году": "В 2020 году мы с Anna Berg написали друг другу 204 сообщения; по моим данным не видно, кто сколько написал.",
    "сколько сообщений с мамой в 2021 году": "В 2021 году мы с мамой написали друг другу 126 сообщений.",
    "когда я впервые написала Анне": "Первое сообщение между мной и Anna Berg: 7 января 2019.",
    "когда я последний раз писала Софии": "Последнее сообщение между мной и Sofia Lind: 24 августа 2025.",
    "когда мне было грустно": "С января 2023 по август 2025 года настроение отмечено 448 дней: «очень хорошо» 63, «хорошо» 182, «так себе» 106, «плохо» 84 и «ужасно» 13. Месяцы с самым низким настроением: декабрь 2023, январь 2025 и ноябрь 2023; лучшие месяцы: май 2023, июнь 2023 и апрель 2025.",
    "какое было настроение в прошлом году": "В 2025 году настроение отмечено 112 дней: «очень хорошо» 16, «хорошо» 48, «так себе» 26, «плохо» 19 и «ужасно» 3. Лучшие месяцы: апрель 2025 и март 2025; месяцы с самым низким настроением: январь 2025 и май 2025.",
    "как я себя чувствовала в мае 2024": "В мае 2024 я отметила настроение 14 дней, в основном «хорошо».",
    "хожу ли я меньше, чем раньше": "За последние 3 месяца с записями шагов, апрель 2025 – июнь 2025, в среднем 7 431 шаг в день. За 15 "
                                    "месяцев с записями до этого, январь 2024 – март 2025, в среднем 6 514 шагов. Это больше, чем раньше.",
    "стала ли я спать хуже, чем раньше": "За последние 3 месяца с записями сна, апрель 2025 – июнь 2025, я спала в среднем 7 ч 16 мин за "
                                         "ночь. За 15 месяцев с записями до этого, январь 2024 – март 2025, в среднем 7 ч 10 мин. Это "
                                         "примерно столько же, сколько раньше.",
    "в каком году я сделала больше всего фотографий": "Больше всего фотографий в 2021 году: 45.",
    "в каком году было больше всего постов": "Больше всего постов в 2019 и 2021 годах, по 4 в каждом.",
    "в каком году было больше всего сообщений": "Больше всего сообщений в моих чатах в 2021 году: 975. Дальше 2022 (837).",
    "сравни этот год с прошлым годом": "В 2025 году в моих записях 1 поездка, 2 заметки, 3 поста и 459 сообщений. В 2026 году пока ничего нет.",
}


def line(record):
    return ask.line(record)


# a life with moves, a trip over the end of a month and a job lost, said in Russian (russian.test.ts: MOVES, the same)
MOVES = [{"day": day, "kind": kind, "text": text} for day, kind, text in (
    ("2010-01", "home", "Home in Tver, Jan 2010 to Jul 2012"),
    ("2012-08", "home", "Home in Saint Petersburg, Aug 2012 to Mar 2022"),
    ("2022-04", "home", "Home in Tbilisi, Apr 2022 to Aug 2024"),
    ("2024-09", "home", "Home in Saint Petersburg, Sep 2024 to Dec 2026"),
    ("2017-09", "LinkedIn", "Started as Designer at Studio North"),
    ("2019-01", "LinkedIn", "Left Studio North"),
    ("2018-04-30", "trip", "Trip to Paris (France), Apr 30 – May 6, 2018, 7 days, 51 photos"),
    ("2018-05", "photos", "40 photos, taken in Paris (40)"),
    ("2023-02-01", "trip", "Trip to Bali (Indonesia), Feb 1–12, 2023, 12 days, 80 photos"),
    ("2026-11-03", "my note", "Уволили из «Севера»: Закрыли весь отдел."),
    ("2019-02", "LinkedIn", "Started as Дизайнер at Северная верфь"),
    ("2012-02-01", "person", "Мама: first message Feb 1, 2012, last message Dec 4, 2026, 5,113 messages"),
)]
SAID_MOVES = {
    "когда я переехала в Тбилиси": "Я переехала в Тбилиси в апреле 2022 года.",
    "когда я переехал в Питер": "Я переехал в Санкт-Петербург в августе 2012 года, и снова в сентябре 2024 года.",
    "когда мы переехали в Тбилиси": "Мой переезд в Тбилиси: в апреле 2022 года.",
    "когда я переехала в Тверь": "Мои данные начинаются в январе 2010 года, и мой дом уже был в Твери.",
    "when did we move to Tbilisi": "I moved to Tbilisi in April 2022.",
    "где я жила в 2015": "В 2015 году я жила в Санкт-Петербурге.",
    "где я была в мае 2018": "В мае 2018 у меня была поездка: Париж (Франция), 30 апреля – 6 мая 2018, 7 дней.",
    "where was I in May 2018": "In May 2018 I went to Paris (France), Apr 30 to May 6, 2018, 7 days.",
    "какой был мой лучший год": None,
    "какой был худший год": None,
    "what was my best year": None,
    "когда меня уволили": "3 ноября 2026, из моей заметки: «Уволили из «Севера»: Закрыли весь отдел».",
    "when did I live in Tbilisi": "I lived in Tbilisi from April 2022 to August 2024.",
    "what years did I live in Saint Petersburg": "I lived in Saint Petersburg from August 2012 to March 2022, then in Saint Petersburg since September 2024.",
    "when did I live in Paris": None,
    "когда я жила в Тбилиси": "С апреля 2022 по август 2024 мой дом был в Тбилиси.",
    "с какого года я живу в Питере": "С августа 2012 по март 2022 мой дом был в Санкт-Петербурге; с сентября 2024 года я живу в Санкт-Петербурге.",
    "when did I work at Studio North": "LinkedIn says I worked at Studio North as Designer from Sep 2017 to Jan 2019.",
    "what was my job at Studio North": "LinkedIn says I worked at Studio North as Designer from Sep 2017 to Jan 2019.",
    "кем я работаю в Северной верфи": "По LinkedIn, Северная верфь: Дизайнер, с февраля 2019 года.",
    "кем я работала в Газпроме": None,
    "how many messages with Mom": "Мама and I wrote 5,113 messages to each other.",
    "when did I last write to my mom": "The last message between Мама and me was on Dec 4, 2026.",
}
PLACE_IN = {
    "Saint Petersburg": "в Санкт-Петербурге",
    "New York": "в Нью-Йорке",
    "Nizhny Novgorod": "в Нижнем Новгороде",
    "France": "во Франции",
    "Bali": "на Бали",
    "Israel": "в Израиле",
    "Athens": "в Афинах",
    "South Africa": "в ЮАР",
    "Rostov-on-Don": "в Ростове-на-Дону",
    "Alanya": "в Аланье",
    "Выборг": "в Выборге",
    "Старый Оскол": "в Старом Осколе",
    "Горки Ленинские": None,
    "Cascais": "в Кашкайше",
    "Nowhere": None,
}


class Stems(unittest.TestCase):
    def test_case_forms_share_a_stem(self):
        self.assertGreaterEqual(sum(len(group.split()) for group in russian_life.FORMS), 60)
        for group in russian_life.FORMS:
            stems = {ask.stem(word.casefold()) for word in group.split()}
            self.assertEqual(len(stems), 1, f"{group}: {stems}")

    def test_different_words_keep_apart(self):
        self.assertGreaterEqual(len(russian_life.APART), 15)
        for pair in russian_life.APART:
            one, other = pair.split()
            self.assertNotEqual(ask.stem(one.casefold()), ask.stem(other.casefold()), pair)
        self.assertEqual(ask.stem("лето"), ask.stem("лет"))  # "лето" and "лет" may share: no harm in a search

    def test_yo_is_e(self):
        self.assertEqual(ask.words("на нём"), ask.words("на нем"))
        self.assertEqual(ask.words("Ёлка, ёж"), ask.words("елка, еж"))

    def test_words_every_object_has_are_just_words(self):
        """The phone once looked such words up in a plain object; they must stay strings, here and there."""
        for word in ("constructor", "tostring", "valueof", "hasownproperty", "__proto__"):
            self.assertIsInstance(ask.stem(word), str)
            self.assertTrue(all(isinstance(each, str) for each in ask.words(word)))
        found = FOUND + [{"day": "2020-01-01", "kind": "chat", "text": "Leo Hart: “constructor tostring valueof hasownproperty __proto__” Me: “ok”"}]
        self.assertEqual([record["day"] for record in ask.best(found, "constructr", 3, TODAY)], ["2020-01-01"])

    def test_the_tables_are_the_same_on_the_phone(self):
        typed = (ROOT / "mobile" / "src" / "core" / "words.ts").read_text(encoding="utf-8")
        self.assertEqual(re.search(r"export const NAMES_TEXT = `(.*?)`;", typed, re.S).group(1), words.NAMES_TEXT)
        self.assertEqual(re.search(r"export const PLACES_TEXT = `(.*?)`;", typed, re.S).group(1), words.PLACES_TEXT)
        self.assertEqual(re.search(r"export const TOWN_NAMES_TEXT = `(.*?)`;", typed, re.S).group(1), words.TOWN_NAMES_TEXT)
        self.assertEqual(re.search(r"const PLACES_IN_TEXT = `(.*?)`;", typed, re.S).group(1), words.PLACES_IN_TEXT)
        self.assertGreaterEqual(len(words.PLACES), 400)  # every country and about 280 cities

    def test_names_across_alphabets(self):
        for a, b in (("Лео", "Leo"), ("Анна", "Anna"), ("Анной", "Anna"), ("Даниэль", "Daniel"), ("Даниел", "Daniel"),
                     ("Александр", "Alexander"), ("Александр", "Aleksandr"), ("Наталья", "Natalia"), ("Юлия", "Julia"),
                     ("Дмитрий", "Dmitry"), ("Сергей", "Sergey"), ("Екатерина", "Yekaterina")):
            self.assertTrue(words.same_name(a, b), (a, b))
        for a, b in (("Лео", "Lee"), ("Мария", "Marina"), ("Анна", "Ivan"), ("Leo", "Leon")):
            self.assertFalse(words.same_name(a, b), (a, b))
        self.assertEqual(words.latin("лео"), "leo")
        self.assertEqual(words.cyrillic("sofia"), "софия")

    def test_plural(self):
        said = lambda n: f"{n} " + words.plural(n, "сообщение", "сообщения", "сообщений")  # noqa: E731
        self.assertEqual([said(n) for n in (1, 2, 5, 11, 21, 22, 112, 1122)],
                         ["1 сообщение", "2 сообщения", "5 сообщений", "11 сообщений", "21 сообщение", "22 сообщения",
                          "112 сообщений", "1122 сообщения"])
        self.assertEqual(words.thousands_ru(1240), "1 240")
        self.assertEqual(words.date("Apr 5–18, 2025"), "5–18 апреля 2025")
        self.assertEqual(words.date("Aug 28 – Sep 3, 2021"), "28 августа – 3 сентября 2021")
        self.assertEqual(words.date("Dec 30, 2021 – Jan 2, 2022"), "30 декабря 2021 – 2 января 2022")


class RussianLife(unittest.TestCase):
    def setUp(self):
        # a test before this one may have switched the days to this computer's clock (days_by_this_clock); here it is London's, as in a new process
        was = (selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here)
        selfkeeper.BY_THIS_CLOCK, selfkeeper.copying.day_here = False, None
        self.addCleanup(lambda: (setattr(selfkeeper, "BY_THIS_CLOCK", was[0]), setattr(selfkeeper.copying, "day_here", was[1])))

    def best(self, question, limit=3):
        return [line(record) for record in ask.best(FOUND, question, limit, TODAY)]

    def test_each_question_finds_its_record_first(self):
        for question, first in FIRST.items():
            self.assertEqual(self.best(question, 1), [first], question)

    def test_the_testers_findings(self):
        # 1. word endings: "озеро" finds "к озеру", "Аня" finds "с Аней"
        self.assertIn("Jun 7, 2020 · my note · Ездила на нём к озеру с Аней", self.best("Аня"))
        # 3. places by their Russian names, in every case, and the English name finds a Russian note
        for question in ("что я делала в Лиссабоне", "гуляла по Лиссабону"):
            self.assertIn("Aug 10, 2024 · trip · Trip to Lisbon, Sintra (Portugal), Aug 10–17, 2024, 8 days, 64 photos", self.best(question), question)
        self.assertIn("Apr 18, 2025 · my note · Япония: Хочу вернуться в Киото осенью.", self.best("Japan"))
        self.assertEqual(self.best("был ли я когда-нибудь в Перу", 30), [])  # Peru is in no record, in either language
        # 4. "Leo" finds what is written about Лео, and Лео finds Leo Hart
        self.assertIn("Nov 3, 2026 · diary · Гуляли с Лео по набережной, было очень тепло.", self.best("Leo"))
        # 5. "who did I talk to most" in Russian gets the messages lines, like the English question
        self.assertEqual({line_.split(" · ")[1] for line_ in self.best("с кем я больше всего общалась в 2022 году")}, {"messages"})
        # typos are read as the word of the records one letter away
        self.assertEqual(ask.corrected(FOUND, "велосипид", TODAY)[1], [("велосипид", "велосипед")])

    def test_a_name_decides(self):
        """7. A question that names a person: the records that name them come before one that only shares a word."""
        mother = "Mar 13, 2022 · Facebook post · С днём рождения, мама! Люблю тебя."
        anna = self.best("когда день рождения Анны", 5)
        self.assertNotIn(mother, anna[:3])
        self.assertTrue(all("Ани" in found or "Анечка" in found or "Аня" in found for found in anna[:2]), anna)
        # and in English, on Irene's life, where Anna Berg is written in Latin letters
        irene = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        lines = [line(record) for record in ask.best(irene, "когда день рождения Анны", 3, TODAY)]
        self.assertTrue(lines[0].startswith("Jan 7, 2019 · person · Anna Berg"), lines)
        self.assertNotIn("May 9, 2021 · Facebook post · С днём рождения, мама! Happy birthday, Mom.", lines)

    def test_recently_as_in_english(self):
        """8. "недавно" is "recently": the last three months, the notice, and the latest records when nothing is from then."""
        self.assertEqual(ask.asked_time("недавно", TODAY), "октябрь–декабрь 2026")
        self.assertEqual(self.best("недавно", 2), ["Oct 12, 2026 · diary · Устала, но вечер с Пикселем на подоконнике всё спас.",
                                                   "Nov 3, 2026 · diary · Гуляли с Лео по набережной, было очень тепло."])
        irene = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        for russian, english in (("что я делала недавно", "what have I been up to recently"), ("недавно", "recently")):
            self.assertEqual(ask.search(irene, russian, 30, TODAY), ask.search(irene, english, 30, TODAY))
            self.assertEqual(ask.data_ends(irene, russian, TODAY), "август 2025")
        shown = ask.answer(irene, "что я делала недавно", today=TODAY)
        self.assertTrue(shown.startswith("Ничего нет за октябрь–декабрь 2026 года. Мои данные заканчиваются в августе 2025 года. "
                                         "Вот самые последние записи.\n(без ИИ)"), shown)

    def test_times_in_russian(self):
        spans = lambda question: ask.dates_in(question, TODAY)[2]  # noqa: E731
        self.assertEqual(spans("весной 2024"), [("2024-03", "2024-05")])
        self.assertEqual(spans("летом 2023 года"), [("2023-06", "2023-08")])
        self.assertEqual(ask.dates_in("что было в мае 2023", TODAY)[:2], ({"2023"}, {5}))
        said = lambda question: ask.asked_time(question, TODAY)  # noqa: E731
        self.assertEqual(said("куда я ездила прошлым летом"), "июнь–август 2026")
        self.assertEqual(said("в прошлом году"), "2025 год")
        self.assertEqual(said("в декабре 2025"), "декабрь 2025")
        self.assertEqual(said("с 2023 года"), "2023–2026 годы")
        self.assertEqual(said("что я делала на Новый год"), "январь")
        self.assertEqual(said("прошлой зимой"), "декабрь 2025 – февраль 2026")

    def test_gender_of_the_question(self):
        self.assertEqual(ask.gender("с кем я больше всего общалась"), "f")
        self.assertEqual(ask.gender("с кем я больше всего общался"), "m")
        self.assertIsNone(ask.gender("кто мне писал больше всего"))  # the verb is theirs
        self.assertIsNone(ask.gender("сколько стран в моих поездках"))
        self.assertIsNone(ask.gender("как дела у Лео"))
        # a town, a name or a thing that ends like a verb
        for nobody in ("в Стамбул когда летали", "что было до Стамбула", "кто такая Людмила", "какие там правила"):
            self.assertIsNone(ask.gender(nobody), nobody)
        self.assertEqual(ask.gender("когда я ездила на Урал"), "f")
        self.assertEqual(ask.gender("когда я начала бегать"), "f")

    def test_each_shape_in_russian(self):
        for question, said in SAID.items():
            found = ask.summary(FOUND, question, TODAY)
            self.assertEqual(found and found["text"], said, question)
        irene = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        for question, said in SAID_IRENE.items():
            found = ask.summary(irene, question, TODAY)
            self.assertEqual(found and found["text"], said, question)
        self.assertEqual(ask.summary(FOUND, "когда я была в Японии", TODAY)["text"], "Я была в Японии 5–18 апреля 2025.")
        for question in ("Лео", "недавно", "что я делала на Новый год"):
            self.assertIsNone(ask.summary(FOUND, question, TODAY), question)

    def test_when_i_moved_and_a_month_a_trip_ended_in(self):
        for question, said in SAID_MOVES.items():
            found = ask.summary(MOVES, question, TODAY)
            self.assertEqual(found and found["text"], said, question)

    def test_a_place_after_in(self):
        for name, said in PLACE_IN.items():
            self.assertEqual(words.place_in(name), said, name)

    def test_the_answer_in_russian(self):
        shown = ask.answer(FOUND, "с кем я больше всего общалась в 2022 году", today=TODAY)
        self.assertTrue(shown.startswith("По моим числам (без ИИ): В 2022 году больше всего я переписывалась с Leo Hart"))
        self.assertIn("Подходящие записи (без ИИ):\n  Jan 2022 · messages", shown)


if __name__ == "__main__":
    unittest.main()
