#!/usr/bin/env python3
"""Makes the website (selfkeeper.app) from this folder: python site/build.py OUT_FOLDER

The pages here are copied as they are. The menu and footer of the privacy page come from index.html, and its text is written from mobile/store/privacy-policy.md, so the app's
policy and the website's are one text. The page about shortcuts is written here, and the iPhone app opens it. GitHub publishes the result (.github/workflows/site.yml). Standard library only.
"""
import hashlib
import html
import re
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
POLICY = HERE.parent / "mobile" / "store" / "privacy-policy.md"
ADDRESS = "https://selfkeeper.app"
# Where the iPhone app's two shortcuts are: iCloud links, or None while there is none to give. Apple signs a shortcut only
# for someone signed in to iCloud, so they can't be made here (mobile/plugins/shortcuts/build.py has what is in them).
SHORTCUTS = {"messages": None, "notes": None}
BACKUP_STEPS = "https://github.com/claudiakitova/selfkeeper/tree/main/docs/download-your-data#messages-and-photos-on-an-iphone-imessage-texts-and-every-whatsapp-chat-at-once"

PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{about}">
<link rel="canonical" href="{address}{path}">
<link rel="icon" href="/img/logo.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/style.css">
<script src="/site.js" defer></script>
</head>
<body class="plain">

<a class="skip" href="#main">Skip the menu</a>
{menu}

<main id="main" class="text">
{body}
</main>

{footer}

</body>
</html>
"""


def part(name):
    """The menu or the footer of the home page, so every page has the same one."""
    home = (HERE / "index.html").read_text(encoding="utf-8")
    return home.split(f"<!-- {name} -->\n")[1].split(f"\n<!-- /{name} -->")[0]


def words(text):
    """A line of the policy as HTML: [text](link) and bare links become links."""
    out, last = [], 0
    for found in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|(https?://[^\s<]+[^\s<.,;:)])", text):
        out.append(html.escape(text[last:found.start()], quote=False))
        link = found.group(2) or found.group(3)
        out.append(f'<a href="{html.escape(link)}">{html.escape(found.group(1) or link, quote=False)}</a>')
        last = found.end()
    return "".join(out) + html.escape(text[last:], quote=False)


def policy_page(text):
    """The privacy policy's Markdown (titles, paragraphs and lists) as the website's page."""
    body, items, title = [], [], "Privacy policy"

    def close_list():
        if items:
            body.append("  <ul>\n" + "".join(f"    <li>{item}</li>\n" for item in items) + "  </ul>")
            items.clear()

    for line in text.splitlines():
        line = line.strip()
        if line.startswith("- "):
            items.append(words(line[2:]))
            continue
        close_list()
        if line.startswith("# "):
            title = line[2:]
            body.append(f"  <h1>{words(title)}</h1>")
        elif line.startswith("## "):
            body.append(f"  <h2>{words(line[3:])}</h2>")
        elif line.startswith("Last updated:"):
            body.append(f'  <p class="date">{words(line)}</p>')
        elif line:
            body.append(f"  <p>{words(line)}</p>")
    close_list()
    return page("/privacy/", title, "Selfkeeper doesn't collect any information about you. It keeps what it reads on your phone and sends it nowhere.", body)


def page(path, title, about, body):
    return PAGE.format(title=html.escape(title, quote=False), about=html.escape(about), address=ADDRESS, path=path, body="\n".join(body),
                       menu=part("menu"), footer=part("footer"))


def shortcuts_page():
    """What the iPhone app's page "Messages and notes" opens: the two shortcuts to add."""
    body = ["  <h1>Messages and notes for the iPhone app</h1>",
            "  <p>An iPhone gives your messages and notes to no app by itself. Apple's Shortcuts app can find them and hand them to Selfkeeper, all on your phone.</p>"]
    for what, about in (("messages", "Messages of the last 7 days. It needs iOS 26 or later."), ("notes", "Your notes, as text without pictures.")):
        if SHORTCUTS[what]:
            body += [f"  <h2>{what.capitalize()}</h2>", f"  <p>{about}</p>", f'  <p><a class="button" href="{SHORTCUTS[what]}">Get the shortcut for {what}</a></p>']
    if not any(SHORTCUTS.values()):
        body += ["  <p>The two shortcuts for that aren't here yet. Until they are, your messages can come through Selfkeeper on your computer:</p>",
                 "  <ol>",
                 "    <li>Back up your iPhone to the computer. On a Mac that has your messages, you can skip this.</li>",
                 "    <li>In Selfkeeper on the computer, under Get your data, press Find backups, then Copy messages. On a Mac, Messages on this Mac copies them without a backup.</li>",
                 "    <li>Send to my phone brings what it found to your iPhone.</li>",
                 "  </ol>",
                 '  <p><a class="button" href="/#computer">Get the computer app</a></p>',
                 f'  <p class="small"><a href="{BACKUP_STEPS}">How to make the backup, step by step</a></p>']
    return page("/shortcuts/", "Selfkeeper: messages and notes", "Two shortcuts that hand your messages and notes to Selfkeeper on your iPhone.", body)


def stamp(out):
    """Adds a mark made from its content to the address of each style and script, so a browser never shows a new page with the old look it has kept."""
    for name in ("style.css", "site.js"):
        mark = hashlib.sha256((out / name).read_bytes()).hexdigest()[:10]
        for page in out.rglob("*.html"):
            text = page.read_text(encoding="utf-8")
            page.write_bytes(text.replace(f'"/{name}"', f'"/{name}?v={mark}"').encode("utf-8"))


def build(out):
    out = Path(out)
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(HERE, out, ignore=shutil.ignore_patterns("build.py", "__pycache__", "README.md"))
    (out / "privacy").mkdir()
    (out / "privacy" / "index.html").write_bytes(policy_page(POLICY.read_text(encoding="utf-8")).encode("utf-8"))
    (out / "shortcuts").mkdir()
    (out / "shortcuts" / "index.html").write_bytes(shortcuts_page().encode("utf-8"))
    stamp(out)
    pages = ["/", "/privacy/"] + (["/shortcuts/"] if any(SHORTCUTS.values()) else [])
    (out / "sitemap.xml").write_bytes(('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                       + "".join(f"  <url><loc>{ADDRESS}{page}</loc></url>\n" for page in pages) + "</urlset>\n").encode("utf-8"))
    return out


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("python site/build.py OUT_FOLDER")
    print(f"Wrote the website to {build(sys.argv[1])}")
