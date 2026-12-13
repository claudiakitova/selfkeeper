"""Answers from my numbers (answers.py) and the words Ask reads differently since seven testers tried it on Mira's
made-up life. No model and no network are used here.

    python -m unittest discover -s tests
"""
import re
import sys
import time
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "lifekeeper"))
import ask  # noqa: E402
import lifekeeper  # noqa: E402

TODAY = "2026-12-13"

# What each shape says about Mira, word for word: the testers' own questions first, then more of the same shapes.
SAID = {
    # who most / least
    "who do i text the most": "I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Grandpa (821).",
    "who did I talk to least": "I wrote least with Sofia Lind: 111 messages. Then Daniel Ross (181) and Mom (732).",
    "who did I talk to most in 2024": "In 2024 I wrote most with Anna Berg: 187 messages. Then Leo Hart (173) and Grandpa (145).",
    "who did I talk to least in 2025": "In 2025 I wrote least with Sofia Lind: 32 messages. Then Mom (94) and Grandpa (95).",
    "who did I talk to least in 2024": "In 2024 I wrote least with Daniel Ross: 26 messages. Then Sofia Lind (44) and Mom (91).",
    "Who did I talk to most in March 2021?": "In March 2021 I wrote most with Leo Hart: 39 messages. Then Grandpa (18) and Anna Berg (17).",
    # trips and countries
    "what was my last trip": "My last trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days.",
    "what was my first trip": "My first trip was to Kraków (Poland), Oct 11 to 14, 2019, 4 days.",
    "what was my longest trip": "My longest trip was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days.",
    "what was my shortest trip": "My shortest trip was to Kraków (Poland), Oct 11 to 14, 2019, 4 days.",
    "when did I last go to Lisbon": "My last trip to Lisbon was to Lisbon and Cascais (Portugal), Jul 2 to 7, 2022, 6 days.",
    "how many trips did I take": "I went on 5 trips. The latest was to Tokyo and Kyoto (Japan), Apr 5 to 18, 2025, 14 days.",
    "how many trips did I take in 2023": "I went on 1 trip in 2023: to Istanbul (Turkey), May 19 to 23, 2023, 5 days.",
    "how many countries have I been to": "I went to 4 countries on my trips: Poland, Portugal, Turkey and Japan.",
    "how many countries did I visit in 2025": "I went to 1 country on my trips in 2025: Japan.",
    # how many of a kind
    "how many books did I read in 2023": "I read 1 book in 2023: Pachinko by Min Jin Lee.",
    "how many books have I read": "I read 6 books. The latest was Kitchen by Banana Yoshimoto.",
    "how many posts did I write in 2021": "I wrote 4 posts in 2021.",
    "how many facebook posts did I write": "I wrote 11 Facebook posts.",
    "how many notes did I write in 2025": "I wrote 2 notes in 2025: Japan and Two weeks in Japan.",
    "how many calendar events in 2021": "My calendar has 2 events in 2021: Anna's birthday party and Flight to Lisbon.",
    "how many AI chats did I start in 2023":
        "I started 2 AI chats in 2023: Explain color contrast rules simply and Toast for a grandfather's 90th birthday.",
    "how many photos did I take in 2025": "I took 42 photos in 2025.",
    "how many photos in summer 2021": "I took 28 photos from June to August 2021.",
    "how many messages did I get in 2025": "In 2025 there were 459 messages in my chats.",
    # messages with one person
    "how many messages did I send Anna in 2020": "In 2020 Anna Berg and I wrote 204 messages to each other.",
    "how many msgs with mum in 2021": "In 2021 Mom and I wrote 126 messages to each other.",
    "how many messages with Leo": "Leo Hart and I wrote 1,122 messages to each other.",
    # first and last message
    "When did I first talk to Anna Berg?": "The first message between Anna Berg and me was on Jan 7, 2019.",
    "When did I last talk to Sofia?": "The last message between Sofia Lind and me was on Aug 24, 2025.",
    "when did I last text my mum": "The last message between Mom and me was on Aug 28, 2025.",
    # mood
    "when was I happiest": "My mood diary covers 32 months: 2 mostly rad, 22 mostly good, 5 mostly meh and 3 mostly bad. The best "
                           "months were May 2023 and Apr 2025 (mostly rad), and the hardest months were Dec 2023, Nov 2024 and "
                           "Jan 2025 (mostly bad).",
    "when was i sad": "My mood diary covers 32 months: 2 mostly rad, 22 mostly good, 5 mostly meh and 3 mostly bad. The hardest "
                      "months were Dec 2023, Nov 2024 and Jan 2025 (mostly bad), and the best months were May 2023 and Apr 2025 "
                      "(mostly rad).",
    "was I happy last year?": "In 2025 my mood diary covers 8 months: 1 mostly rad, 5 mostly good, 1 mostly meh and 1 mostly bad. "
                              "The best month was Apr 2025 (mostly rad), and the hardest month was Jan 2025 (mostly bad).",
    "Was I stressed in the spring of 2024?": "From March to May 2024 my mood diary covers 3 months, all mostly good.",
    "how did I feel in May 2024": "In May 2024 my mood diary covers 1 month, mostly good.",
    # sleep and steps
    "am I sleeping worse than I used to?": "In my latest 3 months with a sleep record, Apr 2025 to Jun 2025, I slept 7 h 16 min a "
                                           "night on average. In the 15 months with a record before that, Jan 2024 to Mar 2025, "
                                           "I slept 7 h 10 min. That is about the same as before.",
    "do I walk less than before": "In my latest 3 months with a steps record, Apr 2025 to Jun 2025, I walked 7,431 steps a day on "
                                  "average. In the 15 months with a record before that, Jan 2024 to Mar 2025, I walked 6,514 steps. "
                                  "That is more than before.",
    # which year
    "which year did I take the most photos": "I took the most photos in 2021: 45.",
    "which year did I post the most": "I wrote the most posts in 2019 and 2021: 4 each.",
    "which year did I travel the most": "I went on the most trips in 2019, 2021, 2022, 2023 and 2025: 1 each.",
    "which year did I text the most": "My chats had the most messages in 2021: 975. Then 2022 (837).",
    # two times
    "How does this year compare with last year?": "In 2025 my records have 1 trip, 2 notes, 3 posts and 459 messages. 2026 has nothing yet.",
    "How do 2024 and 2023 compare?": "In 2023 my records have 1 trip, 1 note and 3 posts. In 2024 my records have no trips, 1 note, "
                                     "3 posts and 666 messages.",
}

# Questions that are none of the shapes, or whose numbers the records don't hold: no sentence at all.
NO_SUMMARY = ["what did I do last Christmas", "what happened", "what have I been up to recently", "when did I get my cat?", "lisbn",
              "what did i do for my bday", "did i ever go to brazil", "When did I meet Leo?", "Who did I talk to this year?",
              "what was my last trip with Leo", "How did I feel when I started the design course?", "Мне было грустно недавно?",
              "How many steps did I walk in April 2025?", "How many hours did I work in 2024?",
              "how many songs did I listen to in 2024", "how many books about Japan did I read"]


class Answers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.found = ask.records(lifekeeper.build(str(ROOT / "demo" / "exports"), []))

    def summary(self, question):
        said = ask.summary(self.found, question, TODAY)
        return said and said["text"]

    def lines(self, question, limit=3):
        return [ask.line(record) for record in ask.best(self.found, question, limit, TODAY)]

    def test_each_shape_says_exactly(self):
        for question, said in SAID.items():
            self.assertEqual(self.summary(question), said, question)

    def test_no_summary_when_the_question_is_no_shape_or_the_numbers_are_not_there(self):
        for question in NO_SUMMARY:
            self.assertIsNone(self.summary(question), question)

    def test_the_records_behind_a_summary_come_first(self):
        said = ask.summary(self.found, "who do i text the most", TODAY)
        self.assertEqual([record["text"].split(":")[0] for record in said["records"]], ["Anna Berg", "Leo Hart", "Grandpa"])
        last = ask.summary(self.found, "what was my last trip", TODAY)["records"]
        self.assertEqual([ask.line(record) for record in last],
                         ["Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos: Two weeks in Japan"])
        shown = ask.answer(self.found, "who do i text the most", today=TODAY)
        self.assertTrue(shown.startswith("From your numbers (no AI was used): I wrote most with Anna Berg: 1,240 messages."))
        self.assertIn("Records that match (no AI was used):\n  Jan 7, 2019 · person · Anna Berg", shown)

    def test_a_model_is_told_the_summary_and_may_not_contradict_it(self):
        seen = {}

        def model(system, prompt):
            seen["prompt"] = prompt
            return ask.NO_ANSWER

        shown = ask.answer(self.found, "who do i text the most", model, today=TODAY)
        self.assertIn("Counted from these records, and true: I wrote most with Anna Berg: 1,240 messages.", seen["prompt"])
        self.assertTrue(shown.startswith("From your numbers (no AI was used): I wrote most"))

    def test_every_number_is_a_direct_count(self):
        """The numbers in each sentence, counted again here straight from the records, without answers.py."""
        found = [record for record in self.found if record["kind"] != "chat"]
        of = lambda kind, year="": [r for r in found if r["kind"] == kind and r["day"].startswith(year)]  # noqa: E731

        def person(name):
            text = next(r for r in of("person") if r["text"].startswith(name + ":"))["text"]
            return int(re.search(r"([\d,]+) messages$", text).group(1).replace(",", ""))

        def monthly(name, year):
            return sum(int(n) for r in of("messages", year) for n in re.findall(re.escape(name) + r" \((\d+)\)", r["text"]))

        def photos(year):
            return sum(int(re.match(r"([\d,]+) photo", r["text"]).group(1).replace(",", "")) for r in of("photos", year)
                       if re.match(r"\d", r["text"]))

        def moods(year=""):
            return Counter(re.match(r"Mood mostly (\w+)", r["text"]).group(1) for r in of("mood", year))

        people = sorted((person(r["text"].split(":")[0]), r["text"].split(":")[0]) for r in of("person") if "(group)" not in r["text"])
        trips = of("trip")
        days = [int(re.search(r", (\d+) days,", r["text"]).group(1)) for r in trips]
        sleep = [int(h) * 60 + int(m) for h, m in (re.match(r"Slept (\d+) h (\d+) min", r["text"]).groups() for r in of("sleep"))]
        steps = [int(re.match(r"([\d,]+) steps", r["text"]).group(1).replace(",", "")) for r in of("steps")]
        mood_2025 = moods("2025")
        counts = {
            "who do i text the most": [n for n, _ in people[::-1][:3]],
            "who did I talk to least": [n for n, _ in people[:3]],
            "who did I talk to most in 2024": [2024, monthly("Anna Berg", "2024"), monthly("Leo Hart", "2024"), monthly("Grandpa", "2024")],
            "who did I talk to least in 2025": [2025, monthly("Sofia Lind", "2025"), monthly("Mom", "2025"), monthly("Grandpa", "2025")],
            "what was my longest trip": [max(days)],
            "what was my shortest trip": [min(days)],
            "how many trips did I take": [len(trips)],
            "how many countries have I been to": [len({c for r in trips for c in re.search(r"\(([^()]*)\), [A-Z]", r["text"]).group(1).split(", ")})],
            "how many books did I read in 2023": [len(of("book read", "2023")), 2023],
            "how many books have I read": [len(of("book read"))],
            "how many posts did I write in 2021": [sum(len(of(kind, "2021")) for kind in ("Facebook post", "Instagram post", "X post")), 2021],
            "how many facebook posts did I write": [len(of("Facebook post"))],
            "how many photos did I take in 2025": [photos("2025"), 2025],
            "how many messages did I get in 2025": [2025, sum(int(n) for r in of("messages", "2025") for n in re.findall(r"\((\d+)\)", r["text"]))],
            "how many messages did I send Anna in 2020": [2020, monthly("Anna Berg", "2020")],
            "how many msgs with mum in 2021": [2021, monthly("Mom", "2021")],
            "when was I happiest": [len(of("mood")), moods()["rad"], moods()["good"], moods()["meh"], moods()["bad"]],
            "was I happy last year?": [2025, sum(mood_2025.values()), mood_2025["rad"], mood_2025["good"], mood_2025["meh"], mood_2025["bad"]],
            "am I sleeping worse than I used to?": [3, int(sum(sleep[-3:]) / 3) // 60, int(sum(sleep[-3:]) / 3) % 60, len(sleep) - 3,
                                                    int(sum(sleep[:-3]) / (len(sleep) - 3)) // 60, int(sum(sleep[:-3]) / (len(sleep) - 3)) % 60],
            "do I walk less than before": [3, int(sum(steps[-3:]) / 3), len(steps) - 3, int(sum(steps[:-3]) / (len(steps) - 3))],
            "which year did I take the most photos": [max(range(2019, 2026), key=lambda year: photos(str(year))), max(photos(str(year)) for year in range(2019, 2026))],
            "How does this year compare with last year?": [2025, len(of("trip", "2025")), len(of("my note", "2025")) + len(of("Keep note", "2025")),
                                                           sum(len(of(kind, "2025")) for kind in ("Facebook post", "Instagram post", "X post"))],
        }
        for question, wanted in counts.items():
            said = [int(n.replace(",", "")) for n in re.findall(r"\d[\d,]*", self.summary(question))]
            rest = iter(said)
            self.assertTrue(all(any(n == m for m in rest) for n in wanted), f"{question}: {wanted} in {said}")  # in this order

    def test_the_testers_questions_find_better_lines(self):
        lines = self.lines
        # "last" selects: it no longer finds "last message", so the trips come back, not the people
        self.assertEqual({line.split(" · ")[1] for line in lines("what was my last trip", 5)}, {"trip"})
        # a holiday is a time; nothing is from then, so the latest records come, my own words first
        self.assertEqual(ask.outside(ask.search(self.found, "what did I do last Christmas", 30, TODAY), "what did I do last Christmas", TODAY),
                         "December 2025")
        self.assertEqual(lines("what did I do last Christmas"), lines("what happened"))
        self.assertEqual(lines("what happened"), ["Apr 5, 2025 · my note · Two weeks in Japan: Tokyo and a day in Kyoto.",
                                                  "Apr 15, 2025 · Facebook post · Two weeks in Japan, and I want to stay forever.",
                                                  "Apr 8, 2025 · Instagram post · Cherry blossoms, finally"])
        recently = ask.answer(self.found, "what have I been up to recently", today=TODAY)
        self.assertTrue(recently.startswith("Nothing from October to December 2026. Your records end in August 2025. The latest"))
        self.assertEqual(ask.data_ends(self.found, "what have I been up to recently", TODAY), "August 2025")
        self.assertIsNone(ask.data_ends(self.found, "what did I do in 2010", TODAY))  # before the records: the closest, not the latest
        # my own note before a month of searches about cats
        self.assertEqual(lines("when did I get my cat?", 2), ["Mar 9, 2024 · my note · Adopted Pixel the cat",
                                                             "Mar 2024 · searches · Searched for kitten first week; is my cat allowed cheese; cat names"])
        # a feeling word ranks the moods on its side, not the earliest diary line
        self.assertEqual(lines("when was i sad"), ["Dec 2023 · mood · Mood mostly bad (14 days)", "Nov 2024 · mood · Mood mostly bad (14 days)",
                                                   "Jan 2025 · mood · Mood mostly bad (14 days)"])
        self.assertEqual(lines("was I happy last year?", 1), ["Apr 2025 · mood · Mood mostly rad (14 days)"])
        # a typo is read as the one word of the records it's a letter away from
        self.assertEqual(ask.corrected(self.found, "lisbn", TODAY), ("lisbon", [("lisbn", "lisbon")]))
        self.assertEqual(lines("lisbn", 1), ["Aug 13, 2021 · calendar · Flight to Lisbon"])
        self.assertEqual(ask.corrected(self.found, "When did I mvoe?", TODAY), ("When did I move?", [("mvoe", "move")]))
        # a short form is the word it stands for
        self.assertIn("birthday", " ".join(lines("what did i do for my bday", 3)))
        # "did I ever" with a word no record has: nothing, in any case
        self.assertEqual(ask.best(self.found, "did i ever go to brazil", 30, TODAY), [])
        self.assertEqual(ask.best(self.found, "Did I ever go to Brazil?", 30, TODAY), [])
        self.assertEqual(ask.best(self.found, "have I ever been to Peru", 30, TODAY), [])
        self.assertEqual(lines("Have I been to Japan?", 1)[0][:23], "Apr 5, 2025 · trip · Tr")

    def test_holidays_are_times(self):
        spans = lambda question, day=TODAY: ask.dates_in(question, day)[2]  # noqa: E731
        self.assertEqual(spans("what did I do last Christmas"), [("2025-12", "2025-12")])  # this year's hasn't come yet
        self.assertEqual(spans("last Christmas", "2026-12-26"), [("2026-12", "2026-12")])
        self.assertEqual(spans("this Christmas"), [("2026-12", "2026-12")])
        self.assertEqual(spans("Christmas 2023"), [("2023-12", "2023-12")])
        self.assertEqual(spans("xmas 2024"), [("2024-12", "2024-12")])
        self.assertEqual(spans("New Year's Eve 2023"), [("2023-12", "2023-12")])
        self.assertEqual(spans("nye 2023"), [("2023-12", "2023-12")])
        self.assertEqual(spans("last New Year"), [("2026-01", "2026-01")])
        self.assertEqual(spans("last Halloween"), [("2026-10", "2026-10")])
        self.assertEqual(spans("last Thanksgiving"), [("2026-11", "2026-11")])  # Nov 26, 2026
        self.assertEqual(spans("last Thanksgiving", "2026-11-20"), [("2025-11", "2025-11")])
        self.assertEqual(spans("last Easter"), [("2026-04", "2026-04")])  # Apr 5, 2026
        self.assertEqual(spans("Easter 2024"), [("2024-03", "2024-03")])  # Mar 31, 2024
        self.assertEqual([ask.easter(year).isoformat() for year in (2019, 2024, 2025, 2026)], ["2019-04-21", "2024-03-31", "2025-04-20", "2026-04-05"])
        self.assertEqual(ask.dates_in("what did I do at Christmas?", TODAY), (set(), {12}, []))  # any year's December
        self.assertEqual(ask.dates_in("at Easter", TODAY), (set(), set(), []))  # its month changes: no time
        self.assertEqual(spans("в прошлое Рождество"), [("2026-01", "2026-01")])  # Orthodox Christmas, January 7
        self.assertEqual(ask.dates_in("Что я делала на Новый год?", TODAY), (set(), {1}, []))
        self.assertEqual(ask.dates_in("в новом году", TODAY), (set(), set(), []))  # "in the new year" is no holiday
        self.assertEqual(ask.asked_time("what did I do last Christmas", TODAY), "December 2025")

    def test_selecting_words_are_words_only_in_quotation_marks(self):
        self.assertEqual(ask.read("what was my last trip")["own"], [])
        self.assertEqual(ask.read("who do i text the most")["own"], [])
        self.assertEqual(ask.read('what did I do on "first day"')["own"], ["first", "day"])
        self.assertEqual(self.lines('what did I do on "first day"', 2), ["Jun 3, 2024 · diary · First day at Lumen. Everyone was kind.",
                                                                       "Mar 2, 2019 · Facebook post · First day at the bookshop. Smells like paper and coffee."])

    def test_short_forms(self):
        self.assertEqual(ask.in_full("my bday pics with mum on nye"), "my birthday photos with mom on new year's eve")
        self.assertEqual(ask.words("Toast for a grandfather's 90th birthday"), ask.words("Toast for a grandpa's 90th birthday"))
        self.assertEqual(ask.summary(self.found, "how many msgs with mama in 2021", TODAY)["text"], SAID["how many msgs with mum in 2021"])

    def test_typos(self):
        self.assertEqual(ask.one_edit("lisbn", "lisbon"), True)
        self.assertEqual(ask.one_edit("mvo", "mov"), True)  # two neighbors swapped
        self.assertEqual(ask.one_edit("lisbon", "lisbon"), False)
        self.assertEqual(ask.spelled("mvoe", "mov"), "move")
        # never a word that some record has, nor a word questions use for what they ask
        self.assertEqual(ask.corrected(self.found, "When did I move to Lisbon?", TODAY)[1], [])
        self.assertEqual(ask.corrected(self.found, "how many calendar events in 2021", TODAY)[1], [])
        self.assertEqual(ask.corrected(self.found, "what did grandma say", TODAY)[1], [])  # not "grandpa"
        self.assertEqual(ask.corrected(self.found, "did i ever go to brazil", TODAY)[1], [])  # nothing is one letter away

    def test_a_summary_with_no_search_result(self):
        trip = {"day": "2025-04-05", "kind": "trip", "text": "Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos"}
        self.assertEqual(ask.search([trip], "how many countries", 30, TODAY), [])
        shown = ask.answer([trip], "how many countries", today=TODAY)
        self.assertEqual(shown, "From your numbers (no AI was used): I went to 1 country on my trips: Japan.\n\n"
                                "Records that match (no AI was used):\n"
                                "  Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos")
        # a trip's record names three countries at most: then there may be more
        long = {"day": "2024-05-01", "kind": "trip", "text": "Trip to A, B, C (Spain, France, Italy), May 1–20, 2024, 20 days, 3 photos"}
        self.assertEqual(ask.summary([long, trip], "how many countries have I been to", TODAY)["text"],
                         "I went to at least 4 countries on my trips: Spain, France, Italy and Japan.")

    def test_messages_left_out_of_a_monthly_line_are_not_guessed(self):
        entry = lambda day, kind, text: {"day": day, "kind": kind, "text": text}  # noqa: E731
        names = ["Ana", "Ben", "Cy", "Dee", "Eve", "Flo"]
        found = [entry("2020-01-01", "person", f"{name}: first message Jan 1, 2020, last message Dec 1, 2020, 50 messages") for name in names]
        found += [entry("2020-01-01", "person", "Gus: first message Jan 1, 2020, last message Dec 1, 2020, 7 messages")]
        found += [entry("2020-03", "messages", "Messages with Ana (20), Ben (9), Cy (8), Dee (7), Eve (6), Flo (5)"),
                  entry("2020-04", "messages", "Messages with Ana (3), Gus (7)")]
        # Gus isn't in March's line of six, so he had 7 to 12 messages: Ana's lead is sure, but not whether Ben's 9 comes
        # before Gus; Flo's 5 is surely the least, and Eve's 6 next, but not whether Dee's 7 comes before Gus
        self.assertEqual(ask.summary(found, "who did I talk to most in 2020", TODAY)["text"], "In 2020 I wrote most with Ana: 23 messages.")
        self.assertEqual(ask.summary(found, "who did I talk to least in 2020", TODAY)["text"],
                         "In 2020 I wrote least with Flo: 5 messages. Then Eve (6).")
        self.assertEqual(ask.summary(found, "how many messages with Gus in 2020", TODAY)["text"],
                         "In 2020 Gus and I wrote at least 7 messages to each other.")
        self.assertIsNone(ask.summary(found, "how many messages did I get in 2020", TODAY))  # March isn't known in full

    def test_speed(self):
        """Ask on a life ten times Mira's runs well within a second here, after the words are counted once."""
        many = [dict(record, day=str(int(record["day"][:4]) - 7 * n) + record["day"][4:]) for n in range(10) for record in self.found]
        many.sort(key=lambda record: record["day"])
        ask.best(many, "warm up", 30, TODAY)
        start = time.perf_counter()
        for question in list(SAID)[:10]:
            ask.summary(many, question, TODAY)
            ask.best(many, question, 30, TODAY)
        self.assertLess((time.perf_counter() - start) / 10, 1.0)


if __name__ == "__main__":
    unittest.main()
