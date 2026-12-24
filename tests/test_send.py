"""Send to my phone: the QR codes are made right, and the link gives the phone its page and the file once, then stops.

    python -m unittest tests.test_send
"""
import hashlib
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "toolkit" / "selfkeeper"))
import qr  # noqa: E402
import send  # noqa: E402


def fingerprint(rows):
    return hashlib.sha256("".join("1" if dark else "0" for row in rows for dark in row).encode()).hexdigest()


class QR(unittest.TestCase):
    def test_codes_read_back(self):
        # Both were read back with OpenCV's QR readers when this was written, as were 806 other codes of every length
        rows = qr.matrix("http://192.168.1.10:8799/abcdefghjk")
        self.assertEqual(len(rows), 29)  # version 3
        self.assertEqual(fingerprint(rows), "60c43e81ef9e3148f518dbcb1a15b5e43345cf35cc46f0787665781cf4dc3ed1")
        rows = qr.matrix("x" * 106)
        self.assertEqual(len(rows), 41)  # version 6, the largest
        self.assertEqual(fingerprint(rows), "7c10b09ae528505dc913009ca42f0eafedf2129151607b984f7a08e1ff9c1ffc")

    def test_shape(self):
        rows = qr.matrix("a")
        self.assertEqual(len(rows), 21)
        finder = [row[:7] for row in rows[:7]]
        self.assertEqual(finder[0], [True] * 7)
        self.assertEqual(finder[1], [True] + [False] * 5 + [True])
        self.assertEqual(finder[3], [True, False, True, True, True, False, True])
        self.assertTrue(rows[21 - 8][8])  # the module that is always dark
        self.assertEqual([qr.capacity(v) for v in range(1, 7)], [14, 26, 42, 62, 84, 106])
        with self.assertRaises(ValueError):
            qr.matrix("x" * 107)

    def test_pictures(self):
        picture = qr.svg("a")
        self.assertTrue(picture.startswith("<svg") and 'viewBox="0 0 29 29"' in picture)
        lines = qr.terminal("a").split("\n")
        self.assertEqual(len(lines), 13)  # 21 modules and a quiet zone of 2 on each side, two rows a line
        self.assertEqual({len(line) for line in lines}, {25})


class Link(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.file = Path(self.folder.name) / "my-life.selfkeeper.json"
        self.file.write_text('{"lifekeeper": "snapshot"}', encoding="utf-8")
        patch = mock.patch.object(send, "home_address", return_value="127.0.0.1")
        patch.start()
        self.addCleanup(patch.stop)
        self.addCleanup(self.folder.cleanup)

    def get(self, url):
        with urllib.request.urlopen(url, timeout=5) as answer:
            return answer.read()

    def test_page_then_file_once(self):
        offer = send.Offer(self.file, app="selfkeeper://")
        page = self.get(offer.link).decode("utf-8")
        self.assertIn("Open in Selfkeeper", page)
        self.assertIn("Wi-Fi you trust", page)
        self.assertIn("selfkeeper://add?from=" + urllib.parse.quote(offer.file_link, safe=""), page)
        self.assertEqual(offer.status, "waiting")  # the page alone doesn't use up the link
        self.assertEqual(self.get(offer.file_link), self.file.read_bytes())
        self.assertEqual(offer.wait(5), "sent")
        time.sleep(0.3)
        with self.assertRaises(OSError):  # stopped: nothing answers anymore
            self.get(offer.file_link)

    def test_a_wrong_path_gets_nothing(self):
        offer = send.Offer(self.file)
        self.addCleanup(offer.stop)
        port = offer.link.rsplit(":", 1)[1].split("/")[0]
        for path in ("/", "/aaaaaaaaaa", "/aaaaaaaaaa/my-life.selfkeeper.json"):
            with self.assertRaises(urllib.error.HTTPError) as caught:
                self.get(f"http://127.0.0.1:{port}{path}")
            self.assertEqual(caught.exception.code, 404)
        self.assertEqual(offer.status, "waiting")

    def test_it_stops_on_time_or_when_asked(self):
        self.assertEqual(send.Offer(self.file, minutes=0.005).wait(5), "ended")
        offer = send.Offer(self.file)
        offer.stop()
        self.assertEqual(offer.wait(1), "stopped")

    def test_it_never_waits_for_the_network_to_say_this_computers_name(self):
        # On a Mac each of these waits until the person says whether Selfkeeper may look for devices on the local network
        asked = AssertionError("asked the network for a name")
        with mock.patch("socket.getfqdn", side_effect=asked), mock.patch("socket.gethostbyaddr", side_effect=asked), \
                mock.patch("socket.getaddrinfo", side_effect=asked):
            offer = send.Offer(self.file)
        self.addCleanup(offer.stop)
        self.assertIn(b"Open in Selfkeeper", self.get(offer.link))

    def test_clock(self):
        moment = time.mktime((2026, 12, 11, 18, 5, 0, 0, 0, -1))
        self.assertEqual(send.clock(moment), "6:05 PM")
        self.assertEqual(send.clock(moment - 18 * 3600), "12:05 AM")


class HomeAddress(unittest.TestCase):
    def address(self, cards, names=(), all_cards=()):
        """home_address() when a packet to each far address would leave from this card (None: no way there). all_cards: every card, and is it a tunnel?"""
        cards, asked = iter(cards), []

        class Probe:
            def __init__(self, *kind):
                self.card = next(cards)

            def connect(self, far):
                if not self.card:
                    raise OSError("Network is unreachable")

            def getsockname(self):
                return self.card, 50000

            def close(self):
                pass

        def look_up(*question):
            asked.append(question)
            if isinstance(names, float):
                time.sleep(names)
            return [(2, 1, 6, "", (name, 0)) for name in ([] if isinstance(names, float) else names)]

        with mock.patch("socket.socket", Probe), mock.patch("socket.getaddrinfo", look_up), mock.patch.object(send, "cards", lambda: list(all_cards)):
            return send.home_address(), len(asked)

    def test_the_card_says_it_without_a_lookup(self):
        self.assertEqual(self.address(["192.168.1.10"]), ("192.168.1.10", 0))
        self.assertEqual(self.address([None, "10.0.0.7"]), ("10.0.0.7", 0))

    def test_a_vpn_is_not_the_home_network(self):
        wifi, vpn, public = ("192.168.1.10", False), ("10.8.0.2", True), ("100.101.1.2", True)
        for tunnel in (vpn, public):
            for found in ([wifi, tunnel], [("127.0.0.1", False), ("169.254.3.4", False), tunnel, wifi]):
                self.assertEqual(self.address([tunnel[0], tunnel[0]], all_cards=found), ("192.168.1.10", 0))
        self.assertEqual(self.address([vpn[0], vpn[0]], all_cards=[vpn])[0], None)  # only the VPN: the phone can't reach that
        self.assertEqual(self.address(["10.0.0.7"], all_cards=[("172.17.0.1", False), ("10.0.0.7", False)]), ("10.0.0.7", 0))  # no VPN: as always
        self.assertEqual(self.address([None, None], all_cards=[("172.17.0.1", False)]), (None, 1))

    def test_this_computers_cards(self):
        found = send.cards()
        if sys.platform in ("darwin", "linux"):
            self.assertIn(("127.0.0.1", False), found)
        else:
            self.assertEqual(found, [])

    def test_names_are_the_last_way(self):
        self.assertEqual(self.address([None, None], ["127.0.1.1", "169.254.3.4", "192.168.7.2"]), ("192.168.7.2", 1))
        self.assertEqual(self.address(["8.8.4.4", "8.8.4.4"], ["8.8.4.4"]), (None, 1))

    def test_a_lookup_that_hangs_is_left(self):
        start = time.monotonic()
        with mock.patch.object(send, "LOOK_UP", 0.2):
            self.assertEqual(self.address([None, None], 1.5), (None, 1))
        self.assertLess(time.monotonic() - start, 1.2)


if __name__ == "__main__":
    unittest.main()
