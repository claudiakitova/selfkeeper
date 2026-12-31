"""Ask finds the right records and shows only answers it can check. No model and no network are used here.

    python -m unittest discover -s tests
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
import ask  # noqa: E402
import direct  # noqa: E402
import selfkeeper  # noqa: E402
import irene_2025  # noqa: E402
import typed_times  # noqa: E402


def meta(text):
    return text.encode("utf-8").decode("latin-1")


class Ask(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        root = Path(cls.folder.name)
        (root / "my_events.csv").write_text(
            "date,title,note\n"
            "2019-09-02,Started an evening design course,Twice a week after work.\n"
            "2021-03-14,Met Leo,At Anna's birthday party.\n"
            "2022-04,Moved to Lisbon,\n"
            "2023-06-18,Дедушке исполнилось 90,Собралась вся семья.\n", encoding="utf-8")
        posts = root / "facebook" / "your_activity_across_facebook" / "posts"
        posts.mkdir(parents=True)
        (posts / "your_posts__check_ins__photos_and_videos_1.json").write_text(json.dumps([
            {"timestamp": 1629115200, "data": [{"post": meta("Lisbon, you have my heart.")}]},
            {"timestamp": 1567425600, "data": [{"post": meta("First day of the course. Nervous.")}]},
            {"timestamp": 1647770400, "data": [{"post": meta("The sea and the light. I need both.")}]}]), encoding="utf-8")
        (root / "goodreads_library_export.csv").write_text(
            "Title,Author,Date Read\nKlara and the Sun,Kazuo Ishiguro,2021/04/11\n", encoding="utf-8")
        (root / "result.json").write_text(json.dumps({
            "personal_information": {"user_id": 1, "first_name": "Irene", "last_name": "Brooks"},
            "chats": {"list": [{"name": "Leo Hart", "type": "personal_chat", "messages": [
                {"id": 1, "type": "message", "date": "2021-03-15T10:00:00", "from": "Leo Hart", "from_id": "user2", "text": "hi"},
                {"id": 2, "type": "message", "date": "2021-03-15T10:01:00", "from": "Irene Brooks", "from_id": "user1", "text": "hi"}]}]}}),
            encoding="utf-8")
        cls.found = ask.records(selfkeeper.build(str(root), []))

    @classmethod
    def tearDownClass(cls):
        cls.folder.cleanup()

    def test_records_cover_what_lite_reads(self):
        kinds = {record["kind"] for record in self.found}
        self.assertLessEqual({"my note", "Facebook post", "book read", "person", "messages"}, kinds)
        self.assertIn("Mar 14, 2021 · my note · Met Leo: At Anna's birthday party.", [ask.line(record) for record in self.found])

    def test_what_i_wrote_in_chats(self):
        self.assertIn("Mar 15, 2021 · chat · Leo Hart: “hi” Me: “hi”", [ask.line(record) for record in self.found])
        self.assertNotIn("chat", {record["kind"] for record in ask.no_chats(self.found)})  # what may go to Gemini
        entry = lambda day, kind, text: {"day": day, "kind": kind, "text": text}  # noqa: E731
        notes = [entry("2021-03-14", "my note", "Met Leo: At Anna's birthday party."), entry("2022-04-01", "my note", "Moved in with Leo")]
        chats = [entry(f"2023-01-{n:02d}", "chat", f"Leo Hart: “Did you see my keys?” Me: “on the shelf, try {n}”") for n in range(1, 21)]
        chats += [entry("2023-02-01", "chat", "Leo Hart: “Dinner?” Me: “pasta”"), entry("2023-02-02", "chat", "Leo Hart: “Dinner?” Me: “pasta”"),
                  entry("2021-03-20", "chat", "Leo Hart: “hi” Me: “hi”")]
        found = notes + chats
        kinds = lambda question, limit=30: sorted(record["kind"] for record in ask.best(found, question, limit))  # noqa: E731
        self.assertEqual(kinds("When did I meet Leo?"), ["my note", "my note"])  # his name alone isn't enough for a chat line
        self.assertEqual(kinds("Where are my keys?", 6), ["chat"] * 6)  # nothing else matches: chat lines take every place
        self.assertEqual(kinds("Leo and the keys", 6), ["chat"] * 4 + ["my note"] * 2)  # a third, and the places notes leave free
        self.assertEqual(kinds("Leo and the keys", 3), ["chat", "my note", "my note"])
        self.assertEqual([record["day"] for record in ask.best(found, "dinner")], ["2023-02-01"])  # the same exchange once
        self.assertEqual(kinds("What did I do in March 2021?"), ["my note"])  # a date alone doesn't bring chat lines

    def test_search_finds_by_words(self):
        first = ask.search(self.found, "When did I meet Leo?", limit=1)[0]
        self.assertEqual((first["kind"], first["day"]), ("my note", "2021-03-14"))  # "meet" finds "Met"
        moved = ask.search(self.found, "When did I move?", limit=1)[0]
        self.assertIn("Moved to Lisbon", moved["text"])  # "move" finds "Moved"

    def test_a_why_question_finds_what_was_written_around_then(self):
        why = [ask.line(record) for record in ask.search(self.found, "Why did I move to Lisbon?", limit=5)]
        when = [ask.line(record) for record in ask.search(self.found, "When did I move to Lisbon?", limit=5)]
        sea = "Mar 20, 2022 · Facebook post · The sea and the light. I need both."
        self.assertIn(sea, why)  # none of the question's words, but written the month before the move
        self.assertNotIn(sea, when)
        self.assertTrue(ask.WHY.search("Почему я переехала?") and not ask.WHY.search("When did I move?"))

    def test_search_finds_by_year_and_month(self):
        in_2021 = ask.search(self.found, "What happened in 2021?")
        self.assertTrue(in_2021)
        self.assertEqual({record["day"][:4] for record in in_2021}, {"2021"})
        in_march = ask.search(self.found, "What did I do in March 2021?", limit=3)
        self.assertEqual({record["day"][:7] for record in in_march}, {"2021-03"})

    def test_search_in_russian(self):
        first = ask.search(self.found, "Когда дедушке исполнилось 90?", limit=1)[0]
        self.assertEqual(first["day"], "2023-06-18")

    def test_newer_sources_become_records(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "conversations.json").write_text(json.dumps([{"title": "Packing list for Lisbon", "create_time": 1628500000, "mapping": {}}]), encoding="utf-8")
            (root / "MyActivity.json").write_text(json.dumps([{"header": "Search", "title": "Searched for flights to lisbon", "time": "2021-08-01T10:00:00.000Z"}]), encoding="utf-8")
            (root / "timelogger.csv").write_text("Activity type,Duration,From,To,Comment,Tags\nWork,08:30,2021-08-03 09:00,2021-08-03 17:30,,\n", encoding="utf-8")
            (root / "daylio_export.csv").write_text("full_date,date,weekday,time,mood,activities,note_title,note\n2021-08-14,14 August,Saturday,21:00,rad,travel,,First evening in Lisbon.\n", encoding="utf-8")
            lines = [ask.line(record) for record in ask.records(selfkeeper.build(str(root), []))]
        self.assertIn("Aug 9, 2021 · AI chat · Packing list for Lisbon", lines)
        self.assertIn("Aug 2021 · searches · Searched for flights to lisbon", lines)
        self.assertIn("Aug 2021 · time · Time spent: Work (8 h)", lines)
        self.assertIn("Aug 14, 2021 · diary · First evening in Lisbon.", lines)
        self.assertIn("Aug 2021 · mood · Mood mostly very good (1 day)", lines)

    def test_a_month_of_moods_changes_nothing_about_the_other_lines(self):
        # the average length of a line stays the average, also for the lines after a mood record: the shorter line comes first
        def entry(day, kind, text):
            return {"day": day, "kind": kind, "text": text}
        long = entry("2024-01", "messages", "Messages with Leo Hart (9), Anna Berg (8), Mom (7), Sofia Lind (6), Daniel Ross (5)")
        mood = entry("2024-02", "mood", "Mood mostly awful (14 days)")
        short = entry("2024-03", "messages", "Messages with Leo Hart (9), Mom (7)")
        for question in ("What makes Leo happy?", "What makes Leo sad?", "What makes Leo laugh?"):
            lines = [record for record in ask.best([long, mood, short], question, 30, "2026-12-13") if record["kind"] == "messages"]
            self.assertEqual(lines, [short, long], question)

    def test_feelings_find_moods_and_diaries(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "daylio_export.csv").write_text("full_date,date,weekday,time,mood,activities,note_title,note\n"
                                                    "2024-06-03,3 June,Monday,21:00,rad,work,,First day at Lumen. Everyone was kind.\n",
                                                    encoding="utf-8")
            found = ask.records(selfkeeper.build(str(root), []))
        kinds = {record["kind"] for record in ask.search(found, "How did I feel when I started at Lumen?")}
        self.assertEqual(kinds, {"diary", "mood"})

    def test_everyday_dates(self):
        today = "2026-12-13"
        spans = lambda question, day=today: ask.dates_in(question, day)[2]  # noqa: E731
        self.assertEqual(spans("where did I go last summer?"), [("2026-06", "2026-08")])  # the latest summer that has ended
        self.assertEqual(spans("where did I go last summer?", "2026-07-01"), [("2025-06", "2025-08")])  # this one isn't over
        self.assertEqual(spans("this summer", "2026-07-01"), [("2026-06", "2026-08")])
        self.assertEqual(spans("this winter"), [("2026-12", "2027-02")])
        self.assertEqual(spans("last winter"), [("2025-12", "2026-02")])
        self.assertEqual(spans("last spring"), [("2026-03", "2026-05")])
        self.assertEqual(spans("last fall"), [("2026-09", "2026-11")])
        self.assertEqual(spans("last autumn"), [("2026-09", "2026-11")])
        self.assertEqual(spans("last year"), [("2025-01", "2025-12")])
        self.assertEqual(spans("this year"), [("2026-01", "2026-12")])
        self.assertEqual(spans("last month"), [("2026-11", "2026-11")])
        self.assertEqual(spans("two years ago"), [("2024-01", "2024-12")])
        self.assertEqual(spans("3 years ago"), [("2023-01", "2023-12")])
        self.assertEqual(spans("in the summer of 2023"), [("2023-06", "2023-08")])
        self.assertEqual(ask.dates_in("summer 2023", today), (set(), set(), [("2023-06", "2023-08")]))  # not all of 2023
        self.assertEqual(spans("прошлым летом"), [("2026-06", "2026-08")])
        self.assertEqual(spans("в прошлом году"), [("2025-01", "2025-12")])
        self.assertEqual(ask.dates_in("What did I do last May?", today), (set(), {5}, []))  # as before: May of any year
        self.assertEqual(ask.dates_in("What did I do in summer?", today), (set(), {6, 7, 8}, []))
        # more everyday times: seasons and years counted back, spans that run up to today, and the month of a day
        self.assertEqual(spans("what was going on with me two summers ago?"), [("2025-06", "2025-08")])  # last summer was one ago
        self.assertEqual(spans("three winters ago"), [("2023-12", "2024-02")])  # this winter is still going on
        self.assertEqual(spans("the summer before last"), [("2025-06", "2025-08")])
        self.assertEqual(spans("the year before last"), [("2024-01", "2024-12")])
        self.assertEqual(spans("a couple of years ago"), [("2024-01", "2024-12")])
        self.assertEqual(spans("in the last 3 years"), [("2024-01", "2026-12")])
        self.assertEqual(spans("over the past 2 months"), [("2026-11", "2026-12")])
        self.assertEqual(spans("since 2023"), [("2023-01", "2026-12")])
        self.assertEqual(spans("anything new recently?"), [("2026-10", "2026-12")])
        self.assertEqual(spans("lately"), [("2026-10", "2026-12")])
        self.assertEqual(spans("last week"), [("2026-12", "2026-12")])
        self.assertEqual(spans("last week", "2026-12-03"), [("2026-11", "2026-11")])  # a week back is in November
        self.assertEqual(spans("yesterday", "2026-12-01"), [("2026-11", "2026-11")])
        self.assertEqual(spans("this week"), [("2026-12", "2026-12")])
        self.assertEqual(spans("today"), [("2026-12", "2026-12")])
        self.assertEqual(spans("позапрошлым летом"), [("2025-06", "2025-08")])
        self.assertEqual(spans("в позапрошлом году"), [("2024-01", "2024-12")])
        self.assertEqual(spans("два года назад"), [("2024-01", "2024-12")])
        self.assertEqual(spans("недавно"), [("2026-10", "2026-12")])
        self.assertEqual(spans("в последнее время"), [("2026-10", "2026-12")])
        self.assertEqual(spans("с 2023 года"), [("2023-01", "2026-12")])
        self.assertEqual(spans("на прошлой неделе", "2026-12-03"), [("2026-11", "2026-11")])
        self.assertEqual(spans("вчера"), [("2026-12", "2026-12")])

    def test_the_time_asked_in_plain_words(self):
        today = "2026-12-13"
        said = lambda question: ask.asked_time(question, today)  # noqa: E731
        self.assertEqual(said("where did I go on vacation last summer?"), "June to August 2026")
        self.assertEqual(said("was I happy last year?"), "2025")
        self.assertEqual(said("What did I do in March 2021?"), "March 2021")
        self.assertEqual(said("What did I do this month?"), "December 2026")
        self.assertEqual(said("in the last 3 years"), "2024 to 2026")
        self.assertEqual(said("this winter"), "December 2026 to February 2027")
        self.assertEqual(said("What happened in 2021 and 2022?"), "2021 and 2022")
        self.assertEqual(said("What did I do in summer?"), "June, July and August")
        self.assertIsNone(said("When did I meet Leo?"))

    def test_times_as_people_type_them(self):
        for question, said in typed_times.READ.items():
            self.assertEqual(ask.asked_time(question, typed_times.TODAY), said, question)

    def test_a_question_told_inside_another_sentence(self):
        for question, itself in typed_times.INSIDE.items():
            self.assertEqual(direct.direct(question), itself, question)
        found = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        for inside, itself in (("Remind me when I met Leo?", "When did I meet Leo?"), ("Do you know where I went in 2023?", "Where did I go in 2023?"),
                               ("Напомни, где я была в 2023?", "Где я была в 2023?")):
            self.assertEqual(ask.answer(found, inside, today="2026-12-13"), ask.answer(found, itself, today="2026-12-13"))

    def test_everyday_questions_on_irenes_life(self):
        """What a tester asked about Irene, and more everyday phrasings, with today fixed."""
        found = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        today = "2026-12-13"
        best = lambda question, limit=3: ask.best(found, question, limit, today)  # noqa: E731
        lines = lambda question, limit=3: [ask.line(record) for record in best(question, limit)]  # noqa: E731

        # 1. "sleeping" points to the sleep records, though "worse" and "used" are in no record: the latest first.
        sleeping = best("am I sleeping worse than I used to?", 5)
        self.assertEqual({record["kind"] for record in sleeping}, {"sleep"})
        self.assertEqual([record["day"] for record in sleeping], ["2025-06", "2025-05", "2025-04", "2025-03", "2025-02"])
        self.assertEqual(best("Did I ever go to Mars?", 30), [])  # it names something no record has
        self.assertEqual(best("Did I read \"War and Peace\"?", 30), [])  # so does a phrase in quotation marks
        self.assertEqual(best("did i ever go to mars", 30), [])  # in lowercase too: a list of trips read as "yes" to testers

        # 2. Everyday feelings find the mood diary, not a chat line that says "Happy birthday!!".
        # "happy" leans one way: the months with the best average, not the earliest month of the year
        self.assertEqual(lines("was I happy last year?", 1), ["Mar 2025 · mood · Mood mostly good (14 days)"])
        self.assertNotIn("chat", {record["kind"] for record in best("was I happy last year?", 10)})
        # the mood of those months answers it; a diary line without the feeling word doesn't
        self.assertEqual(lines("Was I stressed in the spring of 2024?", 1), ["Apr 2024 · mood · Mood most often good (14 days)"])
        self.assertEqual(lines("Was I tired in May 2024?", 1), ["May 2024 · sleep · Slept 5 h 46 min a night on average (31 nights)"])
        self.assertEqual(lines("Как я спала в прошлом году?", 1), ["Jan 2025 · sleep · Slept 7 h 24 min a night on average (31 nights)"])
        self.assertEqual(lines("How many steps did I walk in April 2025?", 1), ["Apr 2025 · steps · 9,514 steps a day on average (30 days)"])

        # 3. Everyday times.
        summers = best("what was going on with me two summers ago?", 10)
        self.assertTrue(summers and all("2025-06" <= record["day"][:7] <= "2025-08" for record in summers))
        self.assertTrue(all(record["day"].startswith("2024") for record in best("What did I do the year before last?", 10)))
        self.assertEqual(lines("Who did I talk to a couple of years ago?", 1)[0][:23], "Jan 2024 · messages · M")

        # 4. Nothing falls in the time asked: the closest in time are shown, and the answer says so.
        self.assertEqual(ask.outside(best("where did I go on vacation last summer?"), "where did I go on vacation last summer?", today),
                         "June to August 2026")
        shown = ask.answer(found, "where did I go on vacation last summer?", today=today)
        # the same season a year earlier is shown instead, and called what it is
        self.assertTrue(shown.startswith("Nothing from June to August 2026. My data ends in August 2025. These are from the latest summer I have, "
                                         "June to August 2025.\n(no AI was used)"), shown)
        self.assertEqual(ask.instead(found, "where did I go on vacation last summer?", today), ("2025-12-13", [("June to August 2025", 24305, 24307)]))
        lately = "How have I been sleeping lately?"
        self.assertEqual(ask.outside(best(lately), lately, today), "October to December 2026")
        self.assertEqual({record["kind"] for record in best(lately)}, {"sleep"})
        self.assertIsNone(ask.outside(best("was I happy last year?"), "was I happy last year?", today))  # 2025 has moods
        self.assertIsNone(ask.outside(best("When did I meet Leo?"), "When did I meet Leo?", today))  # no time asked
        happy = ask.answer(found, "was I happy last year?", today=today)  # the summary first, then the records
        self.assertTrue(happy.startswith("From your numbers (no AI was used): In 2025 I marked my mood on 112 days"))
        self.assertIn("\n\nRecords that match (no AI was used):\n  Apr 2025 · mood · Mood as often very good as okay (14 days)", happy)

        # 5. A question that names a person: their record first, then notes and posts that name them, the monthly
        # counts of messages after those.
        anna = best("how did I end up being friends with Anna?", 10)
        self.assertEqual(ask.line(anna[0]),
                         "Jan 7, 2019 · person · Anna Berg: first message Jan 7, 2019, last message Aug 28, 2025, 1,240 messages")
        # two notes of Irene's and two calendar days name Anna: all four before the first monthly count
        self.assertEqual([record["kind"] for record in anna[:6]], ["person", "my note", "Keep note", "calendar", "calendar", "messages"])
        entry = lambda day, kind, text: {"day": day, "kind": kind, "text": text}  # noqa: E731
        few = [entry(f"2020-{month:02d}", "messages", f"Messages with Anna Berg ({month}), Mom (3)") for month in range(1, 7)]
        few += [entry("2019-01-07", "person", "Anna Berg: first message Jan 7, 2019, last message Aug 28, 2025, 1,240 messages"),
                entry("2019-02-01", "my note", "Book club with Anna for the first time, a long evening about a long book"),
                entry("2021-05-01", "Facebook post", "Anna and I painted the whole kitchen yellow in one weekend, and we are still friends")]
        self.assertEqual([record["kind"] for record in ask.best(few, "how did I end up being friends with Anna?", 3, today)],
                         ["person", "my note", "Facebook post"])
        self.assertTrue(lines("When did I meet Leo?", 1)[0].startswith("Mar 14, 2021 · my note · Met Leo"))  # more of the question's words
        self.assertTrue(lines("When did I last talk to Sofia?", 1)[0].startswith("Feb 4, 2023 · person · Sofia Lind"))
        self.assertTrue(lines("Who did I talk to in March 2021?", 1)[0].startswith("Mar 2021 · messages · Messages with Leo Hart"))

    def test_everyday_words_find_the_kind_they_mean(self):
        found = ask.records(selfkeeper.build(str(irene_2025.folder()), []))
        today = "2026-12-13"
        best = lambda question, limit=1: [ask.line(record) for record in ask.best(found, question, limit, today)]  # noqa: E731
        tokyo = "Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos: Two weeks in Japan"
        # No trip falls in last summer (Jun to Aug 2026), so the latest trip comes first, then the ones before it.
        self.assertEqual(best("where did I go on vacation last summer?", 3), [
            tokyo, "May 19, 2023 · trip · Trip to Istanbul (Turkey), May 19–23, 2023, 5 days, 18 photos",
            "Jul 2, 2022 · trip · Trip to Lisbon, Cascais (Portugal), Jul 2–7, 2022, 6 days, 12 photos"])
        japan = best("when was I in Japan", 5)
        self.assertEqual(japan[0], tokyo)  # the trip, not the note that only says "Japan"
        self.assertEqual(japan[-1], "Mar 28, 2025 · Keep note · Japan: rail pass, Kyoto day trip, the teahouse Anna recommended")
        self.assertTrue(best("Where was I in summer 2021?")[0].startswith("Aug 13, 2021 · trip · Trip to Lisbon, Sintra"))
        self.assertTrue(best("When did I go to Lisbon?")[0].startswith("Aug 13, 2021 · trip"))
        self.assertTrue(best("What did I watch last year?")[0].startswith("Feb 2025 · watched"))
        self.assertTrue(best("Who did I talk to most in 2024?")[0].startswith("Jan 2024 · messages"))
        self.assertTrue(best("What books did I read?")[0].startswith("Oct 2, 2019 · book read"))
        self.assertTrue(best("What music did I listen to 2 years ago?")[0].startswith("Jan 2024 · music"))
        self.assertTrue(best("Photos from Kraków")[0].startswith("Oct 2019 · photos · 12 photos, taken in Kraków"))
        self.assertEqual(best("Куда я ездила прошлым летом?"), [tokyo])
        self.assertEqual(ask.best(found, "Did I ever go to Mars?", 30, today), [])  # the hint alone doesn't answer it
        # A hint never beats the question's own words: every record that names Sofia comes before a trip found by "go" alone.
        entry = lambda day, kind, text: {"day": day, "kind": kind, "text": text}  # noqa: E731
        few = [entry("2020-05-01", "trip", "Trip to Rome (Italy), May 1–9, 2020, 9 days, 40 photos"),
               entry("2021-02-01", "my note", "Sofia's long and winding story about the garden, the neighbors and the old dog " * 3),
               entry("2022-03-01", "messages", "Messages with Sofia Lind (3), Leo Hart (40)"),
               entry("2022-07-01", "trip", "Trip to Oslo (Norway), Jul 1–4, 2022, 4 days, 3 photos")]
        self.assertEqual([record["kind"] for record in ask.best(few, "Where did I go with Sofia?")], ["messages", "my note", "trip", "trip"])

    def test_gemini_retries_when_busy(self):
        import io
        import urllib.error
        calls = []

        def busy_then_fine(request, timeout):
            calls.append(1)
            if len(calls) < 3:
                raise urllib.error.HTTPError(request.full_url, 503, "busy", {}, io.BytesIO(b'{"error": {"status": "UNAVAILABLE"}}'))
            return io.BytesIO(json.dumps({"candidates": [{"content": {"parts": [{"text": "ok"}]}}]}).encode())

        real = ask.urllib.request.urlopen
        ask.urllib.request.urlopen = busy_then_fine
        try:
            self.assertEqual(ask.gemini("s", "p", "key", waits=(0, 0)), "ok")
            calls.clear()
            ask.urllib.request.urlopen = lambda request, timeout: (_ for _ in ()).throw(
                urllib.error.HTTPError(request.full_url, 503, "busy", {}, io.BytesIO(b"{}")))
            with self.assertRaisesRegex(RuntimeError, "busy right now"):
                ask.gemini("s", "p", "key", waits=(0, 0))
        finally:
            ask.urllib.request.urlopen = real

    def test_a_first_name_means_one_person(self):
        """The chat called just that, else the one I wrote with far more; two alike stay two (as in ask.test.ts)."""
        def person(name, messages):
            return {"day": "2019-01-02", "kind": "person",
                    "text": f"{name}: first message Jan 2, 2019, last message Oct 1, 2026, {messages} messages"}
        found = [person("Tom", "4,000"), person("Instagram \u00b7 Tom", "900"), person("Tom Reed", "3,900"),
                 person("Nina Hall", "5,000"), person("Nina Cole", "30"), person("Mark Hall", "200"), person("Mark Cole", "150")]
        named = lambda question: sorted(set().union(*ask.people_in(ask.read(question), ask.prepared(found))[0]))  # noqa: E731
        self.assertEqual(named("What did Tom write to me?"), ["Tom"])
        self.assertEqual(named("\u0427\u0442\u043e \u043c\u043d\u0435 \u043f\u0438\u0441\u0430\u043b \u0422\u043e\u043c?"), ["Tom"])
        self.assertEqual(named("What did Tom Reed write to me?"), ["Tom Reed"])
        self.assertEqual(named("What did Nina write to me?"), ["Nina Hall"])
        self.assertEqual(named("What did Nina Cole write to me?"), ["Nina Cole"])
        self.assertEqual(named("What did Mark Hall and Tom write?"), ["Mark Hall", "Tom"])
        self.assertEqual(named("Who is Mark?"), ["Mark Cole", "Mark Hall"])
        # an old chat called just "Leo" gives way to the Leo I write ten times as much with, and "Mom" is Mom beside "Mom of Kim"
        found = [person("Leo", "900"), person("Leo Hart", "45,000"), person("Leo Winter", "30"), person("Mom", "40"), person("Mom of Kim", "9,000"),
                 person("Anna Berg", "3,100"), person("Anna Cole", "1,300"), person("Аня Верес", "23,000")]
        self.assertEqual(named("When did I last write to Leo?"), ["Leo Hart"])
        self.assertEqual(named("What did Mom write?"), ["Mom"])
        self.assertEqual(named("When did I last talk to Anna?"), ["Anna Berg", "Anna Cole"])  # an Anna before an Аня
        self.assertEqual(named("Когда я писала Ане?"), ["Аня Верес"])
        # the service before a name is no part of it, and neither are the words beside it
        found = [person("Instagram · Vera Novak", "90"), person("Vera Stone (yoga)", "80"), person("Instagram · Egor Lind", "50"), person("Egor Lind", "40")]
        self.assertEqual(named("Who is Vera Novak?"), ["Instagram · Vera Novak"])
        self.assertEqual(named("Who is Vera Stone?"), ["Vera Stone (yoga)"])
        self.assertEqual(named("Who is Vera?"), ["Instagram · Vera Novak", "Vera Stone (yoga)"])
        self.assertEqual(named("Who is Egor?"), ["Egor Lind"])
        self.assertEqual(named("What did Egor write to me on Instagram?"), ["Instagram · Egor Lind"])

    def test_an_everyday_word_is_nobody_by_itself(self):
        """Nor is a place, unless it is a first name or the whole name is there (as in ask.test.ts)."""
        people = ["Tim Hart", "Don Miller", "Kate Berlin", "Anna School", "Birthday Cakes by Kim", "help@shop.com", "Florence Moss",
                  "Hope Miller", "Olga Dentist", "New World", "Лена Работа", "Мама", "Павел Сочи"]
        found = [{"day": "2019-01-02", "kind": "person",
                  "text": f"{name}: first message Jan 2, 2019, last message Oct 1, 2026, 100 messages"} for name in people]
        for question, names in [
            ("Whose birthday is coming up?", []),
            ("What did I do last time?", []),
            ("time with tim", ["Tim Hart"]),
            ("What did I do in Berlin?", []),
            ("When did I last see Kate Berlin?", ["Kate Berlin"]),
            ("What did I learn at school?", []),
            ("what did i write to anna school", ["Anna School"]),
            ("help me plan a trip", []),
            ("What did I do in Florence?", []),
            ("What did I write to Florence?", ["Florence Moss"]),
            ("Why don't I see Kate anymore?", ["Kate Berlin"]),
            ("what did hope say", ["Hope Miller"]),
            ("when did I last write to my dentist", ["Olga Dentist"]),
            ("what did i write to new world", ["New World"]),
            ("what is new in the world", []),
            ("что я писала про работу", []),
            ("что я писала маме", ["Мама"]),
            ("Что я делала в Сочи?", []),
        ]:
            each = ask.people_in(ask.read(question, "2026-12-24"), ask.prepared(found))[0]
            self.assertEqual(sorted(set().union(*each)), names, question)
        birthday = {"day": "2025-03-13", "kind": "my note", "text": "Anna's birthday"}
        self.assertEqual(ask.summary([*found, birthday], "Whose birthday is coming up?", "2026-12-24")["text"],
                         "The next birthday is Anna's on March 13.")

    def test_nothing_matches(self):
        self.assertEqual(ask.search(self.found, "Did I ever go to Mars?"), [])
        self.assertEqual(ask.answer(self.found, "Did I ever go to Mars?"), "Nothing in your records matches that question.")

    def test_without_a_model_the_records_are_shown(self):
        shown = ask.answer(self.found, "How did I meet Leo?")
        self.assertTrue(shown.startswith("Records that match (no AI was used):"))
        self.assertIn("Met Leo: At Anna's birthday party.", shown)

    def chosen(self):
        return ask.search(self.found, "How did I meet Leo?")

    def number_of(self, text):
        return next(number for number, record in enumerate(self.chosen(), 1) if text in record["text"])

    def test_a_cited_sentence_is_kept_and_renumbered(self):
        note = self.number_of("Met Leo")
        text, sources = ask.checked(f"You met Leo on Mar 14, 2021, at Anna's birthday party [{note}].", self.chosen())
        self.assertEqual(text, "You met Leo on Mar 14, 2021, at Anna's birthday party [1].")
        self.assertEqual([record["text"] for record in sources], ["Met Leo: At Anna's birthday party."])

    def test_a_sentence_without_a_record_is_left_out(self):
        note = self.number_of("Met Leo")
        text, sources = ask.checked(f"You met Leo on Mar 14, 2021 [{note}]. It was love at first sight.", self.chosen())
        self.assertEqual(text, "You met Leo on Mar 14, 2021 [1].")
        self.assertEqual(len(sources), 1)

    def test_a_date_the_records_do_not_have_is_left_out(self):
        note = self.number_of("Met Leo")
        text, sources = ask.checked(f"You met Leo in 2019 [{note}].", self.chosen())
        self.assertEqual((text, sources), ("", []))

    def test_a_record_number_that_does_not_exist_is_left_out(self):
        text, _ = ask.checked("You met Leo at a party [99].", self.chosen())
        self.assertEqual(text, "")

    def test_citation_after_the_period_and_short_words(self):
        note = self.number_of("Met Leo")
        text, _ = ask.checked(f"You met Leo on Mar. 14, 2021. [{note}]", self.chosen())
        self.assertEqual(text, "You met Leo on Mar. 14, 2021 [1].")

    def test_answer_with_a_model(self):
        note = self.number_of("Met Leo")
        seen = {}

        def model(system, prompt):
            seen["system"], seen["prompt"] = system, prompt
            return f"You met Leo on Mar 14, 2021 [{note}]. You have been inseparable ever since."

        told = []
        shown = ask.answer(self.found, "How did I meet Leo?", model, note=told.append)
        self.assertEqual(shown, "You met Leo on Mar 14, 2021 [1].\n\nFrom your records:\n"
                                "[1] Mar 14, 2021 · my note · Met Leo: At Anna's birthday party.")
        self.assertIn("Question: How did I meet Leo?", seen["prompt"])
        self.assertIn(f"[{note}] Mar 14, 2021 · my note · Met Leo", seen["prompt"])
        self.assertEqual(told, [len(self.chosen())])  # the person is told how many records are sent

    def test_an_answer_that_cannot_be_checked_is_not_shown(self):
        shown = ask.answer(self.found, "How did I meet Leo?", lambda system, prompt: "You met Leo in Paris in 2015.")
        self.assertTrue(shown.startswith("The model's answer couldn't be checked against your records, so it isn't shown."))
        self.assertNotIn("Paris", shown)

    def test_the_model_says_the_records_do_not_say(self):
        shown = ask.answer(self.found, "How did I meet Leo?", lambda system, prompt: "The records don't say.")
        self.assertTrue(shown.startswith("Your records don't say. The closest ones:"))

    def test_gemini_request_keeps_the_key_out_of_the_text(self):
        request = ask.gemini_request("system text", "prompt text", "SECRET-KEY", "some-model")
        self.assertIn("/models/some-model:generateContent", request.full_url)
        self.assertNotIn("SECRET-KEY", request.full_url)
        self.assertNotIn(b"SECRET-KEY", request.data)
        self.assertEqual(request.get_header("X-goog-api-key"), "SECRET-KEY")
        body = json.loads(request.data)
        self.assertEqual(body["contents"][0]["parts"][0]["text"], "prompt text")
        self.assertEqual(body["generationConfig"]["temperature"], 0)


if __name__ == "__main__":
    unittest.main()
