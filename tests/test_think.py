"""How I think: my big choices with what I wrote about why, and what matters to me. Only my own words, never quotes of
others, the same on the computer as on the phone (mobile/tests/think.test.ts checks the phone against these rules).

    python -m unittest discover -s tests
"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "toolkit" / "selfkeeper"))
import selfkeeper  # noqa: E402
import think  # noqa: E402


def entry(day, kind, text):
    return {"day": day, "kind": kind, "text": text}


class Think(unittest.TestCase):
    def test_choices_values_and_why(self):
        mind = think.thinking([
            entry("2021-01-15", "X post", 'First real client feedback: "we love it, change everything". Welcome to design.'),
            entry("2022-03-01", "my note", "Quit my job: I need more time for drawing."),
            entry("2022-03-02", "diary", "Я решила уйти, потому что устала."),
            entry("2022-03-05", "my note", "Grandpa turned 90"),
            entry("2022-03", "LinkedIn", "Left Studio Kran"),
        ])
        self.assertEqual([value["text"] for value in mind["values"]], ["Quit my job: I need more time for drawing."])
        self.assertEqual([choice["text"] for choice in mind["choices"]],
                         ["Quit my job: I need more time for drawing.", "Я решила уйти, потому что устала.", "I left Studio Kran"])
        self.assertEqual([why["text"] for why in mind["choices"][0]["why"]], ["Я решила уйти, потому что устала."])
        self.assertEqual([why["text"] for why in mind["choices"][2]["why"]],
                         ["Quit my job: I need more time for drawing.", "Я решила уйти, потому что устала."])

    def test_a_step_in_russian(self):
        """As a noun, or with "we" before it (as in think.test.ts)."""
        def titles(line):
            return [choice["text"] for choice in think.thinking([entry("2024-02-02", "my note", line)])["choices"]]
        for line in ("Переезд в Тбилиси", "Мы переехали в Белград", "Взяли кошку Варежку: Серая", "Завели собаку", "Я уволилась", "Поженились"):
            self.assertEqual(titles(line), [line])
        for line in ("Переезд: список коробок", "Взяла такси", "Завела будильник", "Аня переехала в Берлин"):
            self.assertEqual(titles(line), [], line)

    def test_a_small_thing_is_no_big_choice(self):
        def chosen(texts):
            return len(think.thinking([{"day": f"2020-01-{i + 10}", "kind": "my note", "text": text} for i, text in enumerate(texts)])["choices"])
        self.assertEqual(chosen(["Moved a shelf: The flat looks bigger now.", "Bought a kettle", "Left my keys at home", "Started reading War and Peace", "Signed for the parcel", "Купила новый чайник"]), 0)
        big = ["Moved in with Leo", "Moved to Berlin", "Moved the whole family to a new country", "Bought a flat", "Bought our first couch", "Left the studio", "Started at the bookshop", "Купили квартиру"]
        self.assertEqual(chosen(big), len(big))

    def test_a_job_that_was_taken_away_is_no_choice_of_mine(self):
        for line in ("Lost my job.", "We were laid off today", "They closed the studio", "Меня уволили", "Мы попали под сокращение"):
            mind = think.thinking([entry("2026-10-02", "my note", line), entry("2026-10", "LinkedIn", "Left Lumen Studio"), entry("2022-03", "LinkedIn", "Left Studio Kran")])
            self.assertEqual([choice["text"] for choice in mind["choices"]], ["I left Studio Kran"], line)
        mind = think.thinking([entry("2026-10-02", "my note", "Fired up the old oven, and closed the curtains"), entry("2026-10", "LinkedIn", "Left Lumen Studio")])
        self.assertEqual([choice["text"] for choice in mind["choices"]], ["I left Lumen Studio"])

    def test_a_reason_goes_to_the_nearest_choice_only(self):
        mind = think.thinking([
            entry("2022-04-01", "my note", "Moved in with Leo: The apartment near the park."),
            entry("2022-04-02", "Facebook post", "Boxes everywhere. We wanted a home with room for both our desks."),
            entry("2022-04", "my note", "Started pottery class"),
        ])
        why = {choice["text"]: [quote["text"] for quote in choice["why"]] for choice in mind["choices"]}
        self.assertEqual(why["Moved in with Leo: The apartment near the park."], ["We wanted a home with room for both our desks."])
        self.assertEqual(why["Started pottery class"], [])  # the reason for the move isn't the reason for the class

    def test_what_matters_needs_more_than_one_line(self):
        mind = think.thinking([
            entry("2022-03-01", "my note", "Moved to Porto: I want to live by the sea."),
            entry("2023-05-01", "Facebook post", "Two weeks in Japan, and I want to stay forever."),
        ])
        self.assertEqual(think.mattering(mind), [])  # the move's reason is shown with the move; one holiday line is not a value
        mind["values"].append(entry("2024-01-02", "diary", "I value quiet mornings."))
        self.assertEqual([quote["text"] for quote in think.mattering(mind)],
                         ["Two weeks in Japan, and I want to stay forever.", "I value quiet mornings."])

    def test_irene(self):
        mind = think.thinking(think.ask.records(selfkeeper.build(str(ROOT / "demo" / "exports"), [])))
        self.assertIn("I left Corner Books", [choice["text"] for choice in mind["choices"]])  # a sentence, not a shop's name
        self.assertNotIn("Left Corner Books", [choice["text"] for choice in mind["choices"]])
        self.assertEqual(think.mattering(mind), [])  # one line about Japan isn't shown as what matters to me

    def test_the_demo_page_has_how_i_think(self):
        page = selfkeeper.render(selfkeeper.build(str(ROOT / "demo" / "exports"), []), "Irene")
        self.assertIn("<h2>How I think</h2>", page)
        self.assertIn("“I want to lead projects of my own, and Lumen lets me.”", page)


if __name__ == "__main__":
    unittest.main()
