#!/usr/bin/env python3
"""Writes the answers the Python toolkit gives, for the phone app's tests to check against.

    python3 mobile/scripts/make_fixtures.py

The phone app's places, dates, timeline, export readers, Ask, How I think and the twin are a port of toolkit/selfkeeper.
These fixtures are what the original says for thousands of locations, made-up years of travel, every format its own
tests check, the demo person's exports, the questions asked about her and the messages sent to her twin, so a test fails
the moment the two disagree; and the same for a small made-up life in Russian (tests/russian_life.py). Run it again after
changing places.py, selfkeeper.py, ask.py, answers.py, words.py, think.py or twin.py, and commit the result.
"""
import base64
import csv
import gzip
import io
import json
import random
import sys
import tempfile
import zipfile
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
import ask  # noqa: E402
import direct  # noqa: E402
import irene_2025  # noqa: E402
import newer_life  # noqa: E402
import russian_life  # noqa: E402
import typed_times  # noqa: E402
import words  # noqa: E402
import think  # noqa: E402
import twin  # noqa: E402
import well  # noqa: E402
import selfkeeper  # noqa: E402
import places  # noqa: E402

OUT = ROOT / "mobile" / "tests" / "fixtures"
IRENE = irene_2025.folder()  # her life until August 2025, which exact answers are checked on; demo-now is the demo as it is
RNG = random.Random(20261130)


def towns():
    """Locations everywhere: random points, points near real towns (where the "near" and "best explains" rules
    decide), the poles, the date line, (0, 0), and exact ties that Python rounds to even."""
    places.load()
    points = [(52.52, 13.40), (38.72, -9.14), (41.01, 28.98), (35.68, 139.69), (50.06, 19.94), (0.0, 0.0), (0.005, -0.004),
              (89.9, 10.0), (-85.0, 45.0), (60.0, 25.0), (59.99, 25.0), (-60.0, -70.0), (64.1, -21.9), (78.2, 15.6),
              (12.25, -33.75), (-12.25, 33.75), (0.25, -150.75), (-45.75, -120.25), (65.0, 179.9), (-17.7, -179.95),
              (51.5, -0.12), (40.7, -74.0), (-33.9, 151.2), (55.75, 37.62), (48.85, 2.35), (45.46, 9.19), (52.37, 4.9)]
    points += [(RNG.uniform(-90, 90), RNG.uniform(-180, 180)) for _ in range(1200)]
    for _ in range(1600):
        name, lat, lon, _, _ = RNG.choice(places._towns)
        reach = RNG.choice([0.05, 0.3, 0.8, 1.6])
        points.append((max(-90.0, min(90.0, lat + RNG.uniform(-reach, reach))), lon + RNG.uniform(-reach, reach)))
    cases = []
    for lat, lon in points:
        lat, lon = round(lat, 5), round(lon, 5)
        found = places.town_at(lat, lon)
        cases.append({"lat": lat, "lon": lon, "found": None if found is None else {"name": found[0], "country": found[1], "km": found[2]},
                      "label": places.place_label(lat, lon), "name": selfkeeper.place_name(lat, lon)})
    return cases


TOWNS = ["Berlin", "Lisbon", "Porto", "Krakow", "Istanbul", "Tokyo", "Kyoto", "Sintra", "Cascais", "Potsdam", "Leipzig",
         "Hamburg", "Vienna", "Prague", "Barcelona", "Rome", "Naples", "Athens", "Oslo", "Reykjavík"]


def scenario(seed):
    """A made-up life: homes that change now and then, everyday days at home, trips, and some days in two towns."""
    rng = random.Random(seed)
    start = date(rng.randint(2008, 2018), rng.randint(1, 12), 1)
    home = rng.choice(TOWNS)
    by_place = defaultdict(dict)
    day = start
    end = start + timedelta(days=rng.randint(150, 700))
    while day < end:
        if rng.random() < 0.004:
            home = rng.choice(TOWNS)  # a move
        if rng.random() < 0.02:  # a trip, maybe to a few towns
            for _ in range(rng.randint(1, 3)):
                town = rng.choice(TOWNS)
                for _ in range(rng.randint(1, 12)):
                    by_place[town][day.isoformat()] = by_place[town].get(day.isoformat(), 0) + rng.randint(0, 9)
                    day += timedelta(days=1)
                if rng.random() < 0.5:
                    day += timedelta(days=rng.randint(0, 6))
            continue
        if rng.random() < 0.35:
            by_place[home][day.isoformat()] = by_place[home].get(day.isoformat(), 0) + rng.randint(0, 6)
            if rng.random() < 0.05:
                other = rng.choice(TOWNS)
                by_place[other][day.isoformat()] = by_place[other].get(day.isoformat(), 0) + rng.randint(1, 3)
        day += timedelta(days=rng.randint(1, 9) if rng.random() < 0.2 else 1)
    told = []
    if rng.random() < 0.6:
        year = start.year + rng.randint(0, 3)
        told.append((rng.choice(TOWNS), str(year) if rng.random() < 0.3 else f"{year}-{rng.randint(1, 12):02d}",
                     rng.choice(["", str(year + 1), f"{year + 2}-{rng.randint(1, 12):02d}", f"{year + 1}-03-15"])))
    notes = sorted((date.fromordinal(rng.randint(start.toordinal(), end.toordinal())).isoformat()[:rng.choice([4, 7, 10, 10])],
                    f"note {n}" if n % 3 else f"note {n} about the trip") for n in range(rng.randint(0, 12)))
    told_trips = []  # days I say were one trip, some with a note
    for _ in range(rng.randint(0, 3)):
        first = date.fromordinal(rng.randint(start.toordinal(), end.toordinal()))
        told_trips.append((first.isoformat(), (first + timedelta(days=rng.randint(5, 40))).isoformat(), rng.choice(["", "one trip"])))
        if rng.random() < 0.5:  # and another right after it
            first = date.fromisoformat(told_trips[-1][1]) + timedelta(days=rng.randint(1, 3))
            told_trips.append((first.isoformat(), (first + timedelta(days=rng.randint(3, 20))).isoformat(), rng.choice(["", "the next trip"])))
    return by_place, told, notes, told_trips


def journeys():
    cases = []
    for seed in range(30):
        by_place, told, notes, told_trips = scenario(seed)
        if not by_place:
            continue
        cases.append({
            "daysByPlace": [[place, list(days.items())] for place, days in by_place.items()],
            "told": [{"place": p, "from": f, "until": u} for p, f, u in told],
            "notes": [list(note) for note in notes],
            "told_trips": [list(trip) for trip in told_trips],
            "visits": places.visits(by_place),
            "homes": list(places.homes(by_place, told).items()),
            "trips": places.trips(by_place, told, notes, told_trips),
        })
    return cases


def dates():
    days = ["2019-03-14", "2021-08-13", "2021-08-21", "2021-08-28", "2021-09-03", "2021-12-30", "2022-01-02", "2000-02-29", "1987-07-04"]
    return {"when": {value: selfkeeper.when(value) for value in days + ["2019-03", "2019", "1999-12"]},
            "span": [[a, b, selfkeeper.span(a, b)] for a in days for b in days if a <= b]}


def demo_photos():
    """The demo person's photos (Google Takeout, with .json next to each) as the phone would see them: a day and a place.
    What the page makes of them: photos and places by month, and trips with her own notes."""
    exports = IRENE
    photos, life = [], selfkeeper.Life([])
    with zipfile.ZipFile(exports / "takeout-20250901T000000Z-001.zip") as archive:
        names = set(archive.namelist())
        for name in sorted(names):
            if not name.endswith(".jpg") or name + ".json" not in names:
                continue
            sidecar = json.loads(archive.read(name + ".json"))
            day, lat, lon = selfkeeper.photo_info(name, None, sidecar)
            photos.append({"id": name.rsplit("/", 1)[1], "day": day, "lat": lat, "lon": lon})
            life.photo(day, lat, lon)
    notes = []
    for row in csv.DictReader(io.StringIO((exports / "my_events.csv").read_text(encoding="utf-8"))):
        notes.append({"date": row["date"], "title": row["title"], "note": row["note"]})
    trips = places.trips(life.located, [], sorted((note["date"], note["title"]) for note in notes))
    return {"photos": photos, "notes": notes,
            "months": {month: {"photos": life.photos[month], "places": list(life.places[month].items())} for month in sorted(life.photos)},
            "trips": trips, "homes": list(places.homes(life.located).items())}


def dump(life):
    """What the files said, every list and count in its order: the toolkit's snapshot without its header and photo counts."""
    data = selfkeeper.snapshot(life)
    for key in ("lifekeeper", "version", "made", "photo_months", "countries"):
        data.pop(key)
    return data


def demo_snapshot():
    """The demo person's snapshot, as the toolkit writes it for the iPhone app (the date it was made is fixed)."""
    return dict(selfkeeper.snapshot(selfkeeper.build(IRENE, [])), made="2026-01-01")


def formats():
    """Every case the toolkit's own format tests check (tests/test_page.py and tests/test_more_sources.py, and the small ones of tests/test_newer.py): the
    files each test writes, and what the toolkit read from them. The tests are run with selfkeeper.build watched, so new tests are picked up by themselves."""
    import unittest
    sys.path.insert(0, str(ROOT / "tests"))
    import test_more_sources
    import test_newer
    import test_page
    cases, current, real_build = [], [None], selfkeeper.build

    def watched(root, me):
        life = real_build(root, me)
        files = {str(path.relative_to(root)).replace("\\", "/"): base64.b64encode(path.read_bytes()).decode()
                 for path in sorted(Path(root).rglob("*")) if path.is_file()}
        cases.append({"test": current[0], "me": list(me), "files": files, "life": dump(life)})
        return life

    selfkeeper.build = watched
    try:
        for test in (test for tests in (test_page.Formats, test_newer.Small, test_more_sources.Sources) for test in unittest.defaultTestLoader.loadTestsFromTestCase(tests)):
            current[0] = test.id().rsplit(".", 1)[-1]
            result = unittest.TestResult()
            test.run(result)
            if result.errors or result.failures:
                raise SystemExit(f"{current[0]} failed: {(result.errors or result.failures)[0][1]}")
    finally:
        selfkeeper.build = real_build
    return cases


def newer():
    """Copies that overlap (tests/newer_life.py: everything): each copy's files once, and what the toolkit makes of the
    copies that are read together."""
    copies, cases = newer_life.everything()
    out = []
    for name, order in cases.items():
        with tempfile.TemporaryDirectory() as folder:
            for n, copy in enumerate(order):
                for path, data in copies[copy].items():
                    path = Path(folder) / f"{n} {copy}" / path
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(data.encode("utf-8"))
            life = selfkeeper.build(folder, [])
        out.append({"name": name, "copies": order, "life": dump(life)})
    with tempfile.TemporaryDirectory() as folder:
        for path, data in copies["june"].items():
            path = Path(folder) / path
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data.encode("utf-8"))
        june = selfkeeper.build(folder, [])
    return {"copies": copies, "cases": out, "june snapshot": dict(selfkeeper.snapshot(june), made="2026-06-14")}


def demo_now():
    """The demo as it is today, read whole."""
    return demo_life(ROOT / "demo" / "exports")


def demo_life(folder=IRENE):
    """The demo person's whole folder of exports, as the toolkit reads it: everything the files say, and her trips."""
    life = selfkeeper.build(folder, [])
    return {"life": dump(life), "trips": life.trips,
            "months": {month: {"photos": life.photos[month], "places": list(life.places[month].items())} for month in sorted(life.photos)}}


QUESTIONS = [
    "When did I meet Leo?", "When did I move in with Leo?", "When did I adopt Pixel?", "When did Grandpa turn 90?",
    "When did I start at the bookshop?", "When was my first design job?", "What happened in 2021?", "What did I do in March 2021?",
    "What did I do last May?", "What did I listen to in August 2021?", "How did I feel in May 2024?",
    "How did I feel when I started the design course?", "Who did I talk to most in 2024?", "When did I first talk to Anna Berg?",
    "When was my trip to Japan?", "When did I go to Lisbon?", "Photos from Kraków", "What books did I read?",
    "What did I watch in 2023?", "How many hours did I work in 2024?", "What did I search for in March 2022?",
    "Когда я познакомилась с Лео?", "Когда у мамы день рождения?", "Что было в мае 2023?", "Did I ever go to Mars?",
    "Why did I leave Studio Kran?", "When did I leave Studio Kran?", "Почему я ушла из Studio Kran?", "How come I moved in with Leo?",
    "Where are my keys?", "What did I tell Leo about dinner?", "Did Grandpa's knee get better?", "Что я писала маме про вечер?", "Что я обещала?",  # her chats answer these
    "where did I go on vacation last summer?", "when was I in Japan", "Where did I travel in the summer of 2023?",  # everyday words
    "Where was I in summer 2021?", "What did I watch last year?", "How did I sleep last winter?", "What music did I listen to 2 years ago?",
    "Who did I talk to this year?", "What did I write down about Japan?", "What photos did I take last month?",
    "How did I feel in the spring of 2024?", "Show me the books I read", "Куда я ездила прошлым летом?", "Что я делала 3 года назад?",
    "am I sleeping worse than I used to?", "was I happy last year?", "what was going on with me two summers ago?",  # a tester's
    "how did I end up being friends with Anna?", "Who did I talk to in March 2021?", "did i ever go to mars", 'Did I read "War and Peace"?',
    "How have I been sleeping lately?", "Was I stressed in the spring of 2024?", "Was I tired in May 2024?",  # more everyday phrasings
    "How many steps did I walk in April 2025?", "What did I do the year before last?", "Who did I talk to a couple of years ago?",
    "When did I last talk to Sofia?", "Was I more active since 2025?", "Did I see Grandpa recently?", "What did I do in the last 3 years?",
    "Как я спала в прошлом году?", "Что было позапрошлым летом?", "Что я делала два года назад?", "Мне было грустно недавно?",
    "What did I do last week?", "How was I yesterday?", "the summer before last", "Was I lonely in 2020?",
    # what seven testers asked, word for word: a sentence from the numbers, or better lines
    "who do i text the most", "what was my last trip", "what did I do last Christmas", "who did I talk to least",
    "which year did I take the most photos", "how many countries have I been to", "how many books did I read in 2023",
    "how many messages did I send Anna in 2020", "when was I happiest", "what happened", "what have I been up to recently",
    "when did I get my cat?", "when was i sad", "lisbn", "what did i do for my bday", "did i ever go to brazil",
    "How does this year compare with last year?",
    # more of the same shapes and words
    "who did I talk to least in 2025", "what was my longest trip", "what was my shortest trip", "how many trips did I take in 2023",
    "how many photos did I take in 2025", "how many posts did I write in 2021", "how many facebook posts did I write",
    "how many AI chats did I start in 2023", "how many calendar events in 2021", "how many msgs with mum in 2021",
    "when did I last text my mum", "which year did I post the most", "which year did I text the most", "do I walk less than before",
    "How do 2024 and 2023 compare?", "when did I last go to Lisbon", "when was I happiest in 2023", "what was my last trip with Leo",
    "mvoe", "what's new", "what did I do last Halloween", "what did I do on New Year's Eve 2023", "Что я делала на Новый год?",
    "в прошлое Рождество", "have I ever been to Peru", "Did I ever go to Brazil?", "what did I do in 2010", "pics from lisbon",
    'what did I do on "first day"',
    # round 7 testers' confident wrong tops, word for word (round 8 answers them)
    "where was I born", "где я родился", "where did I grow up", "what is my mom's name", "when did I last see Leo",
    "when did I last see grandpa", "who is my best friend", "which month did I take the most photos", "where did I work",
    "где я работаю", "what was my best month", "какой был мой самый счастливый месяц", "how many people are in my life",
    "why did I feel so bad in november", "what did I do on this day", "в каком месяце больше всего фото",
    # what a whole time was like, and "like" that is no word to search for
    "What was my 2025 like?", "how was last year", "2019", "my 2021 recap", "how was summer 2022", "what was April 2025 like", "my year in review",
    "tell me about 2023", "what was 2010 like", "how was my trip in 2025", "what was Japan like", "what does Leo like", "Каким был 2019 год?", "итоги 2022",
    # a stretch of time, two times in one question, and how something changed
    "How many trips did I take from 2019 to 2021?", "How many photos did I take in April last year?", "How many books did I read from 2022 to 2024?",
    "How many messages did I send Anna between 2020 and 2022?", "How many people did I write to in the 2010s?", "How was from April to June 2025?",
    "How did I sleep in 2024 and 2025?", "Did I sleep better in 2024 or 2025?", "Did I go on more trips in 2021 or 2022?", "Compare my steps in 2024 and 2025",
    "How has my sleep changed?", "How has my mood changed since 2023?", "How did my mood change from 2023 to 2024?", "How are 2024 and 2025 different?",
    "What changed between 2023 and 2024?", "When did I change jobs?", "Did I change jobs in 2024?", "Why did I change jobs?",
    "Was I happy when I changed jobs?", "Was I happy when Pixel came?", "Как изменился мой сон?", "Как изменилось моё настроение с 2023 по 2024?",
    "Чем 2024 отличается от 2025?", "Сколько поездок было с 2019 по 2021?", "Когда я сменила работу?", "Сколько фото я сделала в апреле прошлого года?",
    "Who did I talk to in 2021?", "Who did I talk to from 2019 to 2021?", "Who did I write to in the 2010s?", "Who do I talk to?",
    "С кем я общалась в 2021?", "С кем я чаще всего общаюсь?", "Кому я чаще всего пишу?", "Кто мне чаще всего пишет?", "С кем была переписка в 2019?", "Кому я писал в марте 2021?",
    # two times, two people and the years side by side
    "Which year did I travel most?", "Which year did I travel the least?", "Which year did I sleep the most?", "Which year did I sleep worst?",
    "Which year did I walk the most?", "In which year was I happiest?", "What was my happiest year?", "What was my best year?",
    "What was my worst year?", "Which year was the hardest?", "Which year did I take the most photos?", "Which year did I write the most messages?",
    "Which year did I talk to Anna the most?", "When did I talk to Anna the most?", "Did I talk to Mom more this year than last year?",
    "Do I talk to Leo less than last year?", "Do I talk to Mom less than before?", "Am I talking to Anna less?",
    "Did I text Leo more in 2021 or 2022?", "Did I talk to Anna or Leo more?", "Who do I talk to more, Anna or Leo?",
    "Do I travel more than last year?", "Did I travel more this year than last year?", "Am I sleeping better than last year?",
    "Do I walk less than in 2024?", "Did I take more photos this year than last year?", "Did I sleep better this summer than last summer?",
    "Am I more active than last year?", "Was this year better than last year?", "Is this year better than last year?", "Was 2025 better than 2024?",
    "Was 2025 a good year?", "Was this a good year?", "How does this year compare to last year?", "Я сплю меньше, чем в прошлом году?",
    "Я стала больше ходить, чем в прошлом году?", "Я счастливее, чем в прошлом году?", "В каком году я больше всего путешествовала?",
    "В каком году я больше всего ходила?", "В каком году я спала лучше всего?", "Какой год был самым счастливым?", "Какой был мой лучший год?",
    "С Анной я больше общалась в 2024 или 2025?", "Was 2024 a hard year?", "Has this been a good year?",
    "Which year did I talk to Leo Hart the most?", "Do I write to Anna less than in 2021?", "Am I walking more?",
    "Did I talk to Mom or Grandpa more in 2021?", "Was my mood better in 2024 than in 2023?", "How's my sleep compared to last year?",
    "Do I take more photos than last year?", "С мамой я общаюсь меньше, чем в прошлом году?", "Я стала меньше общаться с Лео?",
    "С кем я больше общаюсь, с Анной или с Лео?", "2025 был хорошим годом?", "2025 был лучше, чем 2024?", "Как мой сон по сравнению с прошлым годом?",
    "В каком году я больше всего общалась с Анной?", "Какой год был самым тяжёлым?", "В каком году я меньше всего путешествовала?",
    "When did I talk to Leo the most?", "Which month did I text Mom the most?", "Did I travel more this summer than last summer?",
    "Я больше ходила этим летом, чем прошлым летом?", "Был ли 2025 лучше 2024?", "Did I write to Sofia more in 2024 or 2025?",
    "What happened one year later?", "How many years did I live in Lisbon?",
    "Do I talk to Daniel less than last year?", "Did I talk to Leo more in 2019 or 2020?", "С Daniel я общаюсь меньше, чем в прошлом году?", "Do I talk to Daniel less?",
    "С Daniel я общаюсь меньше?", "Did I travel more this winter than last winter?", "Did I sleep better in the summer of 2024 or 2025?",
    # did I, how often, and when the most
    "Did I talk to Leo in 2022?", "Did I talk to Daniel in 2025?", "Did I write to Anna last month?", "Have I talked to Mom this month?",
    "Did I text Leo yesterday?", "When did I last talk to Daniel?", "How often do I talk to Mom?", "How often do I write to Leo?",
    "Did I ever talk to Daniel in 2020?", "Я общалась с Анной в 2022?", "Как часто я пишу маме?", "How many messages with Daniel in 2025?",
    "How many messages with Leo in 2019?", "How happy was I in 2024?", "Which month did I sleep the least?", "Which month did I walk the most?",
    "When did I take the most photos?", "Which month did I take the most photos?", "Was I happy in 2024?", "How was my mood in 2024?",
    "Was I sad in 2024?", "Was I happy last month?", "How was my mood last month?", "Am I happy?", "Was I happy in Lisbon?",
    "Was I happier before Berlin?", "Как у меня было настроение в 2024?", "Я была счастлива в 2024?", "Which month did I sleep the best?",
    "When did I sleep best?", "When did I walk the most?", "Which month did I walk the least?", "When did I walk the least?",
    "В каком месяце я больше всего ходила?", "В каком месяце я спала хуже всего?", "Когда я больше всего ходила?",
    "Когда я сделала больше всего фото?", "In which month did I take the most photos in 2025?", "When did I take the most photos in 2025?",
    "When did I travel most?", "When did I last travel?", "How often do I travel?", "How often did I walk more than 10,000 steps?",
    "How often do I write to Mom?", "How often did I talk to Grandpa in 2022?", "How often do Leo and I talk?", "Do I talk to Leo often?",
    "Do I talk to Mom a lot?", "Have I talked to Anna recently?", "Did I write to Sofia this year?", "Did I talk to Sofia last year?",
    "Did I talk to Leo last summer?", "Did I message Anna in March 2024?", "Did Leo write to me in 2022?", "Did Mom write to me this month?",
    "What did I write to Mom in 2021?", "What did Leo and I talk about in 2022?", "Did I talk to Leo last week?", "Did I talk to Leo on May 3, 2022?",
    "Как часто мы с Анной переписываемся?", "Мы с Лео переписывались в 2022 году?", "Do I still talk to Daniel?", "Have I ever talked to Daniel?",
    "О чём мы с Анной говорили в 2022?", "О чём мы переписывались с Лео?", "Чем я занималась в 2022?",
    # how long, how many cities, what makes me happy
    "Is my sleep getting better?", "Who is my favorite band?", "What makes me happy?", "What was the hardest month of 2024?",
    "How long have I known Leo?", "How long have Anna and I been friends?", "Who was I closest to in 2021?", "How many cities have I been to?",
    "What did I do this fall?", "What did I do last summer?", "What did I do in the summer of 2024?", "What did I do last fall?",
    "Сколько лет я знаю Лео?", "Как давно мы знакомы с Анной?", "Что делает меня счастливой?", "Какая у меня любимая группа?",
    "В скольких городах я была?", "What makes me sad?", "Что меня радует?", "What was the best month of 2024?", "Какой месяц был лучшим в 2024?",
    "Which cities did I visit in 2025?", "How long have Leo and I been together?", "Who is my favorite singer?", "What did I do in fall 2020?",
    "What was my hardest month last year?", "How long have I known Daniel?", "Is my sleep getting worse?", "What makes Leo happy?",
    "What's my job?", "What is my work?", "Tell me about my job", "What about my work?", "Расскажи о моей работе", "Что ты знаешь о моей работе?", "Какая у меня работа?",
    "How much did I sleep last night?", "Сколько я спала прошлой ночью?", "Did I talk to Leo last night?", "What did we do on the last night of the trip?",
    "How many trips did I take before 2023?", "What did I do before 2021?", "How did I sleep before 2024?", "Did I walk more before 2025 or after 2024?",
    "When did I leave my job?", "Why did I leave my job?", "Why did I quit my job?", "When did I start my new job?", "Когда я ушла с работы?", "Почему я ушла с работы?", "Почему я уволилась?",
    "What did I do before 2010?", "Сколько поездок было до 2023 года?", "Как я спала до 2024 года?", "Куда я ездила до мая 2022 года?",
    # a town typed without its accents, the first and the last time in one, and a month without a year
    "How often did I go to Krakow?", "How many times have I been to Krakow?", "When was my last trip to Krakow?", "my first time in Lisbon",
    "the first time in Istanbul", "my last time in Krakow", "когда я в первый раз была в Лиссабоне", "last book i read", "Where was I in May?",
    "Did Leo and I write in 2023?", "сколько сообщений с Лео в 2023 году",
]
TODAY = "2026-12-13"  # "last summer" and the like are read as of this day, so the fixtures stay the same


def read_time(question, today):
    """The years, the months and the spans Ask reads in a question, and the time it names."""
    years, months, spans = ask.dates_in(question, today)
    return sorted(years), sorted(months), [list(span) for span in spans], ask.asked_time(question, today)


def asked(found, questions, today):
    """What Ask makes of each question on a list of records: the words and dates it reads, the records it finds (by their
    place in the list), its typos, the time it names, and the sentence from the records' numbers with the records behind it."""
    place = {id(record): n for n, record in enumerate(found)}
    numbered = lambda records: [place[id(record)] for record in records]  # noqa: E731
    out = []
    for question in questions:
        years, months, spans, time = read_time(question, today)
        chosen = ask.search(found, question, today=today)
        said = ask.summary(found, question, today)
        out.append({"question": question, "words": ask.words(question), "years": years, "months": months,
                    "spans": spans, "found": numbered(chosen),
                    "closest": numbered(ask.search(found, question, 10, today)),
                    "asked": time, "outside": ask.outside(chosen, question, today),
                    "ends": ask.data_ends(found, question, today), "meant": [list(pair) for pair in ask.corrected(found, question, today)[1]],
                    "summary": said and said["text"], "backing": numbered(said["records"]) if said else []})
    return out


def russian_ask():
    """Ask on a small made-up life that is mostly in Russian (tests/russian_life.py): the same as demo_ask for its
    questions, the word tables of words.py as they are written, and the stems of the word forms the tests check."""
    found = [{"day": day, "kind": kind, "text": text} for day, kind, text in russian_life.RECORDS]
    forms = [word for group in russian_life.FORMS + russian_life.APART for word in group.split()]
    return {"records": [list(record) for record in russian_life.RECORDS], "today": russian_life.TODAY,
            "questions": asked(found, russian_life.QUESTIONS, russian_life.TODAY), "names": words.NAMES_TEXT,
            "places": words.PLACES_TEXT, "stems": {word: ask.stem(word.casefold()) for word in forms}}


def demo_ask():
    """Ask on the demo person's life: every record ask.py makes from her exports, the ones it finds for each question (by
    their place in that list), the words and dates it reads in a question, its typos, the sentence from the records'
    numbers (answers.py) with the records behind it, what a model is sent, and how a model's answer is checked. The phone makes its records from the same downloads and photos, so the two lists must be the same."""
    found = ask.records(selfkeeper.build(IRENE, []))
    place = {id(record): n for n, record in enumerate(found)}
    numbered = lambda records: [place[id(record)] for record in records]  # noqa: E731
    questions = asked(found, QUESTIONS, TODAY)
    times = [[question, *read_time(question, typed_times.TODAY)] for question in typed_times.READ]
    sent = {}
    ask.answer(found, "When did I meet Leo?", lambda system, prompt: sent.update(system=system, prompt=prompt) or ask.NO_ANSWER)
    ask.answer(found, "Why did I leave Studio Kran?", lambda system, prompt: sent.update(why=prompt) or ask.NO_ANSWER)
    leo = ask.search(found, "When did I meet Leo?")
    note = 1 + next(n for n, record in enumerate(leo) if record["text"].startswith("Met Leo"))
    person = 1 + next(n for n, record in enumerate(leo) if record["kind"] == "person")
    answers = [f"You met Leo on Mar 14, 2021, at Anna's birthday party [{note}].",
               f"You met Leo on Mar 14, 2021 [{note}]. It was love at first sight.",
               f"You met Leo in 2019 [{note}].",
               "You met Leo at a party [99].",
               f"You met Leo on Mar. 14, 2021. [{note}]",
               f"You met Leo on Mar 14, 2021 [{note}]. Since then you have written 1,122 messages to each other [{person}][{note}].",
               f"You met Leo at Anna's party [{note}][99]! He wrote to you the same day [{person}]. Dr. Lee was there, too [{note}].",
               f"Вы познакомились с Лео 14 марта 2021 года [{note}].",
               f"You met Leo on Mar 14, 2021 [{note}] and moved in with him in 2023 [{note}]."]
    in_leo = {id(record): n for n, record in enumerate(leo)}
    checks = []
    for written in answers:
        text, sources = ask.checked(written, leo)
        checks.append({"answer": written, "sentences": ask.sentences(written), "text": text, "sources": [in_leo[id(s)] for s in sources]})
    return {"records": [[record["day"], record["kind"], record["text"]] for record in found], "lines": [ask.line(record) for record in found],
            "today": TODAY, "questions": questions, "times": times, "inside": [[question, direct.direct(question)] for question in typed_times.INSIDE], "system": sent["system"], "prompt": sent["prompt"], "why_prompt": sent["why"], "no_answer": ask.NO_ANSWER,
            "leo": numbered(leo), "checks": checks}


def demo_think():
    """How I think on the demo person's life (think.py): her big choices with why, and what matters to her."""
    return think.thinking(ask.records(selfkeeper.build(IRENE, [])))


MESSAGES = [("See you at 7?", None), ("see you at seven?", "Leo Hart"), ("Как ты, дочка?", None), ("did you eat?", None), ("❤️", None),
            ("What time is the meeting?", "Daniel Ross"), ("dinner tonight?", None), ("how are you", "Grandpa"),
            ("Are you coming to the party on Sunday?", None), ("I love you", None), ("can you send me the photo", "Mom"),
            ("When did you meet Leo?", "Anna Berg"), ("Lunch?", "daniel ross"), ("zzz", None), ("", None),
            ("Hey! Are you free for coffee on Saturday?", "Anna Berg"), ("Hey! Are you free for coffee on Saturday?", None),
            ("Hi! Did you see the game?", None), ("hey!", None), ("Привет! Как прошёл концерт?", "Mom"),
            ("Ты покормила Пикселя?", None), ("С днём рождения!!", "Anna Berg"), ("Кофе в субботу?", None), ("КАК ДЕЛА НА РАБОТЕ", None),
            ("Спокойной ночи", None), ("Good night, honey", "Mom"), ("Как ты, дочка?", None), ("Hey! Shall we get coffee next month?", "Anna Berg"),
            ("Пиксель поел?", "Leo Hart"), ("Когда я тебя увижу?", None)]
WRITTEN = [('"yes! see you at 7"', "See you at 7?"), ("Their reply: yes! I'll bring 12 bottles. see you at 7", "See you at 7?"),
           ("«да, в 7»\n", "в 7?"), ("on my way\nthere by 9", "See you at 7?"), ("We met on Mar 14, 2021.", "When did we meet?"),
           ("They replied:  'ok. 1,122 messages later, still here!'", "1122"), ("“miss you more. home by 8”", "home by 8"), ("  ", "x")]
VOICES = [["ok", "on my way 🙂", "haha yes", "no idea 🙂", "see you there ✨", "fine", "Maybe.", "sure\nat 7", "ok!\nbringing wine", "yes\nyes\nyes"],
          ["Thank you. I will call you tomorrow!"] * 20, ["ок", "Да.", "уже еду", "Хорошо.", "нет...", "ёлки ❤️"], ["one", "two", "three", "four"]]


def draft_of(found, message, person):
    """What the twin shows without a model: the replies (by their place in the list) and whether they are only the closest."""
    result = twin.draft(found, [], message, person=person)
    place = {id(pair): n for n, pair in enumerate(found)}
    return {"examples": [place[id(pair)] for pair in result["examples"]], "loose": result.get("loose", False),
            "language": result.get("language")}


def demo_twin():
    """The twin on the demo person's chats (twin.py): for each message, the words it's read as and her replies to the
    messages most like it (by their place in the list of her replies); her latest replies; how she writes; what a
    model is sent, whole and cut to a phone's size; and how a model's reply is checked."""
    life = selfkeeper.build(IRENE, [])
    found, records = twin.pairs(life), ask.records(life, chats=False)
    place = {id(pair): n for n, pair in enumerate(found)}
    numbered = lambda pairs: [place[id(pair)] for pair in pairs]  # noqa: E731
    sent = {}
    whole = twin.draft(found, records, "When did you meet Leo?", lambda system, asked: sent.update(system=system, prompt=asked) or "in 2021, at Anna's party",
                       "Anna Berg", [("hi", "hey"), ("how are you", "good, you?")])
    twin.draft(found, records, "See you at 7?", lambda system, asked: sent.update(short=asked) or "yes", "Leo Hart",
               [("one", "1"), ("two", "2"), ("three", "3"), ("four", "4")], chars=len(twin.SYSTEM) + 700)
    twin.draft(found, records, "zzz", lambda system, asked: sent.update(unknown=asked) or "yes")
    opened = twin.first(found, "Daniel Ross", lambda system, asked: sent.update(first_system=system, first=asked) or "hey! long time. lunch soon?")
    return {"count": len(found), "voice": twin.voice(found), "latest": numbered(twin.latest(found)),
            "messages": [{"message": message, "person": person, "tokens": twin.tokens(message), "similar": numbered(twin.similar(found, message, person)),
                          "loose": numbered(twin.loose(found, message, person)), "draft": draft_of(found, message, person)}
                         for message, person in MESSAGES],
            "system": sent["system"], "prompt": sent["prompt"], "short": sent["short"], "unknown": sent["unknown"],
            "first": {"person": "Daniel Ross", "system": sent["first_system"], "prompt": sent["first"], "text": opened["text"],
                      "examples": numbered(opened["examples"]), "mom": numbered(twin.first(found, "mom")["examples"])},
            "written": {"kind": whole["kind"], "text": whole["text"], "examples": numbered(whole["examples"]),
                        "records": [[record["day"], record["kind"], record["text"]] for record in whole["records"]]},
            "checks": [{"written": written, "evidence": evidence, "text": twin.checked(written, evidence)} for written, evidence in WRITTEN],
            "voices": [{"replies": replies, "voice": twin.voice([{"reply": reply} for reply in replies])} for replies in VOICES]}


def demo_well():
    """What made me well on the demo person's life (well.py): her months with their average mood, which are good and
    hard, and what they're set beside. Then a few made-up diaries: too short, in numbers, and with words it doesn't know."""
    cases = []
    for moods in ({"2024-01": [("2024-01-0%d" % day, "good") for day in range(1, 6)]},
                  {f"2023-{month:02d}": [(f"2023-{month:02d}-{day:02d}", str(1 + (month * day) % 5).replace("3", "3,5")) for day in range(1, 8)] for month in range(1, 10)},
                  {f"2022-{month:02d}": [(f"2022-{month:02d}-{day:02d}", ("Rad", " meh ", "so-so", "AWFUL", "ok")[(month + day) % 5]) for day in range(1, 9)] for month in range(1, 8)}):
        life = selfkeeper.Life([])
        life.moods.update(moods)
        cases.append({"moods": [[month, [list(day) for day in days]] for month, days in moods.items()], "well": well.well(life)})
    return {"demo": well.well(selfkeeper.build(IRENE, [])), "cases": cases}


def zip64():
    """A small zip written the way zips over 4 GB, or with over 65,535 files, are written (ZIP64)."""
    limits = zipfile.ZIP64_LIMIT, zipfile.ZIP_FILECOUNT_LIMIT
    zipfile.ZIP64_LIMIT = zipfile.ZIP_FILECOUNT_LIMIT = 1
    try:
        with zipfile.ZipFile(OUT / "zip64.zip", "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("first/my_events.csv", "date,title,note\n2020-01,Moved to Lisbon,\n" * 20)
            archive.writestr("Été/notes.txt", "x" * 100)
    finally:
        zipfile.ZIP64_LIMIT, zipfile.ZIP_FILECOUNT_LIMIT = limits
    print("wrote zip64.zip")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    zip64()
    # gzip with no date in it, so the same content is the same file
    (OUT / "newer.json.gz").write_bytes(gzip.compress(json.dumps(newer(), ensure_ascii=False, separators=(",", ":")).encode("utf-8"), mtime=0))
    print("wrote newer.json.gz")
    for name, make in (("towns", towns), ("journeys", journeys), ("dates", dates), ("demo-photos", demo_photos),
                       ("formats", formats), ("demo-life", demo_life), ("demo-now", demo_now), ("demo-snapshot", demo_snapshot), ("demo-ask", demo_ask), ("russian-ask", russian_ask), ("demo-think", demo_think), ("demo-twin", demo_twin), ("demo-well", demo_well)):
        # bytes, so the file ends in "\n" on Windows too
        (OUT / f"{name}.json").write_bytes((json.dumps(make(), ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))
        print(f"wrote {name}.json")


if __name__ == "__main__":
    main()
