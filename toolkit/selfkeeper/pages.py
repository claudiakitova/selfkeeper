"""A download that comes only as web pages: my entries from Apple's Journal. Here a page is turned into what it says;
selfkeeper.py puts it into my life. The phone reads the same pages (mobile/src/core/pages.ts), and the two must agree
(mobile/tests/readers.test.ts)."""
import html
import re

# An entry in the folder that Journal makes: AppleJournalEntries/Entries/2024-05-04_The lake.html. Without the outer folder it needs its day.
JOURNAL_PAGE = re.compile(r"(?i)(?:^|[/\\])(?:AppleJournalEntries[^/\\]*[/\\](?:.*[/\\])?Entries[/\\][^/\\]+|Entries[/\\]\d{4}-\d\d-\d\d[^/\\]*)\.html?$")
SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def squash(text):
    return " ".join(text.split())


def words(page):
    """The words of a piece of a page: a line for each paragraph, none of them empty."""
    lines = re.sub(r"<[^>]*>", "", re.sub(r"(?i)<br\s*/?>|</(?:p|li|div)>", "\n", page))
    return "\n".join(line for line in map(squash, html.unescape(lines).split("\n")) if line)


def journal_page(name, page):
    """One entry of my Journal: (day, my words), its title first. The day is in the file's name, and at the top of the page
    for a file that was renamed. The question that Journal had asked isn't mine, so it is left out. None without a day."""
    named = re.match(r"\d{4}-\d{2}-\d{2}", name)
    header = re.search(r"""class=["']pageHeader["'][^>]*>([^<]*)<""", page)
    day = named.group(0) if named else header_day(header.group(1) if header else "")
    if not day:
        return None
    title = re.search(r"""class=["']title["'][^>]*>([\s\S]*?)</div>""", page)
    start = re.search(r"""class=["']bodyText["'][^>]*>""", page)
    body = re.split(r"(?i)</body>", page[start.end():])[0] if start else ""
    return day, "\n".join(part for part in (words(title.group(1)) if title else "", words(body)) if part)


def header_day(header):
    """"Sunday, 17 December 2023" and "Monday, June 9, 2025"."""
    found = re.search(r"([0-9]{1,2}) ([A-Za-z]{3})[a-z]* ([0-9]{4})", header) or re.search(r"([A-Za-z]{3})[a-z]* ([0-9]{1,2}), ([0-9]{4})", header)
    if not found:
        return None
    day, month = (found.group(1), found.group(2)) if found.group(1).isdigit() else (found.group(2), found.group(1))
    return f"{found.group(3)}-{SHORT.index(month.capitalize()) + 1:02d}-{int(day):02d}" if month.capitalize() in SHORT else None
