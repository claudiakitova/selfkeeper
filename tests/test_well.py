"""What made me well: best and lowest months from my own mood diary, set beside the rest of my life. Counts only, the
same on the computer as on the phone (mobile/tests/well.test.ts checks the phone against these rules).

    python -m unittest discover -s tests
"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
sys.path.insert(0, str(ROOT / "tests"))
import selfkeeper  # noqa: E402
import irene_2025  # noqa: E402
import well  # noqa: E402


def diary(moods):
    """A life with a mood diary: {month: the mood of its seven days}."""
    life = selfkeeper.Life([])
    for month, mood in moods.items():
        life.moods[month] = [(f"{month}-{day:02d}", mood) for day in range(1, 8)]
    return life


class Well(unittest.TestCase):
    def test_too_little_to_say(self):
        self.assertIsNone(well.well(diary({f"2024-0{month}": "good" for month in range(1, 6)})))  # five months
        short = diary({f"2024-0{month}": "good" for month in range(1, 7)})
        short.moods["2024-06"] = short.moods["2024-06"][:4]  # four days aren't a month
        self.assertIsNone(well.well(short))

    def test_good_and_hard_months_are_my_own_thirds(self):
        life = diary({"2024-01": "bad", "2024-02": "meh", "2024-03": "good", "2024-04": "rad", "2024-05": "4", "2024-06": "2,5", "2024-07": "no idea"})
        found = well.well(life)
        self.assertEqual([month[0] for month in found["months"]], ["2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06"])  # a word it doesn't know isn't a mood
        self.assertEqual({month[0]: month[3] for month in found["months"]},
                         {"2024-01": "hard", "2024-06": "hard", "2024-02": "", "2024-03": "", "2024-05": "good", "2024-04": "good"})  # 4 and "good" tie: the later month
        self.assertEqual(found["sides"], [])  # nothing to set it beside
        # the one rule for best and lowest, for anything else that asks (Ask, a month's page)
        self.assertEqual(well.mood_months(life.moods), found["months"])
        self.assertEqual(well.ranked(found["months"], "hard"), ["2024-01", "2024-06"])

    def test_no_best_or_lowest_month_in_a_short_diary(self):
        self.assertEqual(well.mood_months(diary({f"2024-0{month}": "good" for month in range(1, 6)}).moods), [])
        self.assertEqual(well.mood_months({}), [])

    def test_set_beside_trips_sleep_people_and_work(self):
        life = diary({"2024-01": "bad", "2024-02": "bad", "2024-03": "meh", "2024-04": "meh", "2024-05": "rad", "2024-06": "rad"})
        life.trips = [{"start": "2024-05-28", "end": "2024-06-03"}]
        for month, minutes in (("2024-01", 380), ("2024-02", 400), ("2024-05", 460), ("2024-06", 470), ("2024-03", 500)):
            life.sleep[month] = {f"{month}-{day:02d}": minutes for day in range(1, 6 if month != "2024-03" else 4)}  # March has too few nights
        for month in ("2024-01", "2024-02", "2024-03"):
            life.talk[month].update({"Anna": 5, "Club (group)": 50})
        for month in ("2024-04", "2024-05", "2024-06"):
            life.talk[month].update({"Leo": 9, "Anna": 2})
        life.work["2023-01"].append(("2023-01", "Started as Designer at Kran"))
        life.work["2024-03"].append(("2024-03", "Left Kran"))
        life.work["2024-03"].append(("2024-03", "Started at Lumen"))
        sides = {beside["what"]: beside["sides"] for beside in well.well(life)["sides"]}
        self.assertEqual(sides["Trips"], [["Months with a trip", 2, 2, 0], ["Months without one", 4, 0, 2]])
        self.assertEqual(sides["Sleep"], [["Months I slept more", 2, 2, 0], ["Months I slept less", 2, 0, 2]])
        self.assertEqual(sides["People"], [["Months I wrote most with Anna", 3, 0, 2], ["Months I wrote most with Leo", 3, 2, 0]])
        self.assertEqual(sides["Work"], [["Months at Lumen", 4, 2, 0], ["Months at Kran", 2, 0, 2]])  # in March, the job I started last
        self.assertNotIn("Steps", sides)
        self.assertEqual(well.line(sides["Trips"][0]), "Months with a trip: 2 of 2 were good, 0 hard")

    def test_plainly_names_only_the_clearest_pattern(self):
        sides = [{"what": "Trips", "sides": [["Months with a trip", 6, 4, 0], ["Months without one", 30, 6, 10]]},
                 {"what": "Steps", "sides": [["Months I walked more", 9, 4, 3], ["Months I walked less", 9, 1, 4]]},
                 {"what": "People", "sides": [["Months I wrote most with Anna", 4, 4, 0], ["Months I wrote most with Leo", 9, 1, 1]]},
                 {"what": "Work", "sides": [["Months at Kran", 6, 0, 5], ["Months at Lumen", 8, 4, 1], ["Months at Pine", 6, 3, 1]]}]
        # a trip: 4 of 6 best against 6 of 30, a lead of 2.8 months; Kran: 5 of 6 lowest against 2 of 14, a lead of 4.1
        self.assertEqual(well.plainly(sides), ["Months at Kran were more often among my lowest months: 5 of 6, against 2 of 14 for my other months."])
        self.assertEqual(well.plainly(sides[:2]), ["Months I walked more were more often among my best months: 4 of 9, against 1 of 9 for months I walked less."])
        # Irene's old headline: 4 of 9 lowest when I walked less, against 3 of 9: a month apart is never named
        self.assertEqual(well.plainly([{"what": "Steps", "sides": [["Months I walked more", 9, 2, 3], ["Months I walked less", 9, 1, 4]]}]), [well.NOTHING])
        # two months with a trip, both best, are too few to name; so are the 30 without one, set against only two
        self.assertEqual(well.plainly([{"what": "Trips", "sides": [["Months with a trip", 2, 2, 0], ["Months without one", 30, 8, 10]]}]), [well.NOTHING])
        # a lead of 3 that isn't twice the others' share isn't clear either: 9 of 12 against 6 of 12
        self.assertEqual(well.plainly([{"what": "Homes", "sides": [["Months in Porto", 12, 9, 1], ["Months in Lyon", 12, 6, 2]]}]), [well.NOTHING])
        self.assertEqual(well.plainly([{"what": "Trips", "sides": [["Months without one", 8, 0, 5], ["Months with a trip", 8, 4, 1]]}]),
                         ["Months without a trip were more often among my lowest months: 5 of 8, against 1 of 8 for months with a trip."])
        self.assertEqual(well.plainly([]), ["Nothing stands out clearly yet."])
        for words in (well.plainly(sides), well.plainly([])):
            self.assertNotIn("because", " ".join(words))

    def test_ranked_and_fewer(self):
        found = {"months": [["2024-01", 2.0, 7, "hard"], ["2024-02", 4.5, 7, "good"], ["2024-03", 1.5, 7, "hard"], ["2024-04", 5.0, 7, "good"],
                            ["2024-05", 3.0, 7, ""], ["2024-06", 3.1, 7, ""]],
                 "sides": [{"what": "Trips", "from": "2024-01", "to": "2024-06", "sides": []},
                           {"what": "Sleep", "from": "2024-02", "to": "2024-05", "sides": []},
                           {"what": "Steps", "from": "2024-02", "to": "2024-05", "sides": []},
                           {"what": "Work", "from": "2024-01", "to": "2024-03", "sides": []}]}
        self.assertEqual(well.ranked(found["months"], "good"), ["2024-04", "2024-02"])
        self.assertEqual(well.ranked(found["months"], "hard"), ["2024-03", "2024-01"])
        self.assertEqual(well.fewer(found), [
            "Sleep and steps are known for only 4 of my 6 months, from Feb 2024 to May 2024, so those counts rest on fewer months.",
            "Work is known for only 3 of my 6 months, from Jan 2024 to Mar 2024, so those counts rest on fewer months."])

    def test_irene(self):
        life = selfkeeper.build(str(irene_2025.folder()), [])
        found = well.well(life)
        self.assertEqual(len(found["months"]), 32)
        self.assertEqual([beside["what"] for beside in found["sides"]], ["Trips", "Sleep", "Steps", "People", "Work"])
        self.assertEqual(found["sides"][0]["sides"][0], ["Months with a trip", 2, 2, 0])
        self.assertEqual(well.plainly(found["sides"]), ["Months I walked more were more often among my best months: 4 of 9, against 1 of 9 for months I walked less."])
        self.assertEqual(well.fewer(found), ["Sleep and steps are known for only 18 of my 32 months, from Jan 2024 to Jun 2025, so those counts rest on fewer months."])
        # Apr 2024 and May 2025 are mostly good days, yet in my lowest third: the list says lowest, never hard
        self.assertEqual(well.ranked(found["months"], "hard")[-2:], ["2025-05", "2024-04"])
        page = selfkeeper.render(life, "Irene")
        self.assertIn("<h2>What made me well</h2>", page)
        self.assertIn("Months with a trip: 2 of 2 were good, 0 hard", page)
        self.assertIn("it doesn't diagnose anything", page)


if __name__ == "__main__":
    unittest.main()
