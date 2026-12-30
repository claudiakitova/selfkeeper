"""Dates that a file says wrong or in the way of a country: 25/12/2023 is Christmas, and month 33 is no month.
The phone says the same (mobile/tests/realdays.test.ts)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import selfkeeper as sk  # noqa: E402


def netflix(*dates):
    life = sk.Life(["Irene Brooks"])
    sk.netflix(life, "Title,Date\n" + "".join(f"Show {n},{date}\n" for n, date in enumerate(dates, 1)))
    life.copies.settle()
    return {show: month for month, shows in life.watched.items() for show in shows}


class RealDays(unittest.TestCase):
    def test_netflix_in_the_way_of_a_country(self):
        for dates, months in [
            (["12/25/23", "12/3/23"], ["2023-12", "2023-12"]),
            (["25/12/2023", "03/12/2023", "02/11/2023"], ["2023-12", "2023-12", "2023-11"]),
            (["05/09/2023", "11/08/2023", "09/08/2023", "12/07/2023"], ["2023-09", "2023-08", "2023-08", "2023-07"]),
            (["9/5/2023", "8/11/2023", "8/9/2023", "7/12/2023"], ["2023-09", "2023-08", "2023-08", "2023-07"]),
            (["6/1/26"], ["2026-06"]),
            (["25.12.23", "03-12-2023", "2023/11/2", "2023-10-31"], ["2023-12", "2023-12", "2023-11", "2023-10"]),
        ]:
            with self.subTest(dates=dates):
                self.assertEqual(netflix(*dates), {f"Show {n}": month for n, month in enumerate(months, 1)})
        self.assertEqual(netflix("2/30/23", "2/28/23"), {"Show 2": "2023-02"})

    def test_a_short_chat_runs_forward_in_time(self):
        for dates, days in [
            (["05/01/2024", "03/02/2024", "02/03/2024"], ["2024-01-05", "2024-02-03", "2024-03-02"]),  # Britain writes pm too
            (["1/5/24", "2/3/24", "3/2/24"], ["2024-01-05", "2024-02-03", "2024-03-02"]),
            (["3/4/24", "3/5/24"], ["2024-03-04", "2024-03-05"]),  # both ways run forward: am and pm speak for the month
            (["1/25/24", "1/5/24"], ["2024-01-25", "2024-01-05"]),  # a number over 12 is stronger than the order
        ]:
            with self.subTest(dates=dates):
                chat = "\n".join(f"{date}, 6:1{n} pm - Zoe: Hello {n}" for n, date in enumerate(dates))
                self.assertEqual([one[0] for one in sk.whatsapp_messages(chat)], days)

    def test_a_day_in_no_calendar(self):
        self.assertIsNone(sk.day_of("2024-02-30T10:00:00Z"))
        self.assertEqual(sk.day_of("2024-02-29T10:00:00Z"), "2024-02-29")
        life = sk.Life([])
        sk.goodreads(life, "Title,Author,Date Read,Exclusive Shelf\nMiddlemarch,George Eliot,2024/83/00,read\n")
        self.assertEqual((dict(life.books), life.undated_books), ({}, [("Middlemarch", "George Eliot")]))


if __name__ == "__main__":
    unittest.main()
