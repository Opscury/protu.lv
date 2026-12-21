"""python3 viesunams/server/test_ical_sync.py"""
import json
import tempfile
import unittest
from datetime import date, datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from ical_sync import merge, parse_ics, sync

RIGA = ZoneInfo("Europe/Riga")
NOW = datetime(2027, 1, 5, 10, tzinfo=timezone.utc)


def cal(*events):
    return "BEGIN:VCALENDAR\r\n" + "".join(f"BEGIN:VEVENT\r\n{e}\r\nEND:VEVENT\r\n" for e in events) + "END:VCALENDAR\r\n"


def days(a, b):
    return f"DTSTART;VALUE=DATE:{a}\r\nDTEND;VALUE=DATE:{b}"


class Test(unittest.TestCase):
    def parse(self, *events):
        return parse_ics(cal(*events), RIGA, date(2027, 1, 5))

    def test_dates(self):
        self.assertEqual(self.parse(days("20270108", "20270110")), [("2027-01-08", "2027-01-10")])
        # Laiks UTC: 22.30 Rīgā jau ir nākamā diena.
        self.assertEqual(self.parse("DTSTART:20270108T223000Z\r\nDTEND:20270110T090000Z"), [("2027-01-09", "2027-01-10")])
        self.assertEqual(self.parse('DTSTART;TZID="Europe/Riga":20270108T150000\r\nDTEND;TZID=Europe/Riga:20270110T110000'),
                         [("2027-01-08", "2027-01-10")])

    def test_skips_and_folding(self):
        self.assertEqual(self.parse(days("20270101", "20270105")), [])
        self.assertEqual(self.parse(days("20270108", "20270110") + "\r\nSTATUS:CANCELLED"), [])
        self.assertEqual(self.parse("DTSTART;VALUE=DA\r\n TE:20270108"), [("2027-01-08", "2027-01-09")])

    def test_rejects_what_it_cannot_read(self):
        with self.assertRaises(ValueError):
            parse_ics("<html>login</html>", RIGA, date(2027, 1, 5))
        with self.assertRaises(ValueError):
            self.parse(days("20270108", "20270110") + "\r\nRRULE:FREQ=WEEKLY")

    def test_merge(self):
        self.assertEqual(merge([("2027-01-10", "2027-01-12"), ("2027-01-08", "2027-01-10")]), [["2027-01-08", "2027-01-12"]])

    def test_sync_keeps_last_known_and_never_echoes(self):
        with tempfile.TemporaryDirectory() as tmp:
            feeds = {"b": cal(days("20270108", "20270110") + "\r\nSUMMARY:Anna Berzina"), "a": cal(days("20270120", "20270122"))}
            config = {"out": f"{tmp}/out", "state": f"{tmp}/state.json", "rooms": {"darza": {"booking": "b", "airbnb": "a"}}}
            self.assertEqual(sync(config, feeds.__getitem__, NOW), [])
            out = Path(tmp, "out")
            public = (out / "brivs.json").read_text()
            self.assertEqual(json.loads(public)["rooms"]["darza"],
                             [{"from": "2027-01-08", "to": "2027-01-10"}, {"from": "2027-01-20", "to": "2027-01-22"}])
            self.assertNotIn("Anna", public)
            for_booking = (out / "ical/darza-booking.ics").read_text()
            self.assertIn("20270120", for_booking)
            self.assertNotIn("20270108", for_booking)
            del feeds["b"]
            self.assertEqual(len(sync(config, feeds.__getitem__, NOW)), 1)
            self.assertEqual(json.loads((out / "brivs.json").read_text())["rooms"], json.loads(public)["rooms"])

    def test_first_run_failure_writes_nothing(self):
        with tempfile.TemporaryDirectory() as tmp:
            config = {"out": f"{tmp}/out", "state": f"{tmp}/state.json", "rooms": {"darza": {"booking": "x"}}}
            with self.assertRaises(RuntimeError):
                sync(config, {}.__getitem__, NOW)
            self.assertFalse(Path(tmp, "out").exists())


unittest.main()
