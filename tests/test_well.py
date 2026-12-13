"""What made me well: good and hard months from my own mood diary, set beside the rest of my life. Counts only, the
same on the computer as on the phone (mobile/tests/well.test.ts checks the phone against these rules).

    python -m unittest discover -s tests
"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "lifekeeper"))
import lifekeeper  # noqa: E402
import well  # noqa: E402


def diary(moods):
    """A life with a mood diary: {month: the mood of its seven days}."""
    life = lifekeeper.Life([])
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

    def test_plainly(self):
        sides = [{"what": "Trips", "sides": [["Months with a trip", 6, 4, 0], ["Months without one", 30, 8, 10]]},
                 {"what": "Steps", "sides": [["Months I walked more", 9, 4, 3], ["Months I walked less", 9, 1, 4]]},
                 {"what": "People", "sides": [["Months I wrote most with Anna", 4, 4, 0]]},
                 {"what": "Work", "sides": [["Months at Kran", 6, 0, 2]]}]
        self.assertEqual(well.plainly(sides), ["My good months more often had a trip.",
                                               "My hard months more often had less walking and my job at Kran."])
        # a gap of 2 in 30 months, 4 months on a side, or a gap of 1 isn't clear
        self.assertEqual(well.plainly(sides[:1] + [{"what": "Sleep", "sides": [["Months I slept more", 9, 3, 2]]}])[:1],
                         ["My good months more often had a trip."])
        self.assertEqual(well.plainly([{"what": "Trips", "sides": [["Months without one", 30, 8, 10]]}]), [well.NOTHING])
        self.assertEqual(well.plainly([]), ["Nothing stood out between my good and hard months yet."])
        self.assertEqual(well.plainly([{"what": "Homes", "sides": [["Months in Porto", 6, 3, 0], ["Months I slept more", 5, 3, 1]]}]),
                         ["My good months more often had my home in Porto and more sleep."])
        for words in (well.plainly(sides), well.plainly([])):
            self.assertNotIn("because", " ".join(words))

    def test_mira(self):
        life = lifekeeper.build(str(ROOT / "demo" / "exports"), [])
        found = well.well(life)
        self.assertEqual(len(found["months"]), 32)
        self.assertEqual([beside["what"] for beside in found["sides"]], ["Trips", "Sleep", "Steps", "People", "Work"])
        self.assertEqual(found["sides"][0]["sides"][0], ["Months with a trip", 2, 2, 0])
        self.assertEqual(well.plainly(found["sides"]), ["My hard months more often had less walking."])
        page = lifekeeper.render(life, "Mira")
        self.assertIn("<h2>What made me well</h2>", page)
        self.assertIn("Months with a trip: 2 of 2 were good, 0 hard", page)
        self.assertIn("it doesn't diagnose anything", page)


if __name__ == "__main__":
    unittest.main()
