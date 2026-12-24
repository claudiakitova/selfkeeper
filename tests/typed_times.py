"""Times as people type them, and how Ask reads each of them on December 13, 2026: test_ask.py checks them, and the phone
gets the same ones to read (mobile/scripts/make_fixtures.py)."""

TODAY = "2026-12-13"
READ = {
    # May is a month where a month stands, and a word or a name elsewhere
    "How was May 2025?": "May 2025",
    "April and May 2025": "April 2025 and May 2025",
    "How was May?": "May",
    "What did I do in late May?": "May",
    "5 May 2023": "May 2023",
    "What may 2027 bring?": "2027",
    "What did I write to May in 2025?": "2025",
    "May I ask what I did in 2021?": "2021",
    "Is May alive?": None,
    # from one time to another, however it is typed
    "How many trips did I take from 2019 to 2021?": "2019 to 2021",
    "between 2019 and 2021": "2019 to 2021",
    "2019-2021": "2019 to 2021",
    "from 2021 to 2019": "2019 to 2021",
    "What happened in 2019 and 2021?": "2019 and 2021",
    "from 2019 to now": "2019 to 2026",
    "April to June 2025": "April to June 2025",
    "from November to February 2025": "November 2024 to February 2025",
    "from April 2024 to 2025": "April 2024 to December 2025",
    "from April to June": "April, May and June",
    "between April 10 and April 15, 2025": "April 2025",
    "from 9 to 5": None,
    # two times to compare stay two
    "How did my mood change from 2024 to 2025?": "2024 and 2025",
    "compare 2019-2021 vs 2022-2024": "2019 to 2021 and 2022 to 2024",
    "December 2025 and January 2026": "December 2025 and January 2026",
    # a month, a season or a holiday beside its year
    "in April last year": "April 2025",
    "last year in the fall": "September to November 2025",
    "in summer in 2023": "June to August 2023",
    "Christmas two years ago": "December 2024",
    "in April the year before last": "April 2024",
    "How many times did I fall last year?": "2025",
    "Did I fall in 2023?": "2023",
    # since, after, and ten years at once
    "since May 2023": "May 2023 to December 2026",
    "since April": "April to December 2026",
    "How have I been since last summer?": "June to December 2026",
    "How has my sleep changed since last year?": "2025 to 2026",
    "after 2022": "2023 to 2026",
    "What did I do in the 2010s?": "2010 to 2019",
    # the same in Russian
    "Сколько поездок было с 2019 по 2021?": "2019–2021 годы",
    "между 2019 и 2021": "2019–2021 годы",
    "с апреля по июнь 2025": "апрель–июнь 2025",
    "с мая 2023 года": "май 2023 – декабрь 2026",
    "с прошлого лета": "июнь–декабрь 2026",
    "в 2010-х": "2010–2019 годы",
    "в апреле прошлого года": "апрель 2025",
    "в прошлом году в апреле": "апрель 2025",
    "Как изменилось моё настроение с 2024 по 2025?": "2024 год и 2025 год",
    "сравни этот год с прошлым годом": "2026 год и 2025 год",
    "Кого я поздравила с 8 марта?": "март",
}
