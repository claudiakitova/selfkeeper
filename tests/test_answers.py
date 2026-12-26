"""Answers from my numbers (answers.py) and the words Ask reads differently since seven testers tried it on Irene's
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
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
import answers  # noqa: E402
import ask  # noqa: E402
import selfkeeper  # noqa: E402
import irene_2025  # noqa: E402

TODAY = "2026-12-13"

# What each shape says about Irene, word for word: the testers' own questions first, then more of the same shapes.
SAID = {
    # who most / least
    "who do i text the most": "I wrote most with Anna Berg: 1,240 messages. Then Leo Hart (1,122) and Grandpa (821).",
    "who did I talk to least": "I wrote least with Sofia Lind: 111 messages. Then Daniel Ross (181) and Mom (732). Group chats are left out.",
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
    "how many messages did I send Anna in 2020": "In 2020 Anna Berg and I wrote 204 messages to each other; my data doesn't say who wrote how many.",
    "how many msgs with mum in 2021": "In 2021 Mom and I wrote 126 messages to each other.",
    "how many messages with Leo": "Leo Hart and I wrote 1,122 messages to each other.",
    # first and last message
    "When did I first talk to Anna Berg?": "The first message between Anna Berg and me was on Jan 7, 2019.",
    "When did I last talk to Sofia?": "The last message between Sofia Lind and me was on Aug 24, 2025.",
    "when did I last text my mum": "The last message between Mom and me was on Aug 28, 2025.",
    # mood
    "when was I happiest": "From January 2023 to August 2025 I marked my mood on 448 days: 63 were very good, 182 good, 106 okay, 84 bad and 13 awful. My best months were May 2023, Jun 2023 and Apr 2025, and my lowest were Dec 2023, Jan 2025 and Nov 2023.",
    "when was i sad": "From January 2023 to August 2025 I marked my mood on 448 days: 63 were very good, 182 good, 106 okay, 84 bad and 13 awful. My lowest months were Dec 2023, Jan 2025 and Nov 2023, and my best were May 2023, Jun 2023 and Apr 2025.",
    "was I happy last year?": "In 2025 I marked my mood on 112 days: 16 were very good, 48 good, 26 okay, 19 bad and 3 awful. My best months were Apr 2025 and Mar 2025, and my lowest were Jan 2025 and May 2025.",
    "Was I stressed in the spring of 2024?": "From March to May 2024 I marked my mood on 42 days: 4 were very good, 23 good, 8 okay and 7 bad.",
    "how did I feel in May 2024": "In May 2024 I marked my mood on 14 days, mostly good.",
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
NO_SUMMARY = ["what did I do last Christmas", "what happened", "what have I been up to recently", "lisbn",
              "what did i do for my bday", "did i ever go to brazil", "Who did I talk to this year?",
              "what was my last trip with Leo",
              "How many hours did I work in 2024?",
              "how many books about Japan did I read"]


class Answers(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.found = ask.records(selfkeeper.build(str(irene_2025.folder()), []))

    def summary(self, question):
        said = ask.summary(self.found, question, TODAY)
        return said and said["text"]

    def lines(self, question, limit=3):
        return [ask.line(record) for record in ask.best(self.found, question, limit, TODAY)]

    def test_round_seven_confident_wrong_tops(self):
        """What round 7's testers asked and got a confident wrong top for: a sentence that answers, or one that says my
        data doesn't know (alone, so nothing that ranked first is shown under it)."""
        said = {
            "where was I born": "My data doesn't say where I was born.",
            "где я родился": "В моих данных нет места моего рождения.",
            "what is my mom's name": "My data doesn't say who my parents are.",
            "when did I last see Leo": "I live with Leo Hart: we moved in together on Apr 1, 2022.",
            "when did I last see grandpa": "My data doesn't say when I last saw Grandpa. We last wrote on Aug 28, 2025.",
            "who is my best friend": "I haven't said who my best friend is. I wrote most with Anna Berg: 1,240 messages.",
            "which month did I take the most photos": "I took the most photos in April 2025: 27.",
            "where did I work": "LinkedIn says I work at Lumen Studio as Senior Designer, since Jun 2024. Before that: Studio Kran and Corner Books.",
            "где я работаю": "По LinkedIn, сейчас моя работа: Lumen Studio, Senior Designer, с 2024 года. До этого: Studio Kran и Corner Books.",
            "what was my best month": "My best month was May 2023. Next come Jun 2023 and Apr 2025.",
            "what was my worst month": "My lowest month was Dec 2023. Next come Jan 2025 and Nov 2023.",
            "какой был мой самый счастливый месяц": "Мой лучший месяц: май 2023. Дальше июнь 2023 и апрель 2025.",
            "why did I feel so bad in november": "My lowest November was November 2023: as often okay as bad.",
            "what did I do on this day": "On this day in 2022 I wrote to Grandpa: “Next weekend, I promise”",
        }
        for question, text in said.items():
            self.assertEqual(self.summary(question), text, question)
        self.assertTrue(ask.summary(self.found, "where was I born", TODAY)["alone"])
        self.assertTrue(self.summary("how many people are in my life").startswith("I wrote with 6 people in my chats."))
        # a note in my own words answers it, in either language
        born = [{"day": "1990", "kind": "my note", "text": "Born in Brno"}] + self.found
        self.assertEqual(ask.summary(born, "where was I born", TODAY)["text"], "I was born in Brno in 1990.")
        self.assertEqual(ask.summary(born, "где я родилась", TODAY)["text"], "Место рождения: Brno, 1990.")

    def test_i_live_with_nobody_after_an_end(self):
        """The day we moved in together answers no question after a later line says they died, or that we parted."""
        for text in ("Leo died", "Broke up with Leo", "Leo moved out", "Leo's funeral"):
            later = self.found + [{"day": "2025-08-20", "kind": "my note", "text": text}]
            said = ask.summary(later, "when did I last see Leo", TODAY)
            self.assertNotIn("I live with", said["text"] if said else "", text)
            self.assertNotIn("Moved in", " ".join(record["text"] for record in (said or {}).get("records", [])), text)
        still = self.found + [{"day": "2025-08-20", "kind": "my note", "text": "Dinner with Leo"}]
        self.assertTrue(ask.summary(still, "when did I last see Leo", TODAY)["text"].startswith("I live with Leo Hart"))

    def test_a_whole_time(self):
        """What a year, a season or a month was like: where I lived, my trips and whom I wrote with most, with my own lines
        from then first behind it. A day, a holiday, a trip or a person is another question."""
        said = {
            "What was my 2025 like?": "In 2025 I lived in Berlin and went to Tokyo and Kyoto in April. I wrote most with Anna Berg, Leo Hart and Grandpa.",
            "What will my 2025 be like?": "In 2025 I lived in Berlin and went to Tokyo and Kyoto in April. I wrote most with Anna Berg, Leo Hart and Grandpa.",
            "how was last year": "In 2025 I lived in Berlin and went to Tokyo and Kyoto in April. I wrote most with Anna Berg, Leo Hart and Grandpa.",
            "2019": "In 2019 I lived in Berlin and went to Kraków in October. I wrote most with Anna Berg and Mom.",
            "what was my life like in 2019": "In 2019 I lived in Berlin and went to Kraków in October. I wrote most with Anna Berg and Mom.",
            "my 2021 recap": "In 2021 I lived in Berlin and went to Lisbon and Sintra in August. I wrote most with Leo Hart, Grandpa and Anna Berg.",
            "how was summer 2022": "From June to August 2022 I lived in Berlin and went to Lisbon and Cascais in July. I wrote most with Anna Berg, Leo Hart and Grandpa.",
            "what was April 2025 like": "In April 2025 I lived in Berlin, took 27 photos and went to Tokyo and Kyoto.",
            "Каким был 2019 год?": "В 2019 году мой дом был в Берлине. Поездка: Краков (октябрь). Больше всего переписки с Anna Berg и мамой.",
            "итоги 2022": "В 2022 году мой дом был в Берлине. Поездка: Лиссабон и Кашкайш (июль). Больше всего переписки с Leo Hart, Anna Berg и дедушкой.",
        }
        for question, text in said.items():
            self.assertEqual(self.summary(question), text, question)
        for question in ("how was my trip in 2025", "how was Japan in 2025", "how was I in 2022", "how was yesterday", "how was last week",
                         "how was Christmas 2024", "how was July 12, 2021", "how was work in 2024", "what does Leo like", "what was 2010 like", "what will 2026 be like"):
            self.assertIsNone(self.summary(question), question)
        behind = ask.summary(self.found, "what was 2019 like", TODAY)["records"]
        self.assertEqual([(record["kind"], record["day"]) for record in behind[:4]],
                         [("my note", "2019-03-01"), ("my note", "2019-09-02"), ("trip", "2019-10-11"), ("home", "2019-01")])
        # "my year" is this one, and in January and February the one before
        self.assertTrue(ask.summary(self.found, "how was my year", "2025-12-23")["text"].startswith("In 2025 I lived in Berlin"))
        self.assertTrue(ask.summary(self.found, "my year in review", "2026-01-10")["text"].startswith("In 2025 I lived in Berlin"))
        self.assertTrue(ask.summary(self.found, "how was my year", "2025-06-10")["text"].startswith("In 2025 so far I lived in Berlin"))
        # only photos: how many; many trips: the longest
        photos = [{"day": "2012-05", "kind": "photos", "text": "214 photos, taken in Brno (200), Prague (14)"}]
        self.assertEqual(ask.summary(photos, "what was 2012 like", TODAY)["text"], "In 2012 I took 214 photos.")
        trips = [{"day": f"2012-0{n}-03", "kind": "trip", "text": f"Trip to {place} (Italy), {month} 3–{end}, 2012, {end - 2} days, 9 photos"}
                 for n, (place, month, end) in enumerate((("Rome", "Jan", 5), ("Milan", "Feb", 9), ("Turin", "Mar", 6), ("Genoa", "Apr", 5)), 1)]
        self.assertEqual(ask.summary(trips, "what was 2012 like", TODAY)["text"], "In 2012 I went on 4 trips, the longest to Milan in February.")
        self.assertEqual(ask.summary(trips[:3], "what was 2012 like", TODAY)["text"], "In 2012 I went to Rome in January, to Milan in February and to Turin in March.")

    def test_what_something_was_like(self):
        """"Like" at the end of "what was it like" is no word to search for; in "what does Leo like" it is."""
        for question, own in (("what was Japan like", ["japan"]), ("what did the flat look like", ["flat"]), ("what was it like in Lisbon", ["lisbon"]),
                              ("what does Leo like", ["leo", "lik"]), ("what did I like in 2019", ["lik"])):
            self.assertEqual(ask.read(question)["own"], own, question)

    def test_each_shape_says_exactly(self):
        for question, said in SAID.items():
            self.assertEqual(self.summary(question), said, question)

    def test_their_words_are_told_on_the_day_they_wrote(self):
        """Grandpa wrote on Aug 16, 2025 and I answered the next morning: each side has its own day, also at the end of a
        month (Irene's data, and one made here)."""
        line = "Aug 17, 2025 · chat · Grandpa, Aug 16, 2025: “Love you, sweetheart” Me: “Love you too, Grandpa”"
        self.assertIn(line, [ask.line(record) for record in self.found])
        life = selfkeeper.Life([])
        life.conversation("Leo", [("2021-08-31", False, "Movie tonight?", 0), ("2021-09-01", True, "slept through it", 30000)])
        found = ask.records(life)
        self.assertEqual(ask.line(found[0]), "Sep 1, 2021 · chat · Leo, Aug 31, 2021: “Movie tonight?” Me: “slept through it”")
        said = lambda question, today: ask.summary(found, question, today)["text"]  # noqa: E731
        self.assertEqual(said("what did I do on this day", "2025-09-01"), "On this day in 2021 I wrote to Leo: “slept through it”")
        self.assertEqual(said("what did I do on this day", "2025-08-31"), "On this day in 2021 Leo wrote to me: “Movie tonight?”")
        self.assertEqual(said("что было в этот день", "2025-08-31"), "В этот день в 2021 году, Leo: «Movie tonight?».")
        # asked about August, the message of Aug 31 is there although I answered in September
        self.assertTrue(ask.record_on_time(found[0], {"2021"}, {8}, []))
        self.assertTrue(ask.record_on_time(found[0], {"2021"}, {9}, []))
        self.assertFalse(ask.record_on_time(found[0], {"2021"}, {10}, []))

    def test_no_summary_when_the_question_is_no_shape_or_the_numbers_are_not_there(self):
        for question in NO_SUMMARY:
            self.assertIsNone(self.summary(question), question)

    def test_the_records_behind_a_summary_come_first(self):
        said = ask.summary(self.found, "who do i text the most", TODAY)
        self.assertEqual([record["text"].split(":")[0] for record in said["records"]][:3], ["Anna Berg", "Leo Hart", "Grandpa"])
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

        def marked(year=""):
            return sum(int(re.search(r"\((\d+) days?\)", r["text"]).group(1)) for r in of("mood", year))

        def moods(year=""):
            return Counter(mood for r in of("mood", year) for _, mood in r["moods"])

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
            "when was I happiest": [marked(), moods()["rad"], moods()["good"], moods()["meh"], moods()["bad"], moods()["awful"]],
            "was I happy last year?": [2025, marked("2025"), mood_2025["rad"], mood_2025["good"], mood_2025["meh"], mood_2025["bad"]],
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
        # "what happened" is answered with the newest records: the latest month first, my own words first in each month
        self.assertEqual(lines("what happened"), ["Aug 2025 · messages · Messages with Anna Berg (24), Leo Hart (17), Mom (14), Grandpa (12), Sofia Lind (5)",
                                                  "Aug 2025 · photos · 2 photos, taken in Berlin (2)",
                                                  "Aug 2025 · mood · Mood most often okay (14 days)"])
        self.assertEqual([line[:8] for line in lines("what happened", 30)][-1], "Apr 2025")  # the newest months, not April first
        recently = ask.answer(self.found, "what have I been up to recently", today=TODAY)
        self.assertTrue(recently.startswith("Nothing from October to December 2026. My data ends in August 2025. These are the latest.\n"))
        self.assertEqual(ask.data_ends(self.found, "what have I been up to recently", TODAY), "August 2025")
        self.assertIsNone(ask.data_ends(self.found, "what did I do in 2010", TODAY))  # before the records: the closest, not the latest
        # my own note before a month of searches about cats
        self.assertEqual(lines("when did I get my cat?", 2), ["Mar 9, 2024 · my note · Adopted Pixel the cat",
                                                             "Mar 2024 · searches · Searched for kitten first week; is my cat allowed cheese; cat names"])
        # a feeling word ranks the moods on its side, not the earliest diary line
        self.assertEqual(lines("when was i sad"), ["Dec 2023 · mood · Mood most often bad (14 days)", "Jan 2025 · mood · Mood most often bad (14 days)",
                                                   "Nov 2023 · mood · Mood as often okay as bad (14 days)"])
        self.assertEqual(lines("was I happy last year?", 1), ["Mar 2025 · mood · Mood mostly good (14 days)"])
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

    def test_my_own_birthday_with_the_age_in_it(self):
        """The same two lists as on the phone (mobile/tests/birthdays.test.ts)."""
        def whose(text, kind="my note"):
            told = answers.birthday_in({"day": "2026-03-08", "kind": kind, "text": text}, lambda name: False)
            return told[0] if told else None
        for text in [
            "My birthday", "my birthday!", "My 34th birthday", "My 34th birthday: Cake on the balcony.", "My 34th bday", "My 1st birthday",
            "My 40th birthday party", "My thirtieth birthday", "My twenty-first birthday", "Today is my birthday", "My birthday on the boat", "My birthday in Lisbon",
            "My 34th birthday was lovely", "Мой день рождения", "Мой 34-й день рождения", "мой 34 день рождения: торт на балконе", "Моё 34-летие", "мое 40-летие",
            "Сегодня мой день рождения", "Мой др", "My 40th", "My 30th!", "my 50th: Everyone came.", "Turned 34 today",
            "I turned 34 today", "Just turned 30 today!", "I'm 34 today", "I am 34 years old today", "Мне сегодня 34", "Сегодня мне исполнилось 34",
        ]:
            self.assertEqual(whose(text), "me", text)
        for text in [
            "Mom's 60th birthday", "My mom's 60th birthday", "My cat's 3rd birthday", "My sister's birthday", "Leo's 40th", "My birthday wish list",
            "My 34th birthday plans", "My birthday is in two weeks", "My birthday is on June 3", "My birthday on Saturday", "My 34th birthday next week", "My 40th day in the new city",
            "My 40th run", "My 30th: the marathon at last", "My 10th", "My 34th", "My 3rd coffee", "Turned 34 pages",
            "Turned 34 heads", "Turned the heating on today", "I'm 34 weeks today", "I'm 34 minutes late", "I'm 100% sure", "My 34 favorite songs",
            "My 2 cents", "Birthday", "Мой день рождения через неделю", "Мой день рождения в субботу", "Мой друг и его день рождения", "Мой 34-й день в новом городе",
            "Мое 34-е письмо", "Мне сегодня 5 писем пришло", "Мне 34 раза звонили", "День рождения моей мамы",
        ]:
            self.assertNotEqual(whose(text), "me", text)
        self.assertEqual(whose("Mom's 60th birthday"), "Mom")
        self.assertIsNone(whose("My 40th", "Facebook post"))
        self.assertEqual(whose("My 34th birthday", "Facebook post"), "me")
        told = self.found + [{"day": "2026-03-08", "kind": "my note", "text": "My 34th birthday: Cake on the balcony."}]
        self.assertEqual(ask.summary(told, "when is my birthday", TODAY)["text"], "My birthday is on March 8, from my notes.")

    def test_a_greeting_in_a_chat_is_theirs(self):
        """The same rule as on the phone (mobile/tests/birthdays.test.ts)."""
        def whose(text, person="Leo Hart"):
            told = answers.wished(text, person, lambda name: name in ("Anna", "Anna Berg", "Leo", "Mom", "Grandpa"))
            return told and (told[0] or "theirs, when it comes back")

        for text in ("Happy birthday, Leo!", "happy bday leo", "Hey, happy birthday Leo!!", "С днём рождения, Leo!"):
            self.assertEqual(whose(text), "Leo Hart", text)
        self.assertEqual(whose("Happy birthday, Dan! See you tonight", "Daniel Ross"), "Daniel Ross")
        self.assertEqual(whose("С др, Маш!", "Маша Кузнецова"), "Маша Кузнецова")
        for text in ("Happy birthday!", "happy bday bro", "Happy Birthday Beautiful!!", "Happy birthday, sis", "HBD!!", "happy b-day 🎂", "omg happy birthday", "Leo, happy birthday!!",
                     "🎉🎉 Happy birthday my dear friend", "happy birthday to you", "Happy birthday to the best roommate", "Happy birthday and have fun tonight", "С днём рождения, солнышко!",
                     "Поздравляю тебя с днём рождения!", "с др, братан", "Привет! С днюхой"):
            self.assertEqual(whose(text), "theirs, when it comes back", text)
        self.assertEqual([whose("Happy birthday to Anna!"), whose("Happy birthday, Grandpa!"), whose("Happy birthday to my sister")], ["Anna", "Grandpa", "Sister"])
        for text in ("Happy birthday to me", "happy birthday to your mom", "Did you say happy birthday to him?", "We sang “Happy birthday” all night", "Happy birthday party on Friday?",
                     "С днём рождения сына!", "Is it your birthday?"):
            self.assertIsNone(whose(text), text)
        self.assertEqual(whose("Happy birthday, Anna!", "Book club (group)"), "Anna")
        for text in ("Happy birthday!", "Happy Birthday Beautiful!", "Happy birthday, Kim!"):
            self.assertIsNone(whose(text, "Book club (group)"), text)
        self.assertIsNone(whose("Happy birthday!", "+1 (555) 010-7788"))

    def test_round_four_wrong_top_results(self):
        """What seven testers asked on Dec 13, 2026 and got the wrong top result for, one finding after another."""
        meant = lambda question: ask.corrected(self.found, question, TODAY)[1]  # noqa: E731
        top = lambda question, limit=1: self.lines(question, limit)  # noqa: E731
        # 1. a typo is only a word that is no word: "doing" is never "going"; "japn", "кагда" and "лисабоне" are typos
        for question in ("what was I doing a year ago", "How is Grandpa doing?", "wat was i doing summer 22"):
            self.assertEqual(meant(question), [], question)
        self.assertEqual(meant("how many pics in japn"), [("japn", "japan")])
        self.assertEqual(meant("кагда я была в лисабоне"), [("кагда", "когда"), ("лисабоне", "лиссабоне")])
        self.assertEqual(meant("стала ли я спать хуже"), [])  # a verb is no typo for Italy
        self.assertTrue(top("кагда я была в лисабоне")[0].startswith("Aug 13, 2021 · trip · Trip to Lisbon"))
        # 2. a season or holiday with nothing in it: say so, say where my data ends, and show the same one earlier
        self.assertEqual(ask.notice(self.found, "what did I do last summer", TODAY, ask.instead(self.found, "what did I do last summer", TODAY)),
                         ("Nothing from June to August 2026",
                          "My data ends in August 2025. These are from the latest summer I have, June to August 2025."))
        self.assertTrue(all(record["day"][:7] in ("2025-06", "2025-07", "2025-08")
                            for record in ask.best(self.found, "what did I do last summer", 10, "2025-12-13")))
        self.assertEqual(ask.notice(self.found, "что я делала прошлым летом", TODAY, ask.instead(self.found, "что я делала прошлым летом", TODAY)),
                         ("Ничего нет за июнь–август 2026 года",
                          "Мои данные заканчиваются в августе 2025 года. Вот последнее лето, которое у меня есть: июнь–август 2025 года."))
        self.assertEqual(ask.notice(self.found, "where was I last Christmas", TODAY, ask.instead(self.found, "where was I last Christmas", TODAY))[1],
                         "My data ends in August 2025. These are from the latest Christmas I have, December 2024.")
        self.assertIsNone(ask.instead(self.found, "what was I doing a year ago", TODAY))  # a year ago is no season: the latest
        self.assertEqual(ask.notice(self.found, "what was I doing a year ago", TODAY),
                         ("Nothing from December 2025", "My data ends in August 2025. These are the latest."))
        self.assertEqual(top("what was I doing a year ago")[0][:8], "Aug 2025")  # really the latest, not April
        # 3. a season with a year of two or four digits is that summer, and the trip leads
        self.assertEqual(ask.dates_in("wat was i doing summer 22", TODAY)[2], [("2022-06", "2022-08")])
        for question in ("wat was i doing summer 22", "summer 2022", "what did I do in summer 2022"):
            self.assertTrue(top(question)[0].startswith("Jul 2, 2022 · trip · Trip to Lisbon"), question)
        # 4. the newest records, and where my data ends
        for question in ("what is the latest thing you know about me", "what's the newest"):
            self.assertEqual(self.summary(question), "My data ends on Aug 28, 2025: these are the newest things I have.")
            self.assertEqual(top(question)[0][:8], "Aug 2025")
        # checker, round 4: a line dated after today is a plan, not where my data ends
        planned = self.found + [{"day": "2030-01-01", "kind": "calendar", "text": "Flight to Tokyo"}]
        self.assertEqual(ask.summary(planned, "what is the latest thing you know about me", TODAY)["text"],
                         "My data ends on Aug 28, 2025: these are the newest things I have.")
        self.assertNotIn("2030", " ".join(ask.line(record) for record in ask.best(planned, "what is the latest thing you know about me", 5, TODAY)))
        self.assertEqual(ask.data_ends(planned, "what did I do last summer", TODAY), "August 2025")
        self.assertEqual(ask.notice(planned, "what did I do last month", TODAY)[1], "My data ends in August 2025. These are the latest.")
        # 5. who I lost touch with: the oldest last message, never the people I talk to most
        for question in ("who haven't I talked to in a while", "who did I lose touch with"):
            self.assertEqual(self.summary(question), "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.")
            self.assertTrue(ask.summary(self.found, question, TODAY)["records"][0]["text"].startswith("Daniel Ross:"))
        # photos and notes go on by themselves: only my chats say where my chats end
        newer = self.found + [{"day": "2026-12-12", "kind": "note", "text": "Snow at last"}]
        self.assertEqual(ask.summary(newer, "who did I lose touch with", TODAY)["text"], "I haven't written with Daniel Ross since Jun 25, 2024. Group chats are left out.")
        # 6. birthdays: my own isn't known (no guess from a chat line), others' from my calendar or posts, the next ones
        said = ask.summary(self.found, "when is my birthday", TODAY)
        self.assertEqual((said["text"], said["records"], said["alone"]), ("My own birthday isn't in my data.", [], True))
        self.assertEqual(self.summary("when is mom's birthday"), "Mom's birthday is on May 9, from my Facebook post.")
        self.assertEqual(self.summary("when is Anna's birthday"), "Anna's birthday is on March 13, from my calendar.")
        self.assertEqual(self.summary("whose birthday is coming up"),
                         "The next birthdays are Anna's on March 13, Mom's on May 9 and Grandpa's on June 18.")
        self.assertIsNone(self.summary("what did i do for my bday"))  # not a question of when
        # whose are in a month, this one, the next one, or soon; a party in March is not a list of birthdays
        march, none = "The birthday in March is Anna's on March 13.", "No birthday comes up in January. The next one is Anna's on March 13."
        for question, text in (("Who has a birthday in March?", march), ("whose birthday is in march 2027", march), ("March birthdays", march), ("Who was born in March?", march),
                               ("Whose birthday is in January?", none), ("any birthdays next month?", none),
                               ("Any birthdays this week?", "The next birthdays are Anna's on March 13, Mom's on May 9 and Grandpa's on June 18."),
                               ("У кого день рождения в марте?", "День рождения в марте: у Anna 13 марта."),
                               ("Чьи дни рождения в следующем месяце?", "В январе дней рождения нет. Ближайший: у Anna 13 марта.")):
            self.assertEqual(self.summary(question), text, question)
        both = self.found + [{"day": "2025-03-02", "kind": "calendar", "text": "Leo's birthday"}]
        self.assertEqual(ask.summary(both, "whose birthday is in March", TODAY)["text"], "The birthdays in March are Leo's on March 2 and Anna's on March 13.")
        self.assertNotIn("birthday in March is", str(self.summary("Birthday party in March")))
        # what I wished people in chats: the same day in two years, or their name in it; just once is only a maybe
        wished = self.found + [{"day": day, "kind": "chat", "text": text} for day, text in (
            ("2024-04-05", "Leo Hart: “hey” Me: “Happy birthday bro!”"), ("2025-04-05", "Me to Leo Hart: “happy bday!! 🎂”"), ("2023-07-02", "Me to Daniel Ross: “Happy birthday, Dan!”"),
            ("2024-08-20", "Nina Vogel: “miss you” Me: “happy birthday beautiful!”"), ("2024-03-13", "Me to Anna Berg: “Happy birthday, Anna!”"),
            ("2023-09-09", "Grandpa: “Happy birthday!”"), ("2024-09-09", "Grandpa: “Happy birthday!” Me: “Thank you!”"))]
        for question, text in (("when is Leo's birthday", "Leo Hart's birthday is on April 5, from my chats."), ("when is Daniel's birthday", "Daniel Ross's birthday is on July 2, from my chats."),
                               ("when is Nina's birthday", "Maybe on August 20: I wished Nina Vogel a happy birthday that day in 2024."),
                               ("when is grandpa's birthday", "Grandpa's birthday is on June 18, from my notes."),
                               ("whose birthday is next", "The next birthdays are Anna's on March 13, Leo Hart's on April 5 and Mom's on May 9."),
                               ("whose birthday is in August", "No birthday comes up in August. The next one is Anna's on March 13."),
                               ("когда день рождения Лео", "У Leo Hart день рождения 5 апреля, это из моих чатов.")):
            self.assertEqual(ask.summary(wished, question, TODAY)["text"], text, question)
        once = self.found + [{"day": "2025-04-05", "kind": "chat", "text": "Me to Leo Hart: “happy bday!! 🎂”"}]
        self.assertEqual(ask.summary(once, "когда день рождения Лео", TODAY)["text"], "Может быть, 5 апреля: в этот день в 2025 году в чате с Leo Hart есть моё поздравление.")
        # checker, round 4: someone with no birthday in my data gets a plain answer with nothing under it
        for question, text in (("when is grandma's birthday", "Grandma's birthday isn't in my data."), ("when is dad's birthday", "Dad's birthday isn't in my data."),
                               ("when is my sister's birthday", "My sister's birthday isn't in my data."),
                               ("when is Pixel's birthday", "Pixel's birthday isn't in my data."),
                               ("когда день рождения бабушки", "Дня рождения бабушки нет в моих данных.")):
            said = ask.summary(self.found, question, TODAY)
            self.assertEqual((said["text"], said["records"], said["alone"]), (text, [], True), question)
        self.assertEqual(self.summary("when is grandpa's birthday"), "Grandpa's birthday is on June 18, from my notes.")
        # a company that turned 10 isn't a person, nor are __proto__ and toString
        odd = self.found + [{"day": "2024-02-01", "kind": "my note", "text": "The company turned 10"},
                            {"day": "2024-02-02", "kind": "calendar", "text": "__proto__'s birthday"},
                            {"day": "2024-02-03", "kind": "calendar", "text": "toString's birthday"},
                            {"day": "2024-02-04", "kind": "my note", "text": "constructor turned 3"}]
        self.assertEqual(ask.summary(odd, "whose birthday is coming up", TODAY)["text"],
                         "The next birthdays are Anna's on March 13, Mom's on May 9 and Grandpa's on June 18.")
        # 7. a kind of record that doesn't reach the time asked
        self.assertEqual(self.summary("how many steps did I walk in 2023"),
                         "My step counts start in January 2024 and end in June 2025, so I have none for 2023.")
        self.assertEqual(self.summary("how did I sleep last summer"),
                         "My sleep records start in January 2024 and end in June 2025, so I have none for June to August 2026. "
                         "The latest summer I have for this is 2025. In June 2025 I slept 7 h 24 min a night on average.")
        # 8. where I lived, from my homes
        self.assertEqual(self.summary("where did I live"), "From January 2019 to August 2025, where my data ends, I lived in Berlin.")
        self.assertEqual(ask.summary(self.found, "where did I live", "2025-09-10")["text"], "I've lived in Berlin since January 2019.")  # data a month old
        self.assertEqual(self.summary("where did I live in 2022"), "In 2022 I lived in Berlin.")
        # 9. photos in a place with a typo
        self.assertEqual(self.summary("how many pics in japn"), "I took 26 photos in Japan, all in Tokyo.")
        # 10. music: who I listened to most, and that my history has artists, not songs
        self.assertEqual(self.summary("What music did I like?"), "Fleetwood Mac is who I listened to most.")
        self.assertEqual(self.summary("fav song lol"), "My music history names artists, not songs. Fleetwood Mac is who I listened to most.")
        shown = ask.answer(self.found, "What music did I like?", today=TODAY).split("Records that match (no AI was used):\n")[1].splitlines()
        self.assertEqual({line.split(" · ")[1] for line in shown[:5]}, {"music"})  # the music lines lead
        # 11. how I felt around something I wrote about, and why I changed jobs
        self.assertEqual(self.summary("Was I happy at my first design job?"),
                         "My note “First design job” is from Dec 1, 2020, and my mood diary starts in January 2023, so it doesn't say how I felt then.")
        self.assertIn("May 27, 2024 · diary · Last week at the studio. I want to lead projects of my own, and Lumen lets me. Cried a little, laughed more.",
                      top("Why did I change jobs?", 5))
        # 12. "now" is my latest month, said to be the latest
        self.assertEqual(self.summary("am i happy rn"),
                         "The latest month in my mood diary is August 2025: I marked my mood on 14 days, most often okay. I have nothing newer.")
        # 13. what my records don't know, said plainly with nothing under it
        said = ask.summary(self.found, "wheres grandpa from", TODAY)
        self.assertEqual((said["text"], said["alone"]), ("My data doesn't say where Grandpa is from.", True))
        self.assertEqual(ask.answer(self.found, "wheres grandpa from", today=TODAY),
                         "From your numbers (no AI was used): My data doesn't say where Grandpa is from.")
        # 14. the people under a least answer in its order, with the top talker last; only what belongs under a sentence
        least = ask.summary(self.found, "who did I talk to least", TODAY)["records"]
        self.assertEqual([record["text"].split(":")[0] for record in least],
                         ["Sofia Lind", "Daniel Ross", "Mom", "Grandpa", "Leo Hart", "Anna Berg"])
        self.assertNotIn("· time ·", ask.answer(self.found, "how many times did I go to Lisbon", today=TODAY))

    def test_a_note_with_only_a_year_is_told_with_in(self):
        note = {"day": "1994", "kind": "my note", "text": "Learned to swim"}
        self.assertEqual(ask.summary([note], "When did I learn to swim?", TODAY)["text"], "In 1994, my note says: “Learned to swim.”")

    # The checker's round 4 follow-up (Dec 13, 2026): each English sentence fires for its Russian question too.
    PAIRS = (
        ("when did I meet Leo", "On Mar 14, 2021, my note says: “Met Leo: At Anna's birthday party.”"),
        ("когда я познакомилась с Лео", "14 марта 2021, из моей заметки: «Met Leo: At Anna's birthday party»."),
        ("when did I get my cat", "On Mar 9, 2024, my note says: “Adopted Pixel the cat.”"),
        ("когда у меня появился кот", "9 марта 2024, из моей заметки: «Adopted Pixel the cat»."),
        ("when did I first talk to Anna", "The first message between Anna Berg and me was on Jan 7, 2019."),
        ("когда мы с Аней начали переписываться", "Первое сообщение между мной и Anna Berg: 7 января 2019."),
        ("when did Leo and I start texting", "The first message between Leo Hart and me was on Mar 14, 2021."),
        ("когда я впервые поговорила с Лео", "Первое сообщение между мной и Leo Hart: 14 марта 2021."),
        ("how many messages from Mom", "Mom and I wrote 732 messages to each other; my data doesn't say who wrote how many."),
        ("сколько сообщений от мамы", "Мы с мамой написали друг другу 732 сообщения; по моим данным не видно, кто сколько написал."),
        ("how many messages with Mom", "Mom and I wrote 732 messages to each other."),
        ("сколько мы с мамой написали друг другу сообщений", "Мы с мамой написали друг другу 732 сообщения."),
        ("How is Grandpa doing?", "I can't know how Grandpa is today. The newest I have is our last message, on Aug 28, 2025, and my last note "
                                  "about Grandpa, from Jun 18, 2023."),
        ("как я спала прошлым летом", "Мой сон записан с января 2024 по июнь 2025 года, за июнь–август 2026 года записей нет. Последнее лето в этих "
                                      "записях: 2025. В июне 2025 я спала в среднем 7 ч 24 мин за ночь."),
        ("how many steps did I walk last summer", "My step counts start in January 2024 and end in June 2025, so I have none for June to August 2026. "
                                                  "The latest summer I have for this is 2025. In June 2025 I walked 6,011 steps a day on average."),
        ("did I sleep more in 2023 or 2024", "My sleep records start in January 2024 and end in June 2025, so I have none for 2023. In 2024 I slept "
                                             "7 h 7 min a night on average. I can compare 2024 and 2025."),
        ("when was I in Lisbn", "I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022."),
        ("how many times did I go to lisbn", "I went to Lisbon twice: Aug 2021 and Jul 2022."),
        ("когда я была в лиссабне", "Я была в Лиссабоне 2 раза: 13–21 августа 2021 и 2–7 июля 2022."),
        ("skolko soobshenii ot dedushki", "Мы с дедушкой написали друг другу 821 сообщение; по моим данным не видно, кто сколько написал."),
        ("как дела у дедушки", "Как сейчас дела у дедушки, мои данные не знают. Самое новое: наше последнее сообщение 28 августа 2025 и моя "
                               "последняя заметка про дедушку от 18 июня 2023."),
    )

    def test_round_four_follow_up(self):
        for question, said in self.PAIRS:
            self.assertEqual(self.summary(question), said, question)
        # 5e. how someone is: the newest about them first, my last messages with them, then my last words about them
        said = ask.summary(self.found, "How is Grandpa doing?", TODAY)["records"]
        self.assertEqual([record["day"] for record in said[:3]], ["2025-08-28", "2025-08-17", "2023-06-18"])  # what he wrote last has no answer
        self.assertFalse(any(read["english"] == "Delhi" for read in ask.read("как дела у дедушки")["places"] if read))  # «дела» is not Delhi
        # 5j. Russian typed in Latin letters is read in Cyrillic only when as typed it finds nothing, and says so
        self.assertEqual(ask.corrected(self.found, "skolko soobshenii ot dedushki", TODAY),
                         ("сколько сообщений от дедушки", [("skolko", "сколько"), ("soobshenii", "сообщений"), ("ot", "от"), ("dedushki", "дедушки")]))
        for question in ("kogda ya poznakomilas s Leo", "did i ever go to mars", "what did i do in 2010", "who do i text the most"):
            self.assertEqual(ask.corrected(self.found, question, TODAY), (question, []), question)
        # 5b. a why about a change: my own words near it lead, never a post far from it with the same word
        jobs = self.lines("Why did I change jobs?", 3)
        self.assertIn("May 27, 2024 · diary · Last week at the studio. I want to lead projects of my own, and Lumen lets me. Cried a little, laughed more.", jobs)
        self.assertFalse(any(line.startswith("Jan 15, 2021") for line in jobs), jobs)
        # 5c. a count of a month is never the top of a why, and a move my words don't explain is said plainly
        for question in ("почему я переехала в Берлин", "why did I move to Berlin", "why did I take so many photos in 2021"):
            self.assertFalse({line.split(" · ")[1] for line in self.lines(question, 3)} & {"photos", "messages", "music", "steps", "sleep"}, question)
        said = ask.summary(self.found, "почему я переехала в Берлин", TODAY)
        self.assertEqual(said["text"], "Мои данные начинаются в январе 2019 года, когда мой дом уже был в Берлине, поэтому о причинах переезда в них "
                                       "ничего нет. Вот первые записи моей жизни в Берлине.")
        self.assertEqual([ask.line(record) for record in said["records"]][:2],
                         ["Jan 2019 · home · Home in Berlin, Jan 2019 to Aug 2025",
                          "Mar 1, 2019 · my note · Started at the bookshop: The one on the corner of my street."])
        self.assertEqual(self.summary("why did I move to Berlin"), "My data starts in January 2019, when I already lived in Berlin, so it "
                                                                    "doesn't say why I moved there. These are my first lines from Berlin.")

    def test_round_four_one_sentence(self):
        """Where the numbers allow, one sentence instead of a list (findings 15 to 18 of Dec 13, 2026)."""
        said = {
            # 15. sleep and steps over a year or a span
            "how did I sleep in 2024": "In 2024 I slept 7 h 7 min a night on average. My best month was Nov 2024 (7 h 34 min), and my worst was "
                                       "May 2024 (5 h 46 min).",
            "how many steps a day do I walk": "From January 2024 to June 2025 I walked 6,667 steps a day on average. My most active month was "
                                              "Apr 2025 (9,514 steps), and my least active was Jun 2025 (6,011).",
            "How many steps did I walk in April 2025?": "In April 2025 I walked 9,514 steps a day on average.",
            # 16. two years side by side, and a side my records don't reach
            "was I happier in 2022 or 2024": "My mood diary starts in January 2023 and ends in August 2025, so I have none for 2022. "
                                             "In 2024, 87 of the 168 days I marked were good or better. I can compare 2023 and 2024.",
            "was I happier in 2023 or 2024": "About the same: 94 of the 168 days I marked were good or better in 2023, and 87 of 168 in 2024.",
            "did I sleep more in 2024 or 2025": "I slept more in 2025: 7 h 19 min a night on average, against 7 h 7 min in 2024.",
            "did I take more photos in 2021 or 2022": "I took more photos in 2021: 45, against 36 in 2022.",
            "did I text more in 2021 or 2022": "My chats had more messages in 2021: 975, against 837 in 2022.",
            # 17. a place counted, and when
            "how many times did I go to Lisbon": "I went to Lisbon twice: Aug 2021 and Jul 2022.",
            "how many days was I in Istanbul": "I was in Istanbul for 5 days: May 19 to 23, 2023.",
            "when was I in Tokyo": "I was in Tokyo from Apr 5 to 18, 2025.",
            "When did I go to Lisbon?": "I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022.",
            "What year were we in Lisbon?": "I was in Lisbon twice: Aug 13 to 21, 2021 and Jul 2 to 7, 2022.",
            "which year did I go to Japan": "I was in Japan from Apr 5 to 18, 2025.",
            "what month did we go to Istanbul": "I was in Istanbul from May 19 to 23, 2023.",
            "в каком году я была в Лиссабоне": "Я была в Лиссабоне 2 раза: 13–21 августа 2021 и 2–7 июля 2022.",
            "when did I meet Leo": "On Mar 14, 2021, my note says: “Met Leo: At Anna's birthday party.”",
            "when did I get my cat": "On Mar 9, 2024, my note says: “Adopted Pixel the cat.”",
            "how many ppl did i text in 2023": "In 2023 I wrote with 6 people. The most were Anna Berg (174 messages), Leo Hart (163) and Grandpa (129).",
            "Who did I talk to in 2021?": "In 2021 I wrote with 5 people. The most were Leo Hart (390 messages), Grandpa (172) and Anna Berg (169).",
            "Who did I write to in the 2010s?": "From 2010 to 2019 I wrote with 2 people: Anna Berg (192 messages) and Mom (113).",
            # 18. the days I marked my mood, as a person would say it
            "what was my mood in March 2023": "In March 2023 I marked my mood on 14 days, mostly good.",
            "was I happy in 2024": "In 2024 I marked my mood on 168 days: 18 were very good, 69 good, 44 okay, 33 bad and 4 awful. "
                                    "My best months were Aug 2024, May 2024 and Jun 2024, and my lowest were Jan 2024, Nov 2024 and Dec 2024.",
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)

    def test_round_four_in_russian(self):
        """Findings 19 to 23: every sentence in the question's language, with Russian cases, family words and places."""
        said = {
            "какое у меня было настроение в Токио": "Поездка в Токио и в Киото: 5–18 апреля 2025. За эти дни в дневнике настроения: 7 дней, чаще всего «так себе».",
            "когда я была в Токио": "Я была в Токио 5–18 апреля 2025.",
            "где я была летом 2021": "С июня по август 2021 у меня была поездка: Лиссабон и Синтра (Португалия), 13–21 августа 2021, 9 дней.",
            "where was I in summer 2021": "From June to August 2021 I went to Lisbon and Sintra (Portugal), Aug 13 to 21, 2021, 9 days.",
            "где я жила": "С января 2019 по август 2025 мой дом был в Берлине; на этом мои данные заканчиваются.",
            "сколько дней я была в Стамбуле": "В Стамбуле я провела 5 дней: 19–23 мая 2023.",
            "сколько я спала в апреле 2025": "В апреле 2025 я спала в среднем 7 ч 13 мин за ночь.",
            "сколько раз я ездила в Лиссабон": "Я ездила в Лиссабон 2 раза: в августе 2021 и в июле 2022.",
            "была ли я счастливее в 2022 или 2024": "Мой дневник настроения ведётся с января 2023 по август 2025 года, за 2022 год записей нет. В 2024 году «хорошо» или лучше было 87 из 168 отмеченных дней. Могу сравнить 2023 и 2024 годы.",
            "сколько у меня сообщений с мамой": "Мы с мамой написали друг другу 732 сообщения.",
            "сколько сообщений от дедушки": "Мы с дедушкой написали друг другу 821 сообщение; по моим данным не видно, кто сколько написал.",
            "когда я последний раз писала маме": "Последнее сообщение между мной и мамой: 28 августа 2025.",
            "какая была моя последняя поездка": "Моя последняя поездка: Токио и Киото (Япония), 5–18 апреля 2025, 14 дней.",
            "самая короткая поездка": "Моя самая короткая поездка: Краков (Польша), 11–14 октября 2019, 4 дня.",
            "у кого скоро день рождения": "Ближайшие дни рождения: у Anna 13 марта, у мамы 9 мая и у дедушки 18 июня.",
            "откуда дедушка": "В моих данных нет, откуда дедушка.",
            "с кем я давно не общалась": "Дольше всего у меня нет переписки с Daniel Ross: последнее сообщение 25 июня 2024. Групповые чаты не учитываются.",
            "сколько людей я писала в 2023": "В 2023 году я переписывалась с 6 людьми. Больше всего с Anna Berg (174 сообщения), Leo Hart (163) и дедушкой (129).",
            "с кем была переписка в 2019": "В 2019 году у меня переписка с 2 людьми: Anna Berg (192 сообщения) и мамой (113).",
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)
        # the lines above the records, all in Russian, and "yesterday" is a day
        self.assertEqual(ask.notice(self.found, "что я делала вчера", TODAY),
                         ("Ничего нет за 12 декабря 2026 года", "Мои данные заканчиваются в августе 2025 года. Вот самые последние записи."))
        self.assertEqual(ask.notice(self.found, "what did I do yesterday", TODAY)[0], "Nothing from December 12, 2026")
        self.assertTrue(ask.answer(self.found, "что я делала вчера", today=TODAY).startswith("Ничего нет за 12 декабря 2026 года. Мои данные"))
        # the questions to ask next, in the question's language, and each finds its month
        self.assertEqual(ask.next_questions("2019-01", True),
                         ["Что ещё было в январе 2019?", "Какое у меня было настроение в январе 2019?", "С кем была переписка в январе 2019?"])
        self.assertEqual(ask.next_questions("2019"), ["What else happened in 2019?", "How did I feel in 2019?", "Who did I talk to in 2019?"])
        for question in ask.next_questions("2025-04", True):
            self.assertTrue(ask.best(self.found, question, 1, TODAY)[0]["day"].startswith("2025-04"), question)
        # Russian typed in Latin letters: read in Cyrillic, since as typed it finds nothing (round 4 follow-up, 5j)
        shown = ask.answer(self.found, "skolko soobshenii ot dedushki", today=TODAY)
        self.assertTrue(shown.startswith('Read "skolko" as "сколько".'), shown)
        self.assertIn("From your numbers (no AI was used): Мы с дедушкой написали друг другу 821 сообщение", shown)

    def test_two_times_in_one_question_and_how_things_changed(self):
        said = {
            "How many trips did I take from 2019 to 2021?": "I went on 2 trips from 2019 to 2021. The latest was to Lisbon and Sintra (Portugal), "
                                                            "Aug 13 to 21, 2021, 9 days.",
            "How many messages did I send Anna between 2020 and 2022?": "From 2020 to 2022 Anna Berg and I wrote 560 messages to each other; "
                                                                        "my data doesn't say who wrote how many.",
            "How did I sleep in 2024 and 2025?": "In 2024 I slept 7 h 7 min a night on average. My best month was Nov 2024 (7 h 34 min), and my worst was "
                                                 "May 2024 (5 h 46 min). In 2025 I slept 7 h 19 min a night on average. My best month was Jan 2025 "
                                                 "(7 h 24 min), and my worst was May 2025 (7 h 12 min).",
            "Did I sleep better in 2024 or 2025?": "I slept more in 2025: 7 h 19 min a night on average, against 7 h 7 min in 2024.",
            "Did I go on more trips in 2021 or 2022?": "As many trips in 2021 as in 2022: 1 each.",
            "How many trips did I take before 2023?": "I went on 3 trips before 2023. The latest was to Lisbon and Cascais (Portugal), "
                                                      "Jul 2 to 7, 2022, 6 days.",
            "How did I sleep before 2024?": "My sleep records start in January 2024 and end in June 2025, so I have none from before 2024.",
            "Сколько поездок было до 2023 года?": "До 2023 года у меня 3 поездки. Последняя: Лиссабон и Кашкайш (Португалия), 2–7 июля 2022, 6 дней.",
            "Как я спала до 2024 года?": "Мой сон записан с января 2024 по июнь 2025 года, до 2024 года записей нет.",
            "How has my sleep changed?": "In my latest 3 months with a sleep record, Apr 2025 to Jun 2025, I slept 7 h 16 min a night on average. In the 15 "
                                         "months with a record before that, Jan 2024 to Mar 2025, I slept 7 h 10 min. That is about the same as before.",
            "How did my mood change from 2023 to 2024?": "About the same: 94 of the 168 days I marked were good or better in 2023, and 87 of 168 in 2024.",
            "How are 2024 and 2025 different?": "In 2024 my records have no trips, 1 note, 3 posts and 666 messages. "
                                                "In 2025 my records have 1 trip, 2 notes, 3 posts and 459 messages.",
            "When did I change jobs?": "LinkedIn says I work at Lumen Studio as Senior Designer, since Jun 2024. Before that: Studio Kran and Corner Books.",
            "When did I leave my job?": "LinkedIn says I left Studio Kran in May 2024, and started at Lumen Studio in Jun 2024.",
            "Когда я уволилась?": "По LinkedIn, работа в Studio Kran закончилась в мае 2024, а в июне 2024 началась в Lumen Studio.",
            "Was I happy when I changed jobs?": "Around “Started as Senior Designer at Lumen Studio” (Jun 2024), my mood was most often good: "
                                                "I marked it on 14 days in June 2024.",
            "Was I happy when Pixel came?": "Around my note “Adopted Pixel the cat” (Mar 9, 2024), my mood was most often good: I marked it on 14 days in March 2024.",
            "Как изменилось моё настроение с 2023 по 2024?": "Примерно одинаково: в 2023 году «хорошо» или лучше было 94 из 168 отмеченных дней, в 2024 году 87 из 168.",
            "Чем 2024 отличается от 2025?": "В 2024 году в моих записях 1 заметка, 3 поста и 666 сообщений, поездок нет. "
                                            "В 2025 году в моих записях 1 поездка, 2 заметки, 3 поста и 459 сообщений.",
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)

    def test_two_times_side_by_side_and_the_better_year(self):
        said = {
            # the time that has more, or the one going on when only the other is named
            "Do I sleep less than last year?": "My sleep records start in January 2024 and end in June 2025, so I have none for 2026. "
                                               "In 2025 I slept 7 h 19 min a night on average. I can compare 2024 and 2025.",
            "Did I take more photos this year than last year?": "My photos here start in January 2019 and end in August 2025, so I have none for 2026. "
                                                               "In 2025 I took 42 photos.",
            "Did I take more photos in 2024 or 2023?": "I took more photos in 2023: 42, against 24 in 2024.",
            "Was 2025 better than 2024?": "I was happier in 2025: 64 of the 112 days I marked were good or better, against 87 of 168 in 2024.",
            "2025 был лучше, чем 2024?": "Настроение было лучше в 2025 году: «хорошо» или лучше было 64 из 112 отмеченных дней, а в 2024 году 87 из 168.",
            "Was 2024 a hard year?": "In 2024 I marked my mood on 168 days: 18 were very good, 69 good, 44 okay, 33 bad and 4 awful. "
                                      "My best months were Aug 2024, May 2024 and Jun 2024, and my lowest were Jan 2024, Nov 2024 and Dec 2024.",
            # one person in two times
            "Did I text Leo more in 2021 or 2022?": "Leo Hart and I wrote more in 2021: 390 messages, against 285 in 2022.",
            "Did I write to Sofia more in 2024 or 2025?": "Sofia Lind and I wrote more in 2024: 44 messages, against 32 in 2025. My chats here end in August 2025.",
            "Do I talk to Mom less than before?": "Mom and I wrote more from September 2024 to August 2025: 124 messages, against 87 in the 12 months before that.",
            "С Анной я больше общалась в 2024 или 2025?": "Мы с Anna Berg больше писали друг другу в 2024 году: 187 сообщений, а в 2025 году 127. "
                                                         "Мои чаты здесь заканчиваются в августе 2025.",
            "Do I talk to Daniel less than last year?": "No messages with Daniel Ross in 2025, and none in 2026. Our last one here is from Jun 25, 2024.",
            "Did I talk to Leo more in 2019 or 2020?": "No messages with Leo Hart in 2019, and none in 2020. Our first one here is from Mar 14, 2021.",
            # two people
            "Did I talk to Anna or Leo more?": "I wrote more with Anna Berg: 1,240 messages, against 1,122 with Leo Hart.",
            "Did I talk to Mom or Grandpa more in 2021?": "In 2021 I wrote more with Grandpa: 172 messages, against 126 with Mom.",
            # the years side by side
            "Which year did I sleep the most?": "I slept the most in 2025: 7 h 19 min a night on average. Then 2024 (7 h 7 min).",
            "What was my best year?": "By my mood diary my best year was 2025: 64 of the 112 days I marked were good or better, and nearly the same in 2023 "
                                      "(94 of 168). Then 2024 (87 of 168).",
            "Which year did I talk to Anna the most?": "Anna Berg and I wrote most in 2020: 204 messages. Then 2019 (192).",
            "When did I talk to Leo the most?": "Leo Hart and I wrote most in April 2021, January 2022, February 2022 and March 2022: 54 messages each.",
            "Which month did I text Mom the most?": "Mom and I wrote most in 9 months, 14 messages each. The latest was August 2025.",
            "Which year did I travel the least?": "I went on the fewest trips in 2020 and 2024: none.",
            "В каком году я меньше всего путешествовала?": "Меньше всего поездок в 2020 и 2024 годах: ни одной.",
            "В каком году я больше всего ходила?": "Больше всего шагов в 2025 году: в среднем 7 070 в день. Дальше 2024 (6 467).",
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)

    def test_whether_i_talked_to_someone_how_often_and_when_the_most(self):
        said = {
            "Did I talk to Leo in 2022?": "Yes, Leo Hart and I wrote 285 messages in 2022.",
            "Did Leo write to me in 2022?": "Yes, Leo Hart and I wrote 285 messages in 2022; my data doesn't say who wrote how many.",
            "Я общалась с Анной в 2022?": "Да, мы с Anna Berg написали друг другу 187 сообщений в 2022 году.",
            "Did I talk to Daniel in 2025?": "No messages with Daniel Ross in 2025. Our last one here is from Jun 25, 2024.",
            "How many messages with Leo in 2019?": "No messages with Leo Hart in 2019. Our first one here is from Mar 14, 2021.",
            "Сколько сообщений с Daniel в 2025?": "Сообщений с Daniel Ross в 2025 году нет. Последнее здесь от 25 июня 2024.",
            "Have I talked to Mom this month?": "My chats here start in January 2019 and end in August 2025, so I have none for December 2026.",
            "Have I ever talked to Daniel?": "Yes, Daniel Ross and I wrote 181 messages from December 2020 to June 2024.",
            "How often do I talk to Mom?": "Mom and I wrote 124 messages from September 2024 to August 2025, about 10 a month.",
            "Как часто я пишу маме?": "Мы с мамой написали друг другу 124 сообщения с сентября 2024 по август 2025, примерно 10 в месяц.",
            "How often did I talk to Grandpa in 2022?": "Grandpa and I wrote 154 messages in 2022, about 13 a month.",
            "Do I still talk to Daniel?": "No messages with Daniel Ross from September 2024 to August 2025. Our last one here is from Jun 25, 2024.",
            "Which month did I walk the most?": "I walked the most in April 2025: 9,514 steps a day on average. Then May 2024 (6,984) and January 2025 (6,802).",
            "When did I sleep worst?": "I slept the least in May 2024: 5 h 46 min a night on average. Then April 2024 (6 h 34 min) and February 2024 (7 h 0 min).",
            "Когда я больше всего ходила?": "Больше всего шагов в апреле 2025: в среднем 9 514 в день. Дальше май 2024 (6 984) и январь 2025 (6 802).",
            "When did I take the most photos in 2025?": "I took the most photos in April 2025: 27.",
            "How happy was I in 2024?": self.summary("Was I happy in 2024?"),
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)
        # «о чём» holds nothing against anything
        for question in ("О чём мы с Анной говорили в 2022?", "О чём мы переписывались с Лео?"):
            self.assertIsNone(self.summary(question), question)
        # a day is not a month: the monthly lines don't know it
        for question in ("Did I text Leo yesterday?", "Did I talk to Leo on May 3, 2022?", "Did I talk to Leo last week?"):
            self.assertIsNone(self.summary(question), question)
        self.assertEqual([answers.rate(n, months) for n, months in ((110, 11), (17, 12), (18, 12), (540, 12), (3650, 12), (50, 1))],
                         [", about 10 a month", "", ", about 2 a month", ", about 1 a day", ", about 10 a day", ""])

    def test_how_long_how_many_places_and_what_makes_me_happy(self):
        said = {
            "How long have I known Leo?": "The first message between Leo Hart and me here is from Mar 14, 2021, 5 years and 9 months ago.",
            "How long have I known Daniel?": "The first message between Daniel Ross and me here is from Dec 2, 2020, 6 years ago.",
            "Как давно мы знакомы с Анной?": "Наше первое сообщение с Anna Berg здесь от 7 января 2019, это 7 лет и 11 месяцев назад.",
            "How many cities have I been to?": "I went to 7 places on my trips: Kraków, Lisbon, Sintra, Cascais, Istanbul, Tokyo and Kyoto.",
            "В скольких городах я была?": "В моих поездках 7 мест: Краков, Лиссабон, Синтра, Кашкайш, Стамбул, Токио и Киото.",
            "Who was I closest to in 2021?": "In 2021 I wrote most with Leo Hart: 390 messages. Then Grandpa (172) and Anna Berg (169).",
            "Who is my favorite band?": "Fleetwood Mac is who I listened to most.",
            # when, not why: my own words from those months are behind it
            "What makes me happy?": "My mood diary knows when, not why: my best months were May 2023, Jun 2023 and Apr 2025.",
            "Что меня радует?": "Мой дневник настроения знает когда, а не почему: лучшие месяцы май 2023, июнь 2023 и апрель 2025.",
            "What was the hardest month of 2024?": "My lowest month was Jan 2024. Next come Nov 2024 and Dec 2024.",
            "Какой месяц был лучшим в 2024?": "Мой лучший месяц: август 2024. Дальше май 2024 и июнь 2024.",
            "Is my sleep getting better?": self.summary("Do I sleep better than before?"),
        }
        for question, sentence in said.items():
            self.assertEqual(self.summary(question), sentence, question)
        happy = ask.summary(self.found, "What makes me happy?", TODAY)["records"]
        self.assertTrue(any(record["kind"] in answers.MY_WORDS for record in happy[:3]), happy[:3])

    def test_this_summer_beside_last_summer(self):
        spans = lambda question, day=TODAY: ask.dates_in(question, day)[2]  # noqa: E731
        self.assertEqual(spans("Did I sleep better this summer than last summer?"), [("2026-06", "2026-08"), ("2025-06", "2025-08")])
        self.assertEqual(spans("what did I do last summer"), [("2026-06", "2026-08")])  # alone, the one that is over
        self.assertEqual(spans("Я больше ходила этим летом, чем прошлым летом?"), [("2026-06", "2026-08"), ("2025-06", "2025-08")])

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
        # a name nobody here has yet is a name, not Malta or Romania misspelled
        for question in ("When is Marta's birthday?", "when did I meet Marta?", "photos with Milana", "Who is Romana?", "marta birthday", "когда день рождения Марты", "Кто такая Милана?"):
            self.assertEqual(ask.corrected(self.found, question, TODAY)[1], [], question)
        self.assertEqual(ask.corrected(self.found, "When did I go to Matla?", TODAY)[1], [("matla", "malta")])
        self.assertEqual(ask.corrected(self.found, "trip to Romana", TODAY)[1], [("romana", "romania")])
        for question in ("I cheered when Leo sang", "is Leo alive", "это было с дедом", "он такой", "мне нужна мама", "где я рос"):
            self.assertEqual(ask.corrected(self.found, question, TODAY), (question, []), question)

    def test_no_apostrophe(self):
        """"whats my cats name" and "when is moms birthday" are answered like the ones with apostrophes."""
        for plain, right in (("when is moms birthday", "when is Mom's birthday"), ("whats my cats name", "What's my cat's name?"),
                             ("when is annas birthday", "When is Anna's birthday?")):
            one, two = ask.answer(self.found, plain, today=TODAY), ask.answer(self.found, right, today=TODAY)
            self.assertEqual(one, two, plain)

    def test_a_birthday_in_my_calendar_may_have_a_whole_name(self):
        who = lambda text: (answers.birthday_in({"day": "2021-03-13", "kind": "calendar", "text": text}, lambda name: False) or (None,))[0]
        for name in ("Simon B.", "Dr. Smith", "Mary Ann Lee", "Liam O'Neil", "D’Angelo", "Kim"):
            self.assertEqual(who(f"{name}'s birthday"), name)
        for text in ("Anna's mom's birthday", "My best friend's birthday", "The old cat's birthday", "First day of Leo's birthday"):
            self.assertIsNone(who(text), text)

    def test_a_calendar_titles_a_birthday_with_the_name_beside_it(self):
        """And the last name says which Sasha (as in birthdays.test.ts)."""
        def who(text, kind="calendar"):
            return (answers.birthday_in({"day": "2021-03-13", "kind": kind, "text": text}, {"Leo Hart", "Саша Заречнов"}.__contains__) or (None,))[0]
        for text, name in (
                ("Birthday: Leo Hart", "Leo Hart"),
                ("Leo Hart - Birthday", "Leo Hart"),
                ("🎂 Leo Hart (birthday)", "Leo Hart"),
                ("День рождения: Саша Заречнов", "Саша Заречнов"),
                ("День рождения — Саша Заречнов", "Саша Заречнов"),
                ("Саша Заречнов — день рождения", "Саша Заречнов"),
                ("Саша Заречнов: др", "Саша Заречнов"),
                ("День рождения Саши Заречнова", "Саша Заречнов"),
                ("День рождения у Саши Заречнова", "Саша Заречнов"),
                ("День рождения Саши Новиковой", "Саша"),
                ("День рождения: мама", "Mom"),
        ):
            self.assertEqual(who(text), name, text)
        for text in ("Birthday: Dinner", "Birthday - ideas", "Birthday, party at Kim's", "Leo Hart: birthday party plans"):
            self.assertIsNone(who(text), text)
        self.assertIsNone(who("Leo Hart: birthday", "Facebook post"))

    def test_a_calendar_puts_the_name_first(self):
        """With no sign between, and the short ways to write it (as in birthdays.test.ts)."""
        def who(text, kind="calendar"):
            return (answers.birthday_in({"day": "2021-03-13", "kind": kind, "text": text}, {"Leo Hart", "Саша Заречнов", "Настя", "Маша"}.__contains__) or (None,))[0]
        for text, name in (
                ("Настя ДР", "Настя"),
                ("Настя др", "Настя"),
                ("Насти др", "Настя"),
                ("Настя день рождения", "Настя"),
                ("Насти день рождения", "Настя"),
                ("у Насти день рождения", "Настя"),
                ("Настин день рождения", "Настя"),
                ("Машин др", "Маша"),
                ("Мамин день рождения", "Mom"),
                ("Папа ДР", "Dad"),
                ("Д.р. Насти", "Настя"),
                ("д/р Насти", "Настя"),
                ("Днюха Насти", "Настя"),
                ("Юбилей Насти", "Настя"),
                ("Юбилей мамы", "Mom"),
                ("🎂 Настя", "Настя"),
                ("Настя 🎂", "Настя"),
                ("Саша Заречнов ДР", "Саша Заречнов"),
                ("Саши Заречнова день рождения", "Саша Заречнов"),
                ("🎂 Leo Hart", "Leo Hart"),
                ("Leo Hart birthday", "Leo Hart"),
                ("Leo Hart bday", "Leo Hart"),
                ("Mom birthday", "Mom"),
        ):
            self.assertEqual(who(text), name, text)
        for text in ("Юбилей Театра", "Юбилей театра", "Office birthday", "Подарок на др", "🎂 заказать торт", "Купить торт на день рождения", "Магазин день рождения", "Рим 2 др"):
            self.assertIsNone(who(text), text)
        self.assertIsNone(who("Leo Hart birthday", "Facebook post"))

    def test_a_note_that_only_names_someone_does_not_say_when(self):
        """"Met Leo: At Anna's birthday party" is not when I met Anna."""
        note = {"day": "2020-03-14", "kind": "my note", "text": "Met Leo: At Anna's birthday party."}
        people = [{"day": "2020-01-01", "kind": "person", "text": f"{name}: first message Jan 1, 2020, last message Dec 1, 2025, 90 messages"}
                  for name in ("Anna Berg", "Leo Hart")]
        self.assertNotIn("my note says", ask.answer([note, *people], "When did I meet Anna?", today=TODAY).split("Records that match")[0])
        self.assertIn("my note says", ask.answer([note, *people], "When did I meet Leo?", today=TODAY).split("Records that match")[0])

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
        """Ask on a life ten times Irene's runs well within a second here, after the words are counted once."""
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
