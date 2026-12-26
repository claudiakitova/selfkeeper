"""Downloads that come only as web pages: my entries from Apple's Journal, and VK's archive. Here a page is turned into what
it says; selfkeeper.py puts it into my life. The phone reads the same pages (mobile/src/core/pages.ts), and the two must
agree (mobile/tests/readers.test.ts)."""
import html
import re
from datetime import datetime, timezone

# An entry in the folder that Journal makes: AppleJournalEntries/Entries/2024-05-04_The lake.html
JOURNAL_PAGE = re.compile(r"(?i)(?:^|[/\\])AppleJournalEntries[^/\\]*[/\\](?:.*[/\\])?Entries[/\\][^/\\]+\.html?$")
# The pages of VK's archive that hold my words: messages/2002/messages50.html, wall/wall0.html, comments/comments2.html
VK_PAGE = re.compile(r"(?i)(?:^|[/\\])(?:messages[/\\]-?[0-9]+[/\\]messages[0-9]+|wall[/\\]wall[0-9]+|comments[/\\]comments[0-9]*)\.html?$")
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


VK_MONTHS = ("янв", "фев", "мар", "апр", "ма", "июн", "июл", "авг", "сен", "окт", "ноя", "дек")
VK_DATE = re.compile(r"([0-9]{1,2}) ([а-яё]+|[A-Za-z]{3})[a-z]* ([0-9]{4}) (?:в|at) ([0-9]{1,2}):([0-9]{2})(?::([0-9]{2}))?(?: ([ap])m)?")


def vk_date(text):
    """"21 мая 2017 в 21:55:18" → its day, and its time in seconds on the clock VK wrote it by."""
    found = VK_DATE.search(text)
    if not found:
        return None
    said = found.group(2).lower()
    # "мар" before "ма": March is found first
    month = next((n for n, name in enumerate(VK_MONTHS, 1) if said.startswith(name)), 0) or next((n for n, name in enumerate(SHORT, 1) if name.lower() == said), 0)
    if not month:
        return None
    hour = int(found.group(4)) % (12 if found.group(7) else 24) + (12 if found.group(7) == "p" else 0)
    day = f"{found.group(3)}-{month:02d}-{int(found.group(1)):02d}"
    try:
        return day, int(datetime(int(found.group(3)), month, int(found.group(1)), hour, int(found.group(5)), int(found.group(6) or 0), tzinfo=timezone.utc).timestamp())
    except ValueError:
        return None


VK_MESSAGE = re.compile(r'<div class="message" data-id="([0-9]+)">\s*<div class="message__header">([\s\S]*?)</div>\s*<div>([\s\S]*?)<div class="kludges">')
VK_WRITER = re.compile(r'<a href="https?://[^/"]+/([a-z]+)([0-9]+)"[^>]*>([\s\S]*?)</a>')


def vk_messages(page):
    """One page of a chat: what it is called, and its messages, the newest first as VK lists them: (id, who, name, day, time,
    words). `who` is the number of the one who wrote it, "" for me. What was attached has no words of anyone's."""
    crumbs = re.findall(r'<div class="ui_crumb"[^>]*>([\s\S]*?)</div>', page)
    messages = []
    for number, header, said in VK_MESSAGE.findall(page):
        writer = VK_WRITER.search(header)
        date = vk_date(header[writer.end():] if writer else header)
        if date:
            messages.append((number, writer.group(1) + writer.group(2) if writer else "", squash(words(writer.group(3))) if writer else "", *date, words(said)))
    return squash(words(crumbs[-1])) if crumbs else "", messages


def vk_items(page):
    return page.split('<div class="item">')[1:]


def wall_number(item):
    found = re.search(r"/(wall-?[0-9]+_[0-9]+(?:\?reply=[0-9]+)?)", item)
    return found.group(1) if found else ""


def vk_wall(page):
    """What I posted on my own wall in VK: (its number, day, my words). A post I passed on is somebody else's."""
    out = []
    for item in vk_items(page):
        said = re.search(r"""<div class=["']item__main["']>\s*<div>([\s\S]*?)<div class="kludges">""", item)
        mine = re.search(r"<span>\s*(?:Вы|You)[,\s]([\s\S]*?)</span>", item)
        date = vk_date(mine.group(1)) if mine else None
        text = words(said.group(1)) if said and date and 'class="repost"' not in item else ""
        if text:
            out.append((wall_number(item) or str(date[1]), date[0], text))
    return out


def vk_comments(page):
    """The comments I wrote in VK: (its number, day, my words)."""
    out = []
    for item in vk_items(page):
        said = re.search(r"""<div class=["']item__main["']>([\s\S]*?)</div>""", item)
        date = vk_date(item[max(item.rfind("item__tertiary"), 0):])
        text = squash(words(said.group(1))) if said and not re.match(r"\s*<a [^>]*/wall-?[0-9]", said.group(1)) else ""
        if date and text:
            out.append((wall_number(item) or str(date[1]), date[0], text))
    return out
